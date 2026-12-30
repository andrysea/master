import { useEffect, useState } from "react";
import { api } from "../api";

export default function CitationPanel({ article, onClose }) {

    // Inizializzazione degli stati.
    const [citations, setCitations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [reload, setReload] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [text, setText] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [notice, setNotice] = useState("");

    // Indirizzo delle API delle citazioni.
    const path = `/api/articles/${article.id}/citations`;

    // Caricamento delle citazioni dell'articolo selezionato.
    useEffect(() => {
        let ignore = false;

        api(path)
            .then(data => {
                if (!ignore) {
                    setCitations(data);
                }
            })
            .catch(error => {
                if (!ignore) {
                    setLoadError(error.message);
                }
            })
            .finally(() => {
                if (!ignore) {
                    setLoading(false);
                }
            });

        return () => {
            ignore = true;
        };

    }, [path, reload]);

    // Inserimento oppure modifica di una citazione.
    async function submit(event) {
        event.preventDefault();

        if (busy || loading || loadError) {
            return;
        }

        if (!text.trim()) {
            setError("Il testo della citazione è obbligatorio.");
            return;
        }

        setBusy(true);
        setError("");
        setNotice("");

        try {
            const result = await api(
                editingId === null
                    ? path
                    : `${path}/${editingId}`,
                {
                    method: editingId === null ? "POST" : "PUT",

                    body: JSON.stringify({
                        text: text.trim()
                    })
                }
            );

            // Aggiornamento immutabile delle citazioni.
            setCitations(previous =>
                editingId === null
                    ? [...previous, result.data]
                    : previous.map(item =>
                        item.id === editingId
                            ? result.data
                            : item
                    )
            );

            setText("");
            setEditingId(null);
            setNotice("Citazione salvata.");

        } catch (error) {
            setError(error.message);

        } finally {
            setBusy(false);
        }
    }

    // Eliminazione di una citazione.
    async function remove(citation) {

        if (!window.confirm("Eliminare questa citazione?")) {
            return;
        }

        setBusy(true);
        setError("");
        setNotice("");

        try {
            await api(`${path}/${citation.id}`, {
                method: "DELETE"
            });

            // Rimuove la citazione dall'elenco locale.
            setCitations(previous =>
                previous.filter(item => item.id !== citation.id)
            );

            if (editingId === citation.id) {
                setEditingId(null);
                setText("");
            }

            setNotice("Citazione eliminata.");

        } catch (error) {
            setError(error.message);

        } finally {
            setBusy(false);
        }
    }

    return (
        <section
            className="panel citations"
            aria-labelledby="citations-heading">

            <div className="section-heading">

                <div>
                    <h2 id="citations-heading">
                        Citazioni — {article.title}
                    </h2>
                </div>

                <button
                    type="button"
                    className="secondary"
                    disabled={busy}
                    onClick={onClose}>
                    Chiudi citazioni
                </button>

            </div>

            {loading && (
                <p role="status">
                    Caricamento delle citazioni...
                </p>
            )}

            {loadError && (
                <div>
                    <p role="alert" className="error">
                        {loadError}
                    </p>

                    <button
                        type="button"
                        onClick={() => {
                            setLoadError("");
                            setLoading(true);
                            setReload(previous => previous + 1);
                        }}>
                        Riprova citazioni
                    </button>
                </div>
            )}

            {error && (
                <p role="alert" className="error">
                    {error}
                </p>
            )}

            {notice && (
                <p role="status" className="success">
                    {notice}
                </p>
            )}

            {!loading &&
                citations.length === 0 &&
                !error &&
                !loadError && (
                    <p>Nessuna citazione presente.</p>
                )}

            <ol className="citation-list">

                {citations.map(citation => (
                    <li key={citation.id}>

                        <p>{citation.text}</p>

                        <div className="actions">

                            <button
                                type="button"
                                className="secondary"
                                disabled={
                                    busy || loading ||
                                    Boolean(loadError)
                                }
                                onClick={() => {
                                    setEditingId(citation.id);
                                    setText(citation.text);
                                    setError("");
                                    setNotice("");
                                }}>
                                Modifica citazione
                            </button>

                            <button
                                type="button"
                                className="danger"
                                disabled={
                                    busy || loading ||
                                    Boolean(loadError)
                                }
                                onClick={() => remove(citation)}>
                                Elimina citazione
                            </button>

                        </div>
                    </li>
                ))}

            </ol>

            <form
                onSubmit={submit}
                noValidate
                aria-label="Dati citazione">

                <fieldset
                    disabled={
                        busy || loading || Boolean(loadError)
                    }>

                    <label htmlFor="citation-text">
                        {editingId === null
                            ? "Nuova citazione"
                            : "Modifica testo citazione"}
                    </label>

                    <textarea
                        id="citation-text"
                        rows={3}
                        value={text}
                        onChange={event =>
                            setText(event.target.value)
                        }
                        required/>

                    <div className="actions form-actions">

                        <button type="submit">
                            {busy
                                ? "Operazione in corso..."
                                : "Salva citazione"}
                        </button>

                        {editingId !== null && (
                            <button
                                type="button"
                                className="secondary"
                                onClick={() => {
                                    setEditingId(null);
                                    setText("");
                                    setError("");
                                }}>
                                Annulla modifica citazione
                            </button>
                        )}

                    </div>

                </fieldset>
            </form>
        </section>
    );
}