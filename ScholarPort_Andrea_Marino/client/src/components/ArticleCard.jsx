export default function ArticleCard({
    article,
    onEdit,
    onDelete,
    onCitations,
    disabled = false
}) {
    return (
        <article
            className="article-card"
            aria-label={article.title}
        >
            <div className="card-top">
                <time dateTime={article.publicationDate}>
                    {article.publicationDate}
                </time>
            </div>

            <h3>{article.title}</h3>

            <p className="authors">
                {article.authors.join(", ")}
            </p>

            <p className="abstract">
                {article.abstract}
            </p>

            <p className="doi">
                <strong>DOI</strong> {article.doi}
            </p>

            <div className="actions">

                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onCitations(article)}>
                    Citazioni
                </button>

                <button
                    type="button"
                    className="secondary"
                    disabled={disabled}
                    onClick={() => onEdit(article)}>
                    Modifica
                </button>

                <button
                    type="button"
                    className="danger"
                    disabled={disabled}
                    onClick={() => onDelete(article)}>
                    Elimina
                </button>

            </div>
        </article>
    );
}