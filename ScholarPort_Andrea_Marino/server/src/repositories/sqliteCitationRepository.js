function createSqliteCitationRepository(db) {
    return {
        async findByArticleId(articleId) {
            return db.prepare(`
                SELECT id, article_id AS articleId, text
                FROM citations
                WHERE article_id = ?
                ORDER BY id
            `).all(articleId);
        },
        async create(articleId, input) {
            const result = db.prepare(`
                INSERT INTO citations (article_Id, text)
                VALUES (?, ?)
            `).run(articleId, input.text);

            return {
                id: Number(result.lastInsertRowid),
                articleId,
                text: input.text
            };
        },
        async update(articleId, citationId, input) {
            const result = db.prepare(`
                UPDATE citations
                SET text = ?
                WHERE id = ? AND article_id = ?
            `).run(input.text, citationId, articleId);

            if (result.changes === 0) {
                return null;
            }

            return {
                id: citationId,
                articleId,
                text: input.text
            };
        }, 
        async delete(articleId, citationId) {
            const result = db.prepare(`
                DELETE FROM citations
                WHERE id = ? AND article_id = ?
            `).run(citationId, articleId);

            return result.changes > 0;
        }
    };
}

module.exports = createSqliteCitationRepository;