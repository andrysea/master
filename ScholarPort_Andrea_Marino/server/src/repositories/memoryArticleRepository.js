function createMemoryArticleRepository(initialArticles = []) {
    const articles = structuredClone(initialArticles);
    let nextArticleId = articles.reduce((max, article) => Math.max(max, article.id), 0) + 1;
    return {
        async findAll() {
            return structuredClone(articles);
        },
        async findById(id) {
            const article = articles.find(item => item.id === id);
            return article ? structuredClone(article) : null;
        },
        async create(input) {
            const article = { ...structuredClone(input), id: nextArticleId++ };
            articles.push(article);
            return structuredClone(article);
        }
    };
}
module.exports = createMemoryArticleRepository;