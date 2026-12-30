const {
    openDatabase,
    databasePath
} = require("../src/database/connection");

const initializeDatabase = require("../src/database/initialize");

const db = openDatabase();

try {
    initializeDatabase(db);

    console.log(`Database pronto: ${databasePath}`);

    const tables = db.prepare(`
        SELECT name AS tabella
        FROM sqlite_master
        WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
        ORDER BY name
    `).all();

    console.table(tables);

    const foreignKeys = db.prepare("PRAGMA foreign_keys").get();
    console.log("Chiavi esterne attive:", foreignKeys.foreign_keys === 1);
} finally {
    db.close();
}