function validateCitation(req, res, next) {
    const text = req.body?.text;

    if (typeof text !== "string" || text.trim() === "") {
        return res.status(400).json({
            message: "Il testo della citazione è obbligatorio"
        });
    }

    res.locals.citationInput = { // salvo il dato qui, così poi lo riuso nel controller
        text: text.trim()
    };

    next();
}

function validateCitationId(req, res, next) {
    const id = Number(req.params.citationId);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Numero per ricerca citazione non valido" });
    }
    res.locals.citationId = id;
    next();
}

module.exports = { validateCitation,  validateCitationId};