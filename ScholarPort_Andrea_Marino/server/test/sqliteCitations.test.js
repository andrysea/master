const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

const { openDatabase } = require("../src/database/connection");
const initializeDatabase = require("../src/database/initialize");
const createArticleRepository = require(
    "../src/repositories/sqliteArticleRepository"
);
const createCitationRepository = require(
    "../src/repositories/sqliteCitationRepository"
);
const createApp = require("../src/app");

test("GET citazioni: lettura e controllo articolo", async t => {
    const db = openDatabase(":memory:");
    initializeDatabase(db);

    const articleRepository = createArticleRepository(db);
    const citationRepository = createCitationRepository(db);

    const input = {
        title: "Primo",
        authors: ["Andrea"],
        abstract: "Sintesi",
        publicationDate: "2026-12-12",
        doi: "10.1234/primo"
    };

    await articleRepository.create(input);

    await articleRepository.create({
        ...input,
        title: "Secondo"
    });

    const server = createApp({
        articleRepository,
        citationRepository
    }).listen(0, "127.0.0.1");

    await once(server, "listening");

    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        db.close();
    });

    const base =
        `http://127.0.0.1:${server.address().port}/api/articles`;

    await t.test("articolo senza citazioni: 200 e array vuoto", async () => {
        const response = await fetch(`${base}/1/citations`);

        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), []);
    });

    await t.test("citazioni del solo articolo richiesto, ordinate", async () => {
        const insert = db.prepare(`
            INSERT INTO citations (article_id, text)
            VALUES (?, ?)
        `);

        insert.run(1, "Prima citazione");
        insert.run(2, "Altro articolo");
        insert.run(1, "Seconda citazione");

        const response = await fetch(`${base}/1/citations`);

        assert.equal(response.status, 200);

        assert.deepEqual(await response.json(), [
            {
                id: 1,
                articleId: 1,
                text: "Prima citazione"
            },
            {
                id: 3,
                articleId: 1,
                text: "Seconda citazione"
            }
        ]);
    });

    await t.test("articolo inesistente: 404", async () => {
        const response = await fetch(`${base}/999/citations`);

        assert.equal(response.status, 404);

        assert.deepEqual(await response.json(), {
            message: "Articolo non trovato"
        });
    });

    await t.test("ID non validi: 400", async () => {
        for (const id of ["abc", "0", "-1", "1.5"]) {
            const response = await fetch(
                `${base}/${id}/citations`
            );

            assert.equal(response.status, 400);
        }
    });

    await t.test("rotte degli articoli ancora accessibili", async () => {
        const detail = await fetch(`${base}/1`);
        assert.equal(detail.status, 200);

        const list = await fetch(base);
        assert.equal(list.status, 200);
        assert.equal((await list.json()).length, 2);
    });
});