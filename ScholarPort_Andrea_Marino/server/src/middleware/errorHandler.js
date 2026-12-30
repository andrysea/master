function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ message: "JSON non valido" });
    }
    if (error.type === "entity.too.large") {
        return res.status(413).json({ message: "Corpo della richiesta troppo grande" });
    }
    console.error(error);
    res.status(500).json({ message: "Errore interno del server" });
}
module.exports = errorHandler;