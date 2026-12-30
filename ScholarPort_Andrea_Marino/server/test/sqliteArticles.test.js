const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { once } = require("node:events");

const { openDatabase } = require("../src/database/connection");
const initializeDatabase = require("../src/database/initialize");
const createRepository = require("../src/repositories/sqliteArticleRepository");
const createCitationRepository = require(
    "../src/repositories/sqliteCitationRepository"
);
const createApp = require("../src/app");

const valid = {
    title: " Persistente ",
    authors: [" Andrea ", " Francesco "],
    abstract: " Sintesi ",
    publicationDate: "2026-12-09",
    doi: " 10.1234/test "
};

test("SQLite: API e persistenza dopo riapertura del database", async t => {
    const directory = mkdtempSync(
        path.join(tmpdir(), "portfolio-api-")
    );

    const file = path.join(directory, "test.sqlite");

    let db;
    let server;

    async function start() {
        db = openDatabase(file);
        initializeDatabase(db);

        const repository = createRepository(db);

        server = createApp({
            articleRepository: repository,
            citationRepository: createCitationRepository(db)
        }).listen(0, "127.0.0.1");

        await once(server, "listening");

        return `http://127.0.0.1:${server.address().port}`;
    }

    async function stop() {
        if (server?.listening) {
            await new Promise(resolve => {
                server.close(resolve);
            });
        }

        if (db?.isOpen) {
            db.close();
        }
    }

    t.after(async () => {
        await stop();

        rmSync(directory, {
            recursive: true,
            force: true
        });
    });

    let base = await start();
    let created;

    function post(data) {
        return fetch(`${base}/api/articles`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });
    }

    await t.test("database vuoto e POST con tutti i campi", async () => {
        const initialResponse = await fetch(`${base}/api/articles`);

        assert.deepEqual(await initialResponse.json(), []);

        const response = await post({
            ...valid,
            id: 999,
            extra: "ignora"
        });

        assert.equal(response.status, 201);

        created = (await response.json()).data;

        assert.deepEqual(created, {
            id: 1,
            title: "Persistente",
            authors: ["Andrea", "Francesco"],
            abstract: "Sintesi",
            publicationDate: "2026-12-09",
            doi: "10.1234/test"
        });
    });

    await t.test("GET lista e dettaglio preservano ordine autori", async () => {
        const detail = await fetch(`${base}/api/articles/1`);
        const list = await fetch(`${base}/api/articles`);

        assert.deepEqual(await detail.json(), created);
        assert.deepEqual(await list.json(), [created]);

        assert.equal(
            (await fetch(`${base}/api/articles/99`)).status,
            404
        );

        assert.equal(
            (await fetch(`${base}/api/articles/abc`)).status,
            400
        );
    });

    await t.test("input non valido non produce righe", async () => {
        const invalidInputs = [
            { ...valid, title: "" },
            { ...valid, authors: [] },
            { ...valid, publicationDate: "2026-02-30" },
            { ...valid, doi: 123 }
        ];

        for (const input of invalidInputs) {
            const response = await post(input);
            assert.equal(response.status, 400);
        }

        const result = db.prepare(`
            SELECT COUNT(*) AS count
            FROM articles
        `).get();

        assert.equal(result.count, 1);
    });

    await t.test("riavvio HTTP e riapertura SQLite mantengono dati", async () => {
        await stop();
        base = await start();

        const response = await fetch(`${base}/api/articles/1`);

        assert.deepEqual(await response.json(), created);

        const secondResponse = await post({
            ...valid,
            title: "Secondo"
        });

        assert.equal(secondResponse.status, 201);
        assert.equal((await secondResponse.json()).data.id, 2);
    });
});

test("SQLite: transazione annullata se un autore viola un vincolo", async () => {
    const db = openDatabase(":memory:");

    try {
        initializeDatabase(db);

        const repository = createRepository(db);

        await assert.rejects(
            repository.create({
                ...valid,
                title: "Test",
                authors: ["Valido", ""]
            })
        );

        const articles = db.prepare(`
            SELECT COUNT(*) AS count
            FROM articles
        `).get();

        const authors = db.prepare(`
            SELECT COUNT(*) AS count
            FROM article_authors
        `).get();

        assert.equal(articles.count, 0);
        assert.equal(authors.count, 0);

        assert.deepEqual(await repository.findAll(), []);
        assert.equal(await repository.findById(99), null);
    } finally {
        db.close();
    }
});