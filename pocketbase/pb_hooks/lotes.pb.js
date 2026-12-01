// pb_hooks/lotes.pb.js

// 1. Validaciones de creación y generación de código (Sección 2)
onRecordCreate(function (e) {
    if (e.record.collection().name !== "lotes") {
        return e.next();
    }

    var cantidad = e.record.getFloat("cantidad_estimada");
    if (cantidad <= 0) {
        throw new BadRequestError("Error de validación", {
            "cantidad_estimada": "La cantidad estimada debe ser mayor que cero."
        });
    }

    var fechaPrevistaStr = e.record.getString("fecha_prevista");
    if (!fechaPrevistaStr) {
        throw new BadRequestError("Error de validación", {
            "fecha_prevista": "La fecha prevista es obligatoria."
        });
    }

    var fechaPrevista = new Date(fechaPrevistaStr.replace(" ", "T"));
    var hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (fechaPrevista < hoy) {
        throw new BadRequestError("Error de validación", {
            "fecha_prevista": "La fecha prevista no puede ser anterior a hoy."
        });
    }

    e.record.set("estado", "anunciado");

    var ahora = new Date();
    var anio = ahora.getFullYear();
    var mes = String(ahora.getMonth() + 1).padStart(2, "0");
    var dia = String(ahora.getDate()).padStart(2, "0");
    var prefijo = "LOTE-" + anio + mes + dia + "-";

    var intentos = 0;
    var candidato = "";
    
    while (intentos < 10) {
        var aleatorio = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
        candidato = prefijo + aleatorio;

        var existente = null;
        try {
            existente = e.app.findFirstRecordByData("lotes", "codigo", candidato);
        } catch (err) {}

        if (!existente) {
            break;
        }
        intentos++;
    }

    if (intentos >= 10) {
        throw new BadRequestError("No se pudo generar un código único.");
    }

    e.record.set("codigo", candidato);
    return e.next();
}, "lotes");

// 2. Validar transiciones, pesos, calidad, precio y rechazos (Secciones 3 y 4)
onRecordUpdateRequest(function (e) {
    if (e.record.collection().name !== "lotes") {
        return e.next();
    }

    var original = e.record.original();
    var estadoAnterior = original.getString("estado");
    var estadoNuevo = e.record.getString("estado");

    // --- REGLAS DE TRANSICIÓN (Sección 3) ---
    if (estadoAnterior !== estadoNuevo) {
        if (["aceptado", "rechazado", "cancelado"].includes(estadoAnterior)) {
            throw new BadRequestError("El lote ya está en un estado final y no puede cambiar.");
        }

        var transicionesPermitidas = {
            "anunciado": ["recibido", "cancelado"],
            "recibido": ["en_control"],
            "en_control": ["aceptado", "rechazado"]
        };

        var permitidos = transicionesPermitidas[estadoAnterior] || [];
        if (!permitidos.includes(estadoNuevo)) {
            throw new BadRequestError("Transición no permitida: no se puede pasar de '" + estadoAnterior + "' a '" + estadoNuevo + "'.");
        }
    }

    // --- REGLAS DE PESOS CONGELADOS (Sección 4) ---
    var pesoBrutoAnterior = original.getFloat("peso_bruto");
    var pesoBrutoNuevo = e.record.getFloat("peso_bruto");
    var pesoRecipienteAnterior = original.getFloat("peso_recipiente");
    var pesoRecipienteNuevo = e.record.getFloat("peso_recipiente");

    var pesosModificados = (pesoBrutoAnterior !== pesoBrutoNuevo) || (pesoRecipienteAnterior !== pesoRecipienteNuevo);

    if (pesosModificados) {
        if (estadoAnterior !== "anunciado") {
            throw new BadRequestError("El peso bruto y el peso del recipiente no se pueden modificar una vez que el lote ha sido recibido.");
        }
        if (estadoNuevo !== "recibido") {
            throw new BadRequestError("Los pesos solo se pueden registrar al pasar el lote a estado 'recibido'.");
        }
        if (pesoBrutoNuevo <= pesoRecipienteNuevo) {
            throw new BadRequestError("El peso del recipiente no puede ser mayor o igual al peso bruto (el peso neto debe ser mayor que cero).");
        }
    }
    
    // Validar que si pasa a recibido, los pesos estén presentes
    if (estadoNuevo === "recibido" && estadoAnterior !== "recibido") {
        if (pesoBrutoNuevo <= 0) {
            throw new BadRequestError("Debe registrar un peso bruto mayor a cero para recibir el lote.");
        }

        // Establecemos la feche de recepcion
        e.record.set("fecha_recepcion", new Date().toISOString());
    }

    // --- REGLA DE MOTIVO DE RECHAZO (Sección 4) ---
    if (estadoNuevo === "rechazado") {
        if (!e.record.getString("motivo_rechazo")) {
            throw new BadRequestError("Debe proporcionar un motivo de rechazo.");
        }
    }

    // --- REGLAS DE CALIDAD Y PRECIO CONGELADOS (Sección 4) ---
    var calidadAnterior = original.getString("calidad");
    var calidadNueva = e.record.getString("calidad");
    var precioAnterior = original.getFloat("precio_kilo");
    var precioNuevo = e.record.getFloat("precio_kilo");

    var calidadPrecioModificados = (calidadAnterior !== calidadNueva) || (precioAnterior !== precioNuevo);

    if (calidadPrecioModificados) {
        if (estadoAnterior === "aceptado") {
            throw new BadRequestError("La calidad y el precio por kilo no se pueden modificar una vez aceptado el lote.");
        }
        if (estadoNuevo !== "aceptado") {
            throw new BadRequestError("La calidad y el precio solo se asignan al pasar el lote a estado 'aceptado'.");
        }
        
        if (!["A", "B", "C"].includes(calidadNueva)) {
            throw new BadRequestError("La calidad debe ser A, B o C.");
        }
        
        // Copiar el precio del producto en el momento de la aceptación
        var productoId = e.record.getString("producto");
        if (!productoId) {
            throw new BadRequestError("El lote no tiene un producto asignado.");
        }
        var producto = e.app.findRecordById("productos", productoId);
        var precioProducto = producto.getFloat("precio_kilo");
        
        if (precioProducto <= 0) {
            throw new BadRequestError("El producto no tiene un precio por kilo válido.");
        }
        
        // Forzamos el precio del producto en el lote
        e.record.set("precio_kilo", precioProducto);
    }

    return e.next();
}, "lotes");

// 3. Registrar el evento inicial (Sección 3)
onRecordAfterCreateSuccess(function (e) {
    if (e.record.collection().name !== "lotes") return e.next();
    
    try {
        var evento = new Record(e.app.findCollectionByNameOrId("eventos"));
        evento.set("lote", e.record.id);
        evento.set("estado_nuevo", "anunciado");
        evento.set("fecha", new Date().toISOString());
        e.app.save(evento);
    } catch (err) {
        console.log("ERROR CRÍTICO creando evento inicial:", err.message || err);
    }
    return e.next();
}, "lotes");

// 4. Registrar el evento al cambiar de estado (Sección 3)
onRecordAfterUpdateSuccess(function (e) {
    if (e.record.collection().name !== "lotes") return e.next();

    var estadoAnterior = e.record.original().getString("estado");
    var estadoNuevo = e.record.getString("estado");

    if (estadoAnterior === estadoNuevo) return e.next();

    try {
        var evento = new Record(e.app.findCollectionByNameOrId("eventos"));
        evento.set("lote", e.record.id);
        evento.set("estado_anterior", estadoAnterior);
        evento.set("estado_nuevo", estadoNuevo);
        evento.set("fecha", new Date().toISOString());
        
        if (estadoNuevo === "rechazado") {
            evento.set("detalle", e.record.getString("motivo_rechazo"));
        }
        
        e.app.save(evento);
    } catch (err) {
        console.log("ERROR CRÍTICO creando evento de actualización:", err.message || err);
    }

    return e.next();
}, "lotes");

onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "lotes") return e.next();
    throw new BadRequestError("Los lotes no se pueden eliminar. El historial se conserva siempre.");
}, "lotes");