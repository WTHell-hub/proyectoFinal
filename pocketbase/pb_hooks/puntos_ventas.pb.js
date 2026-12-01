// pb_hooks/puntos_venta.pb.js
onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "puntos_venta") return e.next();

    var despachos = e.app.findRecordsByFilter("despachos", "punto_venta = {:id}", "", 1, 0, { id: e.record.id });
    if (despachos.length > 0) {
        throw new BadRequestError("No se puede eliminar el punto de venta porque tiene despachos asociados.");
    }

    return e.next();
}, "puntos_venta");