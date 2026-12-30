function createCitationController(citationRepository, articleRepository) {
    return {
        async listCitationsByIdArticle(req, res) {
            const id = res.locals.articleId;
            const article = await articleRepository.findById(id);

            if (article === null) {
                return res.status(404).json({
                    message: "Articolo non trovato"
                });
            }

            const citations = await citationRepository.findByArticleId(id);
            res.json(citations);
        },
        async create(req, res) {
            const articleId = res.locals.articleId;
            const article = await articleRepository.findById(articleId);

            if(article === null){
                return res.status(404).json({
                    message: "L'articolo per cui si vuole inserire la citazione non esiste"
                }); 
            }

            const citation = await citationRepository.create(articleId, res.locals.citationInput);

            res.status(201).json({
                message: "Citazione creata",
                data: citation
            });
        },
        async update(req, res) {
            const articleId = res.locals.articleId;
            const citationId = res.locals.citationId;

            const article = await articleRepository.findById(articleId);

            if(article === null){
                return res.status(404).json({
                    message: "L'articolo per cui si vuole inserire la citazione non esiste"
                }); 
            }

            const citation = await citationRepository.update(articleId, citationId, res.locals.citationInput)

            if (citation === null) {
                return res.status(404).json({
                    message: "Citazione non trovata per questo articolo"
                });
            }
    
            res.status(200).json({
                message: "Citazione modificata",
                data: citation
            });
        },
        async delete(req, res) {
            const articleId = res.locals.articleId;
            const citationId = res.locals.citationId;

            const article = await articleRepository.findById(articleId);

            if (article === null) {
                return res.status(404).json({
                    message: "Articolo non trovato"
                });
            }

            const deleted = await citationRepository.delete(
                articleId,
                citationId
            );

            if (!deleted) {
                return res.status(404).json({
                    message: "Citazione non trovata per questo articolo"
                });
            }

            return res.status(204).end();
        }
    };
}

module.exports = createCitationController;