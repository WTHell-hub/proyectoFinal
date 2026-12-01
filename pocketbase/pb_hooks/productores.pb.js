// pb_hooks/productores.pb.js

onRecordCreate(function (e) {
    if (e.record.collection().name !== "productores") {
        return e.next();
    }

    var prefijo = "PROD-";
    var intentos = 0;
    var candidato = "";

    while (intentos < 10) {
        var ahora = new Date();
        var timestamp = ahora.getTime().toString().slice(-6);
        var aleatorio = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
        candidato = prefijo + timestamp + aleatorio;

        var existente = null;
        try {
            // En v0.23+ se usa e.app.findFirstRecordByData
            existente = e.app.findFirstRecordByData("productores", "codigo", candidato);
        } catch (err) {
            // Si entra aquí, es porque no encontró el registro (lo cual es bueno, significa que el código está libre)
        }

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
}, "productores");

onRecordValidate(function (e) {
    if (e.record.collection().name !== "productores") {
        return e.next();
    }

    var telefono = e.record.getString("telefono");
    if (!/^\d{8}$/.test(telefono)) {
        // Se lanza el error con el formato correcto para JSVM
        throw new BadRequestError("Error de validación", {
            "telefono": "El teléfono debe tener exactamente 8 dígitos numéricos."
        });
    }

    return e.next();
}, "productores");

// Bloquear borrado si tiene lotes o pagos
onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "productores") return e.next();

    var lotes = e.app.findRecordsByFilter("lotes", "productor = {:id}", "", 1, 0, { id: e.record.id });
    if (lotes.length > 0) {
        throw new BadRequestError("No se puede eliminar el productor porque tiene lotes asociados.");
    }

    var pagos = e.app.findRecordsByFilter("pagos", "productor = {:id}", "", 1, 0, { id: e.record.id });
    if (pagos.length > 0) {
        throw new BadRequestError("No se puede eliminar el productor porque tiene pagos asociados.");
    }

    return e.next();
}, "productores");