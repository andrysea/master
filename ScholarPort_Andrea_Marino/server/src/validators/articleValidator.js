function validateArticleId(req, res, next) {
    const id = Number(req.params.articleId); //articleId passato tramite richiesta http
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Numero per ricerca articolo non valido" });
    }
    res.locals.articleId = id;
    next();
}

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim() !== "";
}

function validateArticle(req, res, next) {
    const article = req.body;
    if (!isNonEmptyString(article?.title)) {
        return res.status(400).json({ message: "Il titolo dell'articolo è obbligatorio" });
    }
    if (!Array.isArray(article.authors) || article.authors.length === 0 ||
        !article.authors.every(isNonEmptyString)) {
        return res.status(400).json({ message: "Inserisci almeno un autore valido" });
    }
    if (!isNonEmptyString(article.abstract)) {
        return res.status(400).json({ message: "L'abstract è obbligatorio" });
    }
    if (!isNonEmptyString(article.doi)) {
        return res.status(400).json({ message: "Il doi è obbligatorio" });
    }
    const publicationDate = article.publicationDate;
    if (typeof publicationDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(publicationDate)) {
        return res.status(400).json({ message: "Usa il formato YYYY-MM-DD" });
    }
    const parsedDate = new Date(publicationDate);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== publicationDate) {
        return res.status(400).json({ message: "La data non esiste" });
    }
    // Selezioniamo solo i campi previsti: un eventuale ID inviato dal client viene ignorato.
    res.locals.articleInput = {
        title: article.title.trim(),
        authors: article.authors.map(author => author.trim()),
        abstract: article.abstract.trim(),
        publicationDate,
        doi: article.doi.trim()
    };
    next();
}

function validateArticleFilters(req, res, next) {
    const { title, author, year } = req.query;

    if (title !== undefined && typeof title !== "string") {
        return res.status(400).json({
            message: "Il titolo deve essere una stringa"
        });
    }

    if (author !== undefined && typeof author !== "string") {
        return res.status(400).json({
            message: "L'autore deve essere una stringa"
        });
    }

    if (year !== undefined && typeof year !== "string") {
        return res.status(400).json({
            message: "L'anno deve essere una stringa"
        });
    }

    const normalizedYear = year?.trim() || undefined;

    if (normalizedYear !== undefined && !/^\d{4}$/.test(normalizedYear)) {
        return res.status(400).json({
            message: "L'anno deve contenere quattro cifre"
        });
    }

    res.locals.articleFilters = {
        title: title?.trim() || undefined,
        author: author?.trim() || undefined,
        year: normalizedYear
    };

    next();
}
module.exports = { validateArticleId, validateArticle, validateArticleFilters };