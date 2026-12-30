const express = require("express");
const createArticleRoutes = require("./routes/articleRoutes");
const createCitationRoutes = require("./routes/citationRoutes");
const errorHandler = require("./middleware/errorHandler");

function createApp({ articleRepository, citationRepository }) {
    const app = express();

    app.use(express.json());

    app.get("/api/health", (req, res) => {
        res.json({
            status: "ok",
            application: "portfolio"
        });
    });

    app.use(
        "/api/articles",
        createArticleRoutes(articleRepository)
    );

    app.use(
        "/api/articles",
        createCitationRoutes(citationRepository, articleRepository)
    );

    app.use((req, res) => {
        res.status(404).json({
            message: "Rotta non trovata"
        });
    });

    app.use(errorHandler);

    return app;
}

module.exports = createApp;