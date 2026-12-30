const { DatabaseSync } = require("node:sqlite");
const { mkdirSync } = require("node:fs");
const path = require("node:path");

// Il percorso resta corretto anche avviando Node da cartelle diverse.
const databasePath = path.resolve(
    __dirname,
    "../../storage/portfolio.sqlite"
);

function openDatabase(filePath = databasePath) {
    // Crea la cartella che conterrà il database, se manca.
    if (filePath !== ":memory:") {
        mkdirSync(path.dirname(filePath), { recursive: true });
    }

    const db = new DatabaseSync(filePath, {
        enableForeignKeyConstraints: true
    });

    try {
        // Attende fino a 5 secondi se un'altra connessione sta scrivendo.
        db.exec("PRAGMA busy_timeout = 5000;");
        return db;
    } catch (error) {
        db.close();
        throw error;
    }
}

module.exports = { openDatabase, databasePath };