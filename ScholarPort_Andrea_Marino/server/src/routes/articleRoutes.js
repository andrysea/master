const express = require("express");

const createArticleController = require(
    "../controllers/articleController"
);

const {
    validateArticleId,
    validateArticle,
    validateArticleFilters
} = require("../validators/articleValidator");

function createArticleRoutes(repository) {
    const router = express.Router();
    const controller = createArticleController(repository);

    router.get("/", validateArticleFilters, controller.list);

    router.get("/:articleId", validateArticleId, controller.getById);

    router.post("/", validateArticle, controller.create);

    router.put("/:articleId", validateArticleId, validateArticle, controller.update);

    router.delete("/:articleId", validateArticleId, controller.delete);

    return router;
}

module.exports = createArticleRoutes;