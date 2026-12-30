import { describe, it, expect, vi } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import App from "../App";
import ArticleForm from "../components/ArticleForm";
import ArticleFilters from "../components/ArticleFilters";
import CitationPanel from "../components/CitationPanel";

// Articolo utilizzato come dato di prova.
const original = {
    id: 1,
    title: "Robotica",
    authors: ["Andrea", "Elon"],
    abstract: "Ricerca robotica",
    publicationDate: "2026-12-12",
    doi: "10.1234/robotica"
};

// Simula una risposta HTTP.
function response(data, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        text: async () =>
            status === 204 ? "" : JSON.stringify(data)
    };
}

// Simula il backend senza utilizzare il database reale.
function mockApi() {

    let articles = [
        structuredClone(original),
        {
            ...structuredClone(original),
            id: 2,
            title: "Biologia",
            authors: ["Francesco"],
            publicationDate: "2025-06-10"
        }
    ];

    let citations = [
        {
            id: 10,
            articleId: 1,
            text: "Citazione uno"
        }
    ];

    let nextArticle = 3;
    let nextCitation = 11;

    const fetchMock = vi.fn(async (input, options = {}) => {

        const url = new URL(input, "http://localhost");
        const method = options.method || "GET";

        const body = options.body
            ? JSON.parse(options.body)
            : null;

        // API delle citazioni.
        const citationMatch = url.pathname.match(
            /^\/api\/articles\/(\d+)\/citations(?:\/(\d+))?$/
        );

        if (citationMatch) {

            const articleId = Number(citationMatch[1]);
            const id = Number(citationMatch[2]);

            if (method === "GET") {
                return response(
                    citations.filter(
                        item => item.articleId === articleId
                    )
                );
            }

            if (method === "POST") {
                const data = {
                    id: nextCitation++,
                    articleId,
                    text: body.text
                };

                citations.push(data);

                return response({ data }, 201);
            }

            if (method === "PUT") {
                const data = {
                    id,
                    articleId,
                    text: body.text
                };

                citations = citations.map(item =>
                    item.id === id ? data : item
                );

                return response({ data });
            }

            if (method === "DELETE") {
                citations = citations.filter(
                    item => item.id !== id
                );

                return response(null, 204);
            }
        }

        // API degli articoli.
        const match = url.pathname.match(
            /^\/api\/articles(?:\/(\d+))?$/
        );

        if (match) {

            const id = Number(match[1]);

            if (method === "GET") {

                const title = url.searchParams.get("title");
                const author = url.searchParams.get("author");
                const year = url.searchParams.get("year");

                return response(
                    articles.filter(item =>

                        (!title ||
                            item.title.toLowerCase().includes(
                                title.toLowerCase()
                            )) &&

                        (!author ||
                            item.authors.some(name =>
                                name.toLowerCase().includes(
                                    author.toLowerCase()
                                )
                            )) &&

                        (!year ||
                            item.publicationDate.startsWith(year))
                    )
                );
            }

            if (method === "POST") {
                const data = {
                    ...body,
                    id: nextArticle++
                };

                articles.push(data);

                return response({ data }, 201);
            }

            if (method === "PUT") {
                const data = {
                    ...body,
                    id
                };

                articles = articles.map(item =>
                    item.id === id ? data : item
                );

                return response({ data });
            }

            if (method === "DELETE") {
                articles = articles.filter(
                    item => item.id !== id
                );

                citations = citations.filter(
                    item => item.articleId !== id
                );

                return response(null, 204);
            }
        }

        return response(
            { message: "Rotta non trovata" },
            404
        );
    });

    vi.stubGlobal("fetch", fetchMock);

    return fetchMock;
}

// Funzione di supporto per compilare il form.
async function fillArticle(user) {

    await user.type(
        screen.getByLabelText("Titolo", { exact: true }),
        " Nuovo titolo "
    );

    await user.type(
        screen.getByLabelText(/Autori/),
        " Andrea, Elon "
    );

    await user.type(
        screen.getByLabelText("Abstract"),
        " Sintesi nuova "
    );

    await user.type(
        screen.getByLabelText("Data di pubblicazione"),
        "2026-12-12"
    );

    await user.type(
        screen.getByLabelText("DOI"),
        " 10.1234/nuovo "
    );
}

// ======================================================
// 1. FORM DI INSERIMENTO E MODIFICA - 6 TEST
// ======================================================

describe("Form di inserimento e modifica", () => {

    it("invia tutti i campi ripuliti e gli autori come array", async () => {

        const user = userEvent.setup();
        const save = vi.fn().mockResolvedValue();

        render(
            <ArticleForm
                onSave={save}
                onCancel={() => {}}
            />
        );

        await fillArticle(user);

        await user.click(
            screen.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(save).toHaveBeenCalledWith({
            title: "Nuovo titolo",
            authors: ["Andrea", "Elon"],
            abstract: "Sintesi nuova",
            publicationDate: "2026-12-12",
            doi: "10.1234/nuovo"
        });
    });

    it("rifiuta il form vuoto", async () => {

        const user = userEvent.setup();
        const save = vi.fn();

        render(
            <ArticleForm
                onSave={save}
                onCancel={() => {}}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(screen.getByRole("alert"))
            .toHaveTextContent("Compila tutti i campi");

        expect(save).not.toHaveBeenCalled();
    });

    it("rifiuta autori vuoti tra le virgole", async () => {

        const user = userEvent.setup();
        const save = vi.fn();

        render(
            <ArticleForm
                initialArticle={original}
                onSave={save}
                onCancel={() => {}}
            />
        );

        await user.clear(screen.getByLabelText(/Autori/));

        await user.type(
            screen.getByLabelText(/Autori/),
            "Andrea,,Elon"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(screen.getByRole("alert")).toBeVisible();
        expect(save).not.toHaveBeenCalled();
    });

    it("mostra l'errore del server e conserva i dati", async () => {

        const user = userEvent.setup();

        render(
            <ArticleForm
                initialArticle={original}
                onSave={vi.fn().mockRejectedValue(
                    new Error("Database non disponibile")
                )}
                onCancel={() => {}}
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Database non disponibile");

        expect(
            screen.getByLabelText("Titolo", { exact: true })
        ).toHaveValue("Robotica");
    });

    it("precompila la modifica e invia il titolo aggiornato", async () => {

        const user = userEvent.setup();
        const save = vi.fn().mockResolvedValue();

        render(
            <ArticleForm
                initialArticle={original}
                onSave={save}
                onCancel={() => {}}
            />
        );

        expect(screen.getByLabelText(/Autori/))
            .toHaveValue("Andrea, Elon");

        await user.clear(
            screen.getByLabelText("Titolo", { exact: true })
        );

        await user.type(
            screen.getByLabelText("Titolo", { exact: true }),
            "Modificato"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(save).toHaveBeenCalledWith(
            expect.objectContaining({
                title: "Modificato"
            })
        );
    });

    it("annulla e disabilita il pulsante durante il salvataggio", async () => {

        const user = userEvent.setup();
        const cancel = vi.fn();

        let finish;

        const save = vi.fn(
            () => new Promise(resolve => {
                finish = resolve;
            })
        );

        render(
            <ArticleForm
                initialArticle={original}
                onSave={save}
                onCancel={cancel}
            />
        );

        await user.click(
            screen.getByRole("button", { name: "Annulla" })
        );

        expect(cancel).toHaveBeenCalledOnce();

        await user.click(
            screen.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(
            screen.getByRole("button", {
                name: "Salvataggio..."
            })
        ).toBeDisabled();

        finish();

        await screen.findByRole("button", {
            name: "Salva articolo"
        });
    });
});

// ======================================================
// 2. RICERCA E FILTRI - 5 TEST
// ======================================================

describe("Ricerca e filtri", () => {

    it("invia titolo, autore e anno ripuliti", async () => {

        const user = userEvent.setup();
        const search = vi.fn();

        render(<ArticleFilters onSearch={search} />);

        await user.type(
            screen.getByLabelText("Titolo"),
            " Robotica "
        );

        await user.type(
            screen.getByLabelText("Autore"),
            " Andrea "
        );

        await user.type(
            screen.getByLabelText("Anno"),
            "2026"
        );

        await user.click(
            screen.getByRole("button", { name: "Cerca" })
        );

        expect(search).toHaveBeenCalledWith({
            title: "Robotica",
            author: "Andrea",
            year: "2026"
        });
    });

    it("permette la ricerca premendo Invio", async () => {

        const user = userEvent.setup();
        const search = vi.fn();

        render(<ArticleFilters onSearch={search} />);

        await user.type(
            screen.getByLabelText("Titolo"),
            "Robotica{Enter}"
        );

        expect(search).toHaveBeenCalledWith({
            title: "Robotica",
            author: "",
            year: ""
        });
    });

    it("rifiuta un anno che non ha quattro cifre", async () => {

        const user = userEvent.setup();
        const search = vi.fn();

        render(<ArticleFilters onSearch={search} />);

        await user.type(
            screen.getByLabelText("Anno"),
            "26"
        );

        await user.click(
            screen.getByRole("button", { name: "Cerca" })
        );

        expect(screen.getByRole("alert"))
            .toHaveTextContent("quattro cifre");

        expect(search).not.toHaveBeenCalled();
    });

    it("azzera i campi e richiede l'elenco completo", async () => {

        const user = userEvent.setup();
        const search = vi.fn();

        render(<ArticleFilters onSearch={search} />);

        await user.type(
            screen.getByLabelText("Titolo"),
            "Robotica"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Azzera filtri"
            })
        );

        expect(screen.getByLabelText("Titolo"))
            .toHaveValue("");

        expect(search).toHaveBeenCalledWith({
            title: "",
            author: "",
            year: ""
        });
    });

    it("filtra attraverso l'API e mostra risultati vuoti senza perdere il form", async () => {

        mockApi();

        const user = userEvent.setup();

        render(<App />);

        await screen.findByRole("heading", {
            name: "Robotica"
        });

        await user.type(
            screen.getByLabelText("Titolo", { exact: true }),
            "inesistente"
        );

        await user.click(
            screen.getByRole("button", { name: "Cerca" })
        );

        expect(
            await screen.findByText(/Nessun articolo trovato/)
        ).toBeVisible();

        expect(
            screen.getByLabelText("Titolo", { exact: true })
        ).toHaveValue("inesistente");

        await user.click(
            screen.getByRole("button", {
                name: "Azzera filtri"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Robotica"
            })
        ).toBeVisible();
    });
});

// ======================================================
// 3. NAVIGAZIONE E OPERAZIONI SUGLI ARTICOLI - 7 TEST
// ======================================================

describe("Navigazione e operazioni sugli articoli", () => {

    it("carica elenco, autori, date e DOI", async () => {

        mockApi();

        render(<App />);

        const card = await screen.findByRole("article", {
            name: "Robotica"
        });

        expect(within(card).getByText("Andrea, Elon"))
            .toBeVisible();

        expect(within(card).getByText("2026-12-12"))
            .toBeVisible();

        expect(within(card).getByText(/10.1234\/robotica/))
            .toBeVisible();
    });

    it("apre il nuovo articolo e torna all'elenco con Annulla", async () => {

        mockApi();

        const user = userEvent.setup();

        render(<App />);

        await screen.findByRole("heading", {
            name: "Robotica"
        });

        await user.click(
            screen.getByRole("button", {
                name: /Nuovo articolo/
            })
        );

        expect(
            screen.getByRole("form", { name: "Dati articolo" })
        ).toBeVisible();

        await user.click(
            screen.getByRole("button", { name: "Annulla" })
        );

        expect(
            screen.queryByRole("form", { name: "Dati articolo" })
        ).not.toBeInTheDocument();
    });

    it("crea un articolo tramite POST, aggiorna l'elenco e conserva il filtro attivo", async () => {

        const fetchMock = mockApi();
        const user = userEvent.setup();

        render(<App />);

        await screen.findByRole("heading", {
            name: "Robotica"
        });

        await user.type(
            screen.getByLabelText("Titolo", { exact: true }),
            "Robotica"
        );

        await user.click(
            screen.getByRole("button", { name: "Cerca" })
        );

        await waitFor(() =>
            expect(
                screen.queryByRole("heading", {
                    name: "Biologia"
                })
            ).not.toBeInTheDocument()
        );

        await user.click(
            screen.getByRole("button", {
                name: /Nuovo articolo/
            })
        );

        const form = within(
            screen.getByRole("form", { name: "Dati articolo" })
        );

        await user.type(
            form.getByLabelText("Titolo"),
            "Robotica avanzata"
        );

        await user.type(
            form.getByLabelText(/Autori/),
            "Andrea, Elon"
        );

        await user.type(
            form.getByLabelText("Abstract"),
            "Sintesi"
        );

        await user.type(
            form.getByLabelText("Data di pubblicazione"),
            "2026-12-19"
        );

        await user.type(
            form.getByLabelText("DOI"),
            "10.1234/avanzata"
        );

        await user.click(
            form.getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Robotica avanzata"
            })
        ).toBeVisible();

        expect(
            screen.getByLabelText("Titolo", { exact: true })
        ).toHaveValue("Robotica");

        expect(
            screen.queryByRole("heading", { name: "Biologia" })
        ).not.toBeInTheDocument();

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/articles",
            expect.objectContaining({ method: "POST" })
        );
    });

    it("apre la modifica, salva e aggiorna la card", async () => {

        mockApi();

        const user = userEvent.setup();

        render(<App />);

        const card = await screen.findByRole("article", {
            name: "Robotica"
        });

        await user.click(
            within(card).getByRole("button", {
                name: "Modifica"
            })
        );

        const form = screen.getByRole("form", {
            name: "Dati articolo"
        });

        const title = within(form).getByLabelText("Titolo");

        await user.clear(title);
        await user.type(title, "Robotica nuova");

        await user.click(
            within(form).getByRole("button", {
                name: "Salva articolo"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Robotica nuova"
            })
        ).toBeVisible();

        expect(
            screen.queryByRole("form", { name: "Dati articolo" })
        ).not.toBeInTheDocument();
    });

    it("apre e chiude le citazioni dell'articolo selezionato", async () => {

        mockApi();

        const user = userEvent.setup();

        render(<App />);

        const card = await screen.findByRole("article", {
            name: "Robotica"
        });

        await user.click(
            within(card).getByRole("button", {
                name: "Citazioni"
            })
        );

        expect(
            await screen.findByText("Citazione uno")
        ).toBeVisible();

        await user.click(
            screen.getByRole("button", {
                name: "Chiudi citazioni"
            })
        );

        expect(screen.queryByText("Citazione uno"))
            .not.toBeInTheDocument();
    });

    it("annullare la conferma preserva l'articolo, confermare lo elimina", async () => {

        mockApi();

        const confirm = vi.spyOn(window, "confirm")
            .mockReturnValue(false);

        const user = userEvent.setup();

        render(<App />);

        const card = await screen.findByRole("article", {
            name: "Robotica"
        });

        await user.click(
            within(card).getByRole("button", {
                name: "Elimina"
            })
        );

        expect(card).toBeInTheDocument();

        confirm.mockReturnValue(true);

        await user.click(
            within(card).getByRole("button", {
                name: "Elimina"
            })
        );

        await waitFor(() =>
            expect(
                screen.queryByRole("article", {
                    name: "Robotica"
                })
            ).not.toBeInTheDocument()
        );

        expect(
            screen.getByRole("article", { name: "Biologia" })
        ).toBeVisible();
    });

    it("mostra l'errore del server e permette Riprova", async () => {

        const fetchMock = mockApi();

        fetchMock.mockResolvedValueOnce(
            response(
                { message: "Server non disponibile" },
                500
            )
        );

        const user = userEvent.setup();

        render(<App />);

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Server non disponibile");

        await user.click(
            screen.getByRole("button", { name: "Riprova" })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Robotica"
            })
        ).toBeVisible();
    });
});

// ======================================================
// 4. PANNELLO CITAZIONI - 7 TEST
// ======================================================

describe("Pannello citazioni", () => {

    it("legge le citazioni dell'articolo selezionato", async () => {

        const fetchMock = mockApi();

        render(
            <CitationPanel
                article={original}
                onClose={() => {}}/>
        );

        expect(
            await screen.findByText("Citazione uno")
        ).toBeVisible();

        expect(fetchMock.mock.calls[0][0])
            .toBe("/api/articles/1/citations");
    });

    it("mostra lo stato vuoto", async () => {

        mockApi();

        render(
            <CitationPanel
                article={{ ...original, id: 2 }}
                onClose={() => {}}/>
        );

        expect(
            await screen.findByText("Nessuna citazione presente.")
        ).toBeVisible();
    });

    it("aggiunge una citazione e ripulisce il testo", async () => {

        mockApi();

        const user = userEvent.setup();

        render(
            <CitationPanel
                article={original}
                onClose={() => {}}/>
        );

        await screen.findByText("Citazione uno");

        await user.type(
            screen.getByLabelText("Nuova citazione"),
            "  Citazione nuova  "
        );

        await user.click(
            screen.getByRole("button", {
                name: "Salva citazione"
            })
        );

        expect(
            await screen.findByText("Citazione nuova")
        ).toBeVisible();

        expect(screen.getByLabelText("Nuova citazione"))
            .toHaveValue("");
    });

    it("modifica una citazione esistente", async () => {

        mockApi();

        const user = userEvent.setup();

        render(
            <CitationPanel
                article={original}
                onClose={() => {}}/>
        );

        await screen.findByText("Citazione uno");

        await user.click(
            screen.getByRole("button", {
                name: "Modifica citazione"
            })
        );

        const field = screen.getByLabelText(
            "Modifica testo citazione"
        );

        await user.clear(field);
        await user.type(field, "Testo aggiornato");

        await user.click(
            screen.getByRole("button", {
                name: "Salva citazione"
            })
        );

        expect(
            await screen.findByText("Testo aggiornato")
        ).toBeVisible();

        expect(screen.queryByText("Citazione uno"))
            .not.toBeInTheDocument();
    });

    it("elimina una citazione dopo conferma", async () => {

        mockApi();

        vi.spyOn(window, "confirm").mockReturnValue(true);

        const user = userEvent.setup();

        render(
            <CitationPanel
                article={original}
                onClose={() => {}}/>
        );

        await screen.findByText("Citazione uno");

        await user.click(
            screen.getByRole("button", {
                name: "Elimina citazione"
            })
        );

        expect(
            await screen.findByText("Nessuna citazione presente.")
        ).toBeVisible();
    });

    it("rifiuta un testo vuoto senza inviare POST", async () => {

        const fetchMock = mockApi();
        const user = userEvent.setup();

        render(
            <CitationPanel
                article={original}
                onClose={() => {}}
            />
        );

        await screen.findByText("Citazione uno");

        await user.click(
            screen.getByRole("button", {
                name: "Salva citazione"
            })
        );

        expect(screen.getByRole("alert"))
            .toHaveTextContent("obbligatorio");

        expect(
            fetchMock.mock.calls.filter(
                ([, options]) => options?.method === "POST"
            )
        ).toHaveLength(0);
    });

    it("mostra l'errore di salvataggio e conserva il testo", async () => {

        const fetchMock = mockApi();
        const user = userEvent.setup();

        render(
            <CitationPanel
                article={original}
                onClose={() => {}}/>
        );

        await screen.findByText("Citazione uno");

        fetchMock.mockResolvedValueOnce(
            response(
                { message: "Salvataggio fallito" },
                500
            )
        );

        await user.type(
            screen.getByLabelText("Nuova citazione"),
            "Da conservare"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Salva citazione"
            })
        );

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Salvataggio fallito");

        expect(screen.getByLabelText("Nuova citazione"))
            .toHaveValue("Da conservare");
    });
});