// pb_hooks/productos.pb.js
onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "productos") return e.next();

    var lotes = e.app.findRecordsByFilter("lotes", "producto = {:id}", "", 1, 0, { id: e.record.id });
    if (lotes.length > 0) {
        throw new BadRequestError("No se puede eliminar el producto porque tiene lotes asociados.");
    }

    return e.next();
}, "productos");