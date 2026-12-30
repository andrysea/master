function createArticleController(repository) {
    return {
        async list(req, res) {
            const articles = await repository.findAll(
                res.locals.articleFilters
            );

            res.json(articles);
        },
        async getById(req, res) {
            const article = await repository.findById(
                res.locals.articleId
            );

            if (article === null) {
                return res.status(404).json({
                    message: "Articolo non trovato"
                });
            }

            res.json(article);
        },

        async create(req, res) {
            const article = await repository.create(
                res.locals.articleInput
            );

            res.status(201).json({
                message: "Articolo creato",
                data: article
            });
        },

        async update(req, res) {
            const article = await repository.update(
                res.locals.articleId,
                res.locals.articleInput
            );

            if (article === null) {
                return res.status(404).json({
                    message: "Articolo non trovato"
                });
            }

            res.json({
                message: "Articolo aggiornato",
                data: article
            });
        },

        async delete(req, res) {
            const deleted = await repository.delete(
                res.locals.articleId
            );

            if (!deleted) {
                return res.status(404).json({
                    message: "Articolo non trovato"
                });
            }

            return res.status(204).end();
        },
    };
}

module.exports = createArticleController;