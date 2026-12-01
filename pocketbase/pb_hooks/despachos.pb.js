// pb_hooks/despachos.pb.js

onRecordCreateRequest(function (e) {
    if (e.record.collection().name !== "despachos") {
        return e.next();
    }

    var cantidadSolicitada = e.record.getFloat("cantidad_kg");
    if (cantidadSolicitada <= 0) {
        throw new BadRequestError("La cantidad a despachar debe ser mayor que cero.");
    }

    var loteId = e.record.getString("lote");
    if (!loteId) {
        throw new BadRequestError("Debe seleccionar un lote.");
    }

    var lote = e.app.findRecordById("lotes", loteId);

    // 1. El lote debe estar aceptado
    if (lote.getString("estado") !== "aceptado") {
        throw new BadRequestError("Solo se pueden despachar lotes en estado 'aceptado'.");
    }

    // 2. Validar que el lote tenga fecha de recepción (necesario para vencimiento)
    var fechaRecepcionStr = lote.getString("fecha_recepcion");
    if (!fechaRecepcionStr) {
        throw new BadRequestError("El lote no tiene fecha de recepción registrada.");
    }

    // Calcular peso neto del lote
    var pesoBruto = lote.getFloat("peso_bruto");
    var pesoRecipiente = lote.getFloat("peso_recipiente");
    var pesoNeto = pesoBruto - pesoRecipiente;

    // Calcular total ya despachado de este lote
    var despachosExistentes = e.app.findRecordsByFilter(
        "despachos",
        "lote = {:lote}",
        "",
        1000,
        0,
        { "lote": loteId }
    );
    
    var totalDespachado = 0;
    for (var i = 0; i < despachosExistentes.length; i++) {
        totalDespachado += despachosExistentes[i].getFloat("cantidad_kg");
    }

    var existenciaDisponible = pesoNeto - totalDespachado;

    // 3. Validar existencias (concurrencia: si dos piden a la vez, el segundo fallará aquí)
    if (cantidadSolicitada > existenciaDisponible) {
        throw new BadRequestError("No hay suficiente existencia en este lote. Disponible: " + existenciaDisponible.toFixed(2) + " kg.");
    }

    // 4. Calcular fecha de vencimiento del lote actual
    var productoId = lote.getString("producto");
    var producto = e.app.findRecordById("productos", productoId);
    var vidaUtilDias = producto.getInt("vida_util_dias");

    var fechaRecepcion = new Date(fechaRecepcionStr.replace(" ", "T"));
    var fechaVencimiento = new Date(fechaRecepcion.getTime());
    fechaVencimiento.setDate(fechaVencimiento.getDate() + vidaUtilDias);

    // Validar que no esté vencido
    var hoy = new Date();
    if (fechaVencimiento < hoy) {
        throw new BadRequestError("No se puede despachar un lote vencido. Venció el: " + fechaVencimiento.toISOString().split('T')[0]);
    }

    // 5. Regla FIFO: Buscar si hay otro lote del mismo producto que venza antes
    var lotesMismoProducto = e.app.findRecordsByFilter(
        "lotes",
        "producto = {:producto} && estado = 'aceptado' && id != {:idActual}",
        "",
        1000,
        0,
        { "producto": productoId, "idActual": loteId }
    );

    var vencimientoMasAntiguo = fechaVencimiento;

    for (var j = 0; j < lotesMismoProducto.length; j++) {
        var otroLote = lotesMismoProducto[j];
        
        // Calcular peso neto del otro lote
        var otroPesoNeto = otroLote.getFloat("peso_bruto") - otroLote.getFloat("peso_recipiente");
        
        // Calcular lo ya despachado del otro lote
        var otrosDespachos = e.app.findRecordsByFilter("despachos", "lote = {:lote}", "", 1000, 0, { "lote": otroLote.id });
        var otroTotalDespachado = 0;
        for (var k = 0; k < otrosDespachos.length; k++) {
            otroTotalDespachado += otrosDespachos[k].getFloat("cantidad_kg");
        }

        var otraExistencia = otroPesoNeto - otroTotalDespachado;

        // Solo nos importan los lotes que aún tienen existencias
        if (otraExistencia > 0) {
            var otraFechaRec = new Date(otroLote.getString("fecha_recepcion").replace(" ", "T"));
            var otroVencimiento = new Date(otraFechaRec.getTime());
            otroVencimiento.setDate(otroVencimiento.getDate() + vidaUtilDias);

            // Si otro lote vence antes (o el mismo día, pero es más antiguo), actualizamos el mínimo
            if (otroVencimiento < vencimientoMasAntiguo) {
                vencimientoMasAntiguo = otroVencimiento;
            }
        }
    }

    // Si el vencimiento más antiguo encontrado es menor al de nuestro lote, estamos violando FIFO
    if (vencimientoMasAntiguo < fechaVencimiento) {
        throw new BadRequestError("Violación de regla FIFO: Existe otro lote de este producto que vence antes (el " + vencimientoMasAntiguo.toISOString().split('T')[0] + ") y aún tiene existencias. Debe despachar ese primero.");
    }

    return e.next();
}, "despachos");

onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "despachos") return e.next();
    throw new BadRequestError("Los despachos no se pueden eliminar.");
}, "despachos");