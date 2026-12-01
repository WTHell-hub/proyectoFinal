// pb_hooks/pagos.pb.js

onRecordCreateRequest(function (e) {
    if (e.record.collection().name !== "pagos") {
        return e.next();
    }

    var productorId = e.record.getString("productor");
    var montoPago = e.record.getFloat("monto");

    if (!productorId) {
        throw new BadRequestError("Debe especificar un productor.");
    }
    if (montoPago <= 0) {
        throw new BadRequestError("El monto del pago debe ser mayor que cero.");
    }

    // 1. Calcular total acreditado por lotes aceptados
    var lotesAceptados = e.app.findRecordsByFilter(
        "lotes",
        "productor = {:productor} && estado = 'aceptado'",
        "",
        1000,
        0,
        { "productor": productorId }
    );

    var totalAcreditado = 0;
    for (var i = 0; i < lotesAceptados.length; i++) {
        var lote = lotesAceptados[i];
        var pesoNeto = lote.getFloat("peso_bruto") - lote.getFloat("peso_recipiente");
        var precioKilo = lote.getFloat("precio_kilo");
        var calidad = lote.getString("calidad");
        
        var factor = 0;
        if (calidad === "A") factor = 1.0;
        else if (calidad === "B") factor = 0.7;
        else if (calidad === "C") factor = 0.4;

        totalAcreditado += (pesoNeto * precioKilo * factor);
    }

    // 2. Calcular total ya pagado
    var pagosExistentes = e.app.findRecordsByFilter(
        "pagos",
        "productor = {:productor}",
        "",
        1000,
        0,
        { "productor": productorId }
    );

    var totalPagado = 0;
    for (var j = 0; j < pagosExistentes.length; j++) {
        totalPagado += pagosExistentes[j].getFloat("monto");
    }

    // 3. Calcular saldo pendiente
    var saldoPendiente = totalAcreditado - totalPagado;

    // 4. Validar que el pago no supere el saldo
    if (montoPago > saldoPendiente) {
        throw new BadRequestError("El pago excede el saldo pendiente. Saldo actual: $" + saldoPendiente.toFixed(2));
    }

    return e.next();
}, "pagos");

onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "pagos") return e.next();
    throw new BadRequestError("Los pagos no se pueden eliminar.");
}, "pagos");