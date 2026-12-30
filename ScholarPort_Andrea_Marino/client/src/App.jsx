import { useEffect, useState } from "react";
import ArticleCard from "./components/ArticleCard";
import ArticleFilters from "./components/ArticleFilters";
import ArticleForm from "./components/ArticleForm";
import CitationPanel from "./components/CitationPanel";
import { api } from "./api";

const emptyFilters = {
    title: "",
    author: "",
    year: ""
};

export default function App() {

    // Inizializzazione degli stati
    const [filters, setFilters] = useState(emptyFilters);
    const [reload, setReload] = useState(0);

    const [list, setList] = useState({
        items: [],
        loading: true,
        error: ""
    });

    const [form, setForm] = useState(null);
    const [selected, setSelected] = useState(null);
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
    const [deleting, setDeleting] = useState(false);

    // Recupera gli articoli quando cambiano i filtri
    // oppure quando viene richiesto un aggiornamento.
    useEffect(() => {
        let ignore = false;

        const parameters = new URLSearchParams();

        for (const [name, value] of Object.entries(filters)) {
            if (value) {
                parameters.set(name, value);
            }
        }

        const query = parameters.toString();

        async function loadArticles() {
            try {
                const items = await api(
                    `/api/articles${query ? `?${query}` : ""}`
                );

                if (!ignore) {
                    setList({
                        items,
                        loading: false,
                        error: ""
                    });
                }

            } catch (error) {
                if (!ignore) {
                    setList(previous => ({
                        ...previous,
                        loading: false,
                        error: error.message
                    }));
                }
            }
        }

        loadArticles();

        // Ignora le risposte delle richieste precedenti
        // quando parte una nuova ricerca.
        return () => {
            ignore = true;
        };

    }, [filters, reload]);

    // Gestione della ricerca
    function search(next) {
        setList(previous => ({
            ...previous,
            loading: true,
            error: ""
        }));

        setFilters(next);
        setNotice("");
    }

    // Ricarica gli articoli mantenendo i filtri attivi.
    function refresh() {
        setList(previous => ({
            ...previous,
            loading: true,
            error: ""
        }));

        setReload(previous => previous + 1);
    }

    // Creazione oppure modifica di un articolo.
    async function saveArticle(payload) {
        const existing = form.article;

        const path = existing
            ? `/api/articles/${existing.id}`
            : "/api/articles";

        await api(path, {
            method: existing ? "PUT" : "POST",
            body: JSON.stringify(payload)
        });

        setForm(null);
        setActionError("");
        setNotice("Articolo salvato.");

        // Aggiorna l'elenco dopo il salvataggio.
        refresh();
    }

    // Eliminazione di un articolo.
    async function deleteArticle(article) {

        if (
            deleting ||
            !window.confirm(
                `Eliminare “${article.title}” e le sue citazioni?`
            )
        ) {
            return;
        }

        setDeleting(true);
        setActionError("");
        setNotice("");

        try {
            await api(`/api/articles/${article.id}`, {
                method: "DELETE"
            });

            setNotice("Articolo eliminato.");
            refresh();

        } catch (error) {
            setActionError(error.message);

        } finally {
            setDeleting(false);
        }
    }

    // Apre il form in modalità inserimento o modifica.
    function openForm(article = null) {
        setForm({ article });
        setSelected(null);
        setNotice("");
        setActionError("");
    }

    // Impedisce di avviare altre operazioni
    // mentre è aperto un pannello.
    const actionLocked =
        form !== null ||
        selected !== null ||
        deleting;

    // <> sintassi abbreviata del React Fragment, è esteticamente più semplice la lettura.
    return (
        <>
            <header className="hero">
                <div className="shell">

                    <h1>ScholarPort</h1>

                    <p className="hero-description">
                        Portfolio accademico
                    </p>

                    <button
                        type="button"
                        disabled={actionLocked}
                        onClick={() => openForm()}>
                        + Nuovo articolo
                    </button>

                </div>
            </header>

            <main className="shell">

                {notice && (
                    <p role="status" className="success">
                        {notice}
                    </p>
                )}

                {actionError && (
                    <p role="alert" className="error">
                        {actionError}
                    </p>
                )}

                {form && (
                    <ArticleForm
                        key={form.article?.id ?? "new"}
                        initialArticle={form.article}
                        onSave={saveArticle}
                        onCancel={() => setForm(null)}
                    />
                )}

                {selected && (
                    <CitationPanel
                        key={selected.id}
                        article={selected}
                        onClose={() => setSelected(null)}
                    />
                )}

                <section
                    className="panel"
                    aria-labelledby="articles-heading">

                    <div className="section-heading">

                        <h2 id="articles-heading">
                            Le pubblicazioni
                        </h2>

                        {!list.loading && !list.error && (
                            <span className="muted">
                                {list.items.length} risultati
                            </span>
                        )}

                    </div>

                    <ArticleFilters onSearch={search} />

                    {list.loading && (
                        <p role="status">
                            Caricamento degli articoli...
                        </p>
                    )}

                    {list.error && (
                        <div>
                            <p role="alert" className="error">
                                {list.error}
                            </p>

                            <button
                                type="button"
                                onClick={refresh}>
                                Riprova
                            </button>
                        </div>
                    )}

                    {!list.loading &&
                        !list.error &&
                        list.items.length === 0 && (
                            <p className="empty">
                                Nessun articolo trovato.
                                Prova a cambiare i filtri o
                                aggiungi una pubblicazione.
                            </p>
                        )}

                    {!list.loading && !list.error && (
                        <div className="article-grid">

                            {list.items.map(article => (
                                <ArticleCard
                                    key={article.id}
                                    article={article}
                                    onEdit={openForm}
                                    onDelete={deleteArticle}
                                    disabled={actionLocked}
                                    onCitations={setSelected}/>
                            ))}

                        </div>
                    )}

                </section>

            </main>
        </>
    );
}