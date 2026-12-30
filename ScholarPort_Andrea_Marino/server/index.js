const createApp = require("./src/app");
const repositories = require("./src/repositories");

const port = Number(process.env.PORT || 3000);

const app = createApp({
    articleRepository: repositories.articleRepository,
    citationRepository: repositories.citationRepository
});

const server = app.listen(port, () => {
    console.log(`Server avviato su http://localhost:${port}`);
    console.log("Archivio attivo: SQLite (storage/portfolio.sqlite)");
});

server.on("error", error => {
    console.error(
        "Impossibile avviare il server:",
        error.message
    );

    repositories.close();
    process.exitCode = 1;
});

// Prima terminiamo le richieste HTTP, poi chiudiamo il database.
let stopping = false;

function shutdown() {
    if (stopping) {
        return;
    }

    stopping = true;

    server.close(() => {
        repositories.close();
    });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);