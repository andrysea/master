function createSqliteArticleRepository(db) {
    const select = `
        SELECT
            a.id,
            a.title,
            a.abstract,
            a.publication_date,
            a.doi,
            au.id AS author_id,
            au.name AS author_name
        FROM articles AS a
        LEFT JOIN article_authors AS au
            ON au.article_id = a.id
    `;

    const findAllStatement = db.prepare(
        select + " ORDER BY a.id, au.position"
    );

    const findByIdStatement = db.prepare(
        select + " WHERE a.id = ? ORDER BY au.position"
    );

    const insertArticle = db.prepare(`
        INSERT INTO articles (
            title,
            abstract,
            publication_date,
            doi
        )
        VALUES (?, ?, ?, ?)
    `);

    const insertAuthor = db.prepare(`
        INSERT INTO article_authors (
            article_id,
            name,
            position
        )
        VALUES (?, ?, ?)
    `);

    // La JOIN restituisce una riga per autore.
    // Ricostruiamo un oggetto per articolo con il relativo array di autori.
    function toArticles(rows) {
        const articles = new Map();

        for (const row of rows) {
            if (!articles.has(row.id)) {
                articles.set(row.id, {
                    id: row.id,
                    title: row.title,
                    authors: [],
                    abstract: row.abstract,
                    publicationDate: row.publication_date,
                    doi: row.doi
                });
            }

            if (row.author_id !== null) {
                articles.get(row.id).authors.push(row.author_name);
            }
        }

        return [...articles.values()];
    }

    return {
        async findAll(filters = {}) {
            const conditions = [];
            const parameters = [];

            if (filters.title !== undefined) {
                conditions.push("instr(lower(a.title), lower(?)) > 0");  //Converte sia il valore del database che quello inserito da utente tutto in minuscolo
                parameters.push(filters.title);
            }

            if (filters.author !== undefined) {
                conditions.push(`
                    EXISTS (
                        SELECT 1
                        FROM article_authors AS matching_author
                        WHERE matching_author.article_id = a.id
                        AND instr(lower(matching_author.name), lower(?)) > 0
                    )
                `);
                parameters.push(filters.author);
            }

            if (filters.year !== undefined) {
                conditions.push("substr(a.publication_date, 1, 4) = ?");
                parameters.push(filters.year);
            }

            const where = conditions.length > 0
                ? " WHERE " + conditions.join(" AND ")
                : "";

            const rows = db.prepare(
                select + where + " ORDER BY a.id, au.position"
            ).all(...parameters);

            return toArticles(rows);
        },

        async findById(id) {
            const articles = toArticles(findByIdStatement.all(id));

            return articles[0] ?? null;
        },

        async create(input) {
            // Articolo e autori devono essere salvati tutti insieme.
            db.exec("BEGIN IMMEDIATE");

            try {
                const result = insertArticle.run(
                    input.title,
                    input.abstract,
                    input.publicationDate,
                    input.doi
                );

                const id = Number(result.lastInsertRowid);

                input.authors.forEach((name, position) => {
                    insertAuthor.run(id, name, position);
                });

                const article = toArticles(
                    findByIdStatement.all(id)
                )[0];

                db.exec("COMMIT");

                return article;
            } catch (error) {
                db.exec("ROLLBACK");
                throw error;
            }
        },

                async update(id, input) {
            db.exec("BEGIN IMMEDIATE");

            try {
                const result = db.prepare(`
                    UPDATE articles
                    SET title = ?,
                        abstract = ?,
                        publication_date = ?,
                        doi = ?
                    WHERE id = ?
                `).run(
                    input.title,
                    input.abstract,
                    input.publicationDate,
                    input.doi,
                    id
                );

                if (result.changes === 0) {
                    db.exec("ROLLBACK");
                    return null;
                }

                // Sostituiamo gli autori, mantenendo lo stesso articolo.
                db.prepare(`
                    DELETE FROM article_authors
                    WHERE article_id = ?
                `).run(id);

                input.authors.forEach((name, position) => {
                    insertAuthor.run(id, name, position);
                });

                const article = toArticles(
                    findByIdStatement.all(id)
                )[0];

                db.exec("COMMIT");

                return article;
            } catch (error) {
                db.exec("ROLLBACK");
                throw error;
            }
        },
        async delete(id) {
            const result = db.prepare(`
                DELETE FROM articles
                WHERE id = ?
            `).run(id);

            return result.changes > 0;
        },
        close() {
            if (db.isOpen) {
                db.close();
            }
        }
    };
}

module.exports = createSqliteArticleRepository;