const { readFileSync } = require("node:fs");
const path = require("node:path");

function initializeDatabase(db) {
    const version = db.prepare("PRAGMA user_version").get().user_version;

    if (version > 1) {
        throw new Error(
            "Il database usa uno schema più recente del codice."
        );
    }

    const schema = readFileSync(
        path.join(__dirname, "schema.sql"),
        "utf8"
    );

    // Tutte le tabelle vengono create nella stessa transazione.
    db.exec("BEGIN IMMEDIATE");

    try {
        db.exec(schema);
        db.exec("PRAGMA user_version = 1");
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
}

module.exports = initializeDatabase;