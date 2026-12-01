// pb_hooks/eventos.pb.js
onRecordDeleteRequest(function (e) {
    if (e.record.collection().name !== "eventos") return e.next();
    throw new BadRequestError("Los eventos no se pueden eliminar.");
}, "eventos");