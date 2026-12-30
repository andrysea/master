const { openDatabase } = require("../database/connection");
const initializeDatabase = require("../database/initialize");
const createSqliteArticleRepository = require("./sqliteArticleRepository");
const createSqliteCitationRepository = require("./sqliteCitationRepository");

const db = openDatabase();

try {
    initializeDatabase(db);

     module.exports = {
        articleRepository: createSqliteArticleRepository(db),
        citationRepository: createSqliteCitationRepository(db),

        close() {
            if (db.isOpen) {
                db.close();
            }
        }
    };
} catch (error) {
    db.close();
    throw error;
}