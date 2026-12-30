import { useState } from "react";

export default function ArticleFilters({ onSearch }) {

    const [draft, setDraft] = useState({
        title: "",
        author: "",
        year: ""
    });

    const [error, setError] = useState("");

    // Aggiorna il campo modificato dall'utente.
    function change(event) {
        const { name, value } = event.target;

        setDraft(previous => ({
            ...previous,
            [name]: value
        }));
    }

    // Valida e invia i filtri ad App.
    function submit(event) {
        event.preventDefault();

        const year = draft.year.trim();

        if (year && !/^\d{4}$/.test(year)) {
            setError("L'anno deve contenere quattro cifre.");
            return;
        }

        setError("");

        onSearch({
            title: draft.title.trim(),
            author: draft.author.trim(),
            year
        });
    }

    // Ripristina la ricerca senza filtri.
    function reset() {
        const empty = {
            title: "",
            author: "",
            year: ""
        };

        setDraft(empty);
        setError("");
        onSearch(empty);
    }

    return (
        <form
            className="filters"
            onSubmit={submit}
            aria-label="Ricerca articoli"
            noValidate>
            <div>
                <label htmlFor="search-title">
                    Titolo
                </label>

                <input
                    id="search-title"
                    name="title"
                    value={draft.title}
                    onChange={change}
                    placeholder="Cerca nel titolo"/>
            </div>

            <div>
                <label htmlFor="search-author">
                    Autore
                </label>

                <input
                    id="search-author"
                    name="author"
                    value={draft.author}
                    onChange={change}
                    placeholder="Nome dell'autore"/>
            </div>

            <div>
                <label htmlFor="search-year">
                    Anno
                </label>

                <input
                    id="search-year"
                    name="year"
                    inputMode="numeric"
                    value={draft.year}
                    onChange={change}
                    placeholder="2026"/>
            </div>

            <div className="actions">

                <button type="submit">
                    Cerca
                </button>

                <button
                    type="button"
                    className="secondary"
                    onClick={reset}>
                    Azzera filtri
                </button>

            </div>

            {error && (
                <p className="error" role="alert">
                    {error}
                </p>
            )}

        </form>
    );
}