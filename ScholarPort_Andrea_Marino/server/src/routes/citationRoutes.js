const express = require("express");
const createCitationController = require("../controllers/citationController");

const {
    validateArticleId
} = require("../validators/articleValidator");

const {
    validateCitation,
    validateCitationId
} = require("../validators/citationValidator");

function createCitationRoutes(citationRepository, articleRepository) {
    const router = express.Router();
    const controller = createCitationController(
        citationRepository,
        articleRepository
    );

    router.get("/:articleId/citations", validateArticleId, controller.listCitationsByIdArticle);
    router.post("/:articleId/citations", validateArticleId, validateCitation, controller.create);
    router.put("/:articleId/citations/:citationId", validateArticleId, validateCitationId, validateCitation, controller.update);
    router.delete("/:articleId/citations/:citationId", validateArticleId, validateCitationId, controller.delete);

    return router;
}

module.exports = createCitationRoutes;