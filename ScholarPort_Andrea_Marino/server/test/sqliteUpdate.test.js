const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

const { openDatabase } = require("../src/database/connection");
const initializeDatabase = require("../src/database/initialize");
const createRepository = require(
    "../src/repositories/sqliteArticleRepository"
);
const createCitationRepository = require(
    "../src/repositories/sqliteCitationRepository"
);
const createApp = require("../src/app");

test("PUT SQLite: aggiornamento, validazione e rollback", async t => {
    const db = openDatabase(":memory:");
    initializeDatabase(db);

    const repository = createRepository(db);

    const original = {
        title: "Prima",
        authors: ["Andrea", "Francesco"],
        abstract: "Sintesi",
        publicationDate: "2026-12-09",
        doi: "10.1234/prima"
    };

    await repository.create(original);

    db.prepare(`
        INSERT INTO citations (article_id, text)
        VALUES (?, ?)
    `).run(1, "Citazione da mantenere");

    const server = createApp({
            articleRepository: repository,
            citationRepository: createCitationRepository(db)
    }).listen(0, "127.0.0.1");

    await once(server, "listening");

    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        db.close();
    });

    const base =
        `http://127.0.0.1:${server.address().port}/api/articles`;

    function put(id, body) {
        return fetch(`${base}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });
    }

    const updated = {
        title: " Dopo ",
        authors: [" Elon ", " Andrea "],
        abstract: " Nuova sintesi ",
        publicationDate: "2024-02-29",
        doi: " 10.1234/dopo "
    };

    let saved;

    await t.test("aggiorna campi e autori conservando ID e citazioni", async () => {
        const response = await put(1, {
            ...updated,
            id: 500
        });

        assert.equal(response.status, 200);

        saved = (await response.json()).data;

        assert.deepEqual(saved, {
            id: 1,
            title: "Dopo",
            authors: ["Elon", "Andrea"],
            abstract: "Nuova sintesi",
            publicationDate: "2024-02-29",
            doi: "10.1234/dopo"
        });

        const detail = await fetch(`${base}/1`);
        assert.deepEqual(await detail.json(), saved);

        const authors = db.prepare(`
            SELECT COUNT(*) AS count FROM article_authors
        `).get();

        assert.equal(authors.count, 2);

        const citation = db.prepare(`
            SELECT text FROM citations WHERE article_id = 1
        `).get();

        assert.equal(citation.text, "Citazione da mantenere");
    });

    await t.test("articolo assente: 404 senza inserimento", async () => {
        const response = await put(99, updated);
        assert.equal(response.status, 404);

        const result = db.prepare(`
            SELECT COUNT(*) AS count FROM articles
        `).get();

        assert.equal(result.count, 1);
    });

    await t.test("ID non valido: 400", async () => {
        for (const id of ["abc", "0", "-1", "1.5"]) {
            const response = await put(id, updated);
            assert.equal(response.status, 400);
        }
    });

    await t.test("dati non validi: 400 senza modifiche", async () => {
        const invalidInputs = [
            { title: "Solo titolo" },
            { ...updated, title: "" },
            { ...updated, authors: [] },
            { ...updated, publicationDate: "2026-02-30" }
        ];

        for (const input of invalidInputs) {
            const response = await put(1, input);
            assert.equal(response.status, 400);
        }

        assert.deepEqual(await repository.findById(1), saved);
    });

    await t.test("errore autori: ripristino completo dei dati precedenti", async () => {
        // Chiamata diretta per simulare un errore SQL dopo l'UPDATE.
        await assert.rejects(
            repository.update(1, {
                ...updated,
                authors: ["Valido", ""]
            })
        );

        assert.deepEqual(await repository.findById(1), saved);
    });
});