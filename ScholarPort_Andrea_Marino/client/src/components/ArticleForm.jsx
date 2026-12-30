import { useState } from "react";

export default function ArticleForm({
    initialArticle = null,
    onSave,
    onCancel
}) {

    // Inizializza il form con i dati dell'articolo esistente
    // oppure con campi vuoti per un nuovo articolo.
    const [article, setArticle] = useState(() => ({
        title: initialArticle?.title || "",
        authors: initialArticle?.authors.join(", ") || "",
        abstract: initialArticle?.abstract || "",
        publicationDate: initialArticle?.publicationDate || "",
        doi: initialArticle?.doi || ""
    }));

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // Aggiornamento immutabile del campo modificato.
    function change(event) {
        const { name, value } = event.target;

        setArticle(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function submit(event) {
        event.preventDefault();

        // Impedisce salvataggi multipli contemporanei.
        if (saving) {
            return;
        }

        // Preparazione dei dati da inviare al backend.
        const payload = {
            title: article.title.trim(),

            authors: article.authors
                .split(",")
                .map(name => name.trim()),

            abstract: article.abstract.trim(),
            publicationDate: article.publicationDate,
            doi: article.doi.trim()
        };

        // Validazione dei campi obbligatori.
        if (
            !payload.title ||
            !payload.abstract ||
            !payload.doi ||
            !payload.publicationDate ||
            payload.authors.some(name => !name)
        ) {
            setError(
                "Compila tutti i campi e inserisci autori non vuoti, separati da virgole."
            );
            return;
        }

        // Validazione della data di pubblicazione.
        const date = new Date(payload.publicationDate);

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(payload.publicationDate) ||
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== payload.publicationDate
        ) {
            setError("Inserisci una data di pubblicazione valida.");
            return;
        }

        setSaving(true);
        setError("");

        try {
            // Delega il salvataggio al componente App.
            await onSave(payload);

        } catch (error) {
            setError(error.message);

        } finally {
            setSaving(false);
        }
    }

    return (
        <section
            className="panel"
            aria-labelledby="article-form-heading"
        >
            <div className="section-heading">

                <h2 id="article-form-heading">
                    {initialArticle
                        ? "Modifica articolo"
                        : "Nuovo articolo"}
                </h2>

                <span className="muted">
                    Tutti i campi sono obbligatori
                </span>

            </div>

            <form
                onSubmit={submit}
                aria-label="Dati articolo"
                noValidate>
                <fieldset disabled={saving}>

                    <div className="form-grid">

                        <div className="full">
                            <label htmlFor="new-title">
                                Titolo
                            </label>

                            <input
                                id="new-title"
                                name="title"
                                type="text"
                                value={article.title}
                                onChange={change}
                                required/>
                        </div>

                        <div className="full">
                            <label htmlFor="new-authors">
                                Autori (separati da virgole)
                            </label>

                            <input
                                id="new-authors"
                                name="authors"
                                type="text"
                                value={article.authors}
                                onChange={change}
                                required/>
                        </div>

                        <div className="full">
                            <label htmlFor="new-abstract">
                                Abstract
                            </label>

                            <textarea
                                id="new-abstract"
                                name="abstract"
                                rows={4}
                                value={article.abstract}
                                onChange={change}
                                required/>
                        </div>

                        <div>
                            <label htmlFor="new-date">
                                Data di pubblicazione
                            </label>

                            <input
                                id="new-date"
                                name="publicationDate"
                                type="date"
                                value={article.publicationDate}
                                onChange={change}
                                required/>
                        </div>

                        <div>
                            <label htmlFor="new-doi">
                                DOI
                            </label>

                            <input
                                id="new-doi"
                                name="doi"
                                type="text"
                                value={article.doi}
                                onChange={change}
                                required/>
                        </div>

                    </div>

                    {error && (
                        <p role="alert" className="error">
                            {error}
                        </p>
                    )}

                    <div className="actions form-actions">

                        <button type="submit">
                            {saving
                                ? "Salvataggio..."
                                : "Salva articolo"}
                        </button>

                        <button
                            type="button"
                            className="secondary"
                            onClick={onCancel}>
                            Annulla
                        </button>

                    </div>

                </fieldset>
            </form>
        </section>
    );
}