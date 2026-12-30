const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

const createApp = require("../src/app");
const { openDatabase } = require("../src/database/connection");
const initializeDatabase = require("../src/database/initialize");
const createArticleRepository = require(
    "../src/repositories/sqliteArticleRepository"
);
const createCitationRepository = require(
    "../src/repositories/sqliteCitationRepository"
);

// Ogni test riceve un database nuovo e un server su una porta libera.
async function setup(t) {
    const db = openDatabase(":memory:");
    let server;

    t.after(async () => {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        if (db.isOpen) {
            db.close();
        }
    });

    initializeDatabase(db);

    const articleRepository = createArticleRepository(db);
    const citationRepository = createCitationRepository(db);

    const a = await articleRepository.create({
        title: "Robotica spaziale",
        authors: ["Andrea Marino", "Elon Musk"],
        abstract: "Ricerca A",
        publicationDate: "2026-12-12",
        doi: "10.1234/a"
    });

    const b = await articleRepository.create({
        title: "Biologia marina",
        authors: ["Francesco Totti"],
        abstract: "Ricerca B",
        publicationDate: "2025-06-10",
        doi: "10.1234/b"
    });

    // ID diversi da quelli degli articoli:
    // permettono di rilevare parametri invertiti nelle query.
    const insertCitation = db.prepare(`
        INSERT INTO citations (id, article_id, text)
        VALUES (?, ?, ?)
    `);

    insertCitation.run(10, a.id, "Citazione A");
    insertCitation.run(20, b.id, "Citazione B");

    server = createApp({
        articleRepository,
        citationRepository
    }).listen(0, "127.0.0.1");

    await once(server, "listening");

    const base =
        `http://127.0.0.1:${server.address().port}/api/articles`;

    async function request(method, route = "", body) {
        const options = { method };

        if (body !== undefined) {
            options.headers = {
                "Content-Type": "application/json"
            };
            options.body = JSON.stringify(body);
        }

        const response = await fetch(base + route, options);
        const text = await response.text();

        return {
            status: response.status,
            body: text === "" ? "" : JSON.parse(text)
        };
    }

    return { db, request, a, b };
}

// RICERCA E FILTRI

test("Filtri: titolo parziale senza distinzione di maiuscole", async t => {
    const { request, a } = await setup(t);

    const result = await request("GET", "?title=ROBO");

    assert.equal(result.status, 200);
    assert.deepEqual(result.body, [a]);
});

test("Filtri: autore parziale conserva tutti gli autori", async t => {
    const { request, a } = await setup(t);

    const result = await request("GET", "?author=ELON");

    assert.equal(result.status, 200);
    assert.deepEqual(result.body, [a]);
});

test("Filtri: anno di pubblicazione", async t => {
    const { request, b } = await setup(t);

    const result = await request("GET", "?year=2025");

    assert.equal(result.status, 200);
    assert.deepEqual(result.body, [b]);
});

test("Filtri: combinazioni in AND e risultati vuoti", async t => {
    const { request, a } = await setup(t);

    const match = await request(
        "GET",
        "?title=robo&author=andrea&year=2026"
    );

    assert.equal(match.status, 200);
    assert.deepEqual(match.body, [a]);

    const empty = await request(
        "GET",
        "?author=elon&year=2025"
    );

    assert.equal(empty.status, 200);
    assert.deepEqual(empty.body, []);
});

test("Filtri: spazi rimossi e valori vuoti ignorati", async t => {
    const { request, a, b } = await setup(t);

    const all = await request(
        "GET",
        "?title=%20&author=&year=%20"
    );

    assert.equal(all.status, 200);
    assert.deepEqual(all.body, [a, b]);

    const filtered = await request(
        "GET",
        "?author=%20Elon%20&year=%202026%20"
    );

    assert.equal(filtered.status, 200);
    assert.deepEqual(filtered.body, [a]);
});

test("Filtri: nessun parametro restituisce tutti gli articoli", async t => {
    const { request, a, b } = await setup(t);

    const result = await request("GET");

    assert.equal(result.status, 200);
    assert.deepEqual(result.body, [a, b]);
});

test("Filtri: anno errato e parametri ripetuti restituiscono 400", async t => {
    const { request } = await setup(t);

    const queries = [
        "?year=26",
        "?year=abcd",
        "?year=2026&year=2025",
        "?title=a&title=b",
        "?author=a&author=b"
    ];

    for (const query of queries) {
        const result = await request("GET", query);
        assert.equal(result.status, 400, query);
    }
});

test("Filtri: valori SQL e caratteri speciali trattati come testo", async t => {
    const { request, a, b } = await setup(t);

    for (const title of ["' OR 1=1 --", "%", "_"]) {
        const result = await request(
            "GET",
            "?title=" + encodeURIComponent(title)
        );

        assert.equal(result.status, 200);
        assert.deepEqual(result.body, []);
    }

    assert.deepEqual(
        (await request("GET")).body,
        [a, b]
    );
});

// INSERIMENTO CITAZIONI

test("POST citazione: testo ripulito, ID server e lettura successiva", async t => {
    const { request, a, b } = await setup(t);

    const result = await request(
        "POST",
        `/${a.id}/citations`,
        {
            text: "  Nuova citazione  ",
            id: 999,
            articleId: b.id
        }
    );

    assert.equal(result.status, 201);

    const created = result.body.data;

    assert.equal(created.articleId, a.id);
    assert.equal(created.text, "Nuova citazione");
    assert.ok(
        Number.isSafeInteger(created.id) &&
        created.id > 0
    );
    assert.notEqual(created.id, 999);

    const list = await request(
        "GET",
        `/${a.id}/citations`
    );

    assert.equal(list.status, 200);
    assert.deepEqual(list.body, [
        {
            id: 10,
            articleId: a.id,
            text: "Citazione A"
        },
        created
    ]);
});

test("POST citazione: testo assente, vuoto o non stringa rifiutato", async t => {
    const { request, a } = await setup(t);

    const invalidInputs = [
        {},
        { text: "" },
        { text: "   " },
        { text: 123 },
        { text: null }
    ];

    for (const body of invalidInputs) {
        const result = await request(
            "POST",
            `/${a.id}/citations`,
            body
        );

        assert.equal(result.status, 400);
    }

    const list = await request(
        "GET",
        `/${a.id}/citations`
    );

    assert.deepEqual(list.body, [
        {
            id: 10,
            articleId: a.id,
            text: "Citazione A"
        }
    ]);
});

test("POST citazione: articolo assente o ID non valido", async t => {
    const { request, db } = await setup(t);

    const missing = await request(
        "POST",
        "/999/citations",
        { text: "Prova" }
    );

    assert.equal(missing.status, 404);

    const invalid = await request(
        "POST",
        "/abc/citations",
        { text: "Prova" }
    );

    assert.equal(invalid.status, 400);

    const count = db.prepare(`
        SELECT COUNT(*) AS n FROM citations
    `).get();

    assert.equal(count.n, 2);
});

// MODIFICA CITAZIONI

test("PUT citazione: modifica il testo conservando ID e articolo", async t => {
    const { request, a, b } = await setup(t);

    const result = await request(
        "PUT",
        `/${a.id}/citations/10`,
        { text: "  Modificata  " }
    );

    assert.equal(result.status, 200);

    const expected = {
        id: 10,
        articleId: a.id,
        text: "Modificata"
    };

    assert.deepEqual(result.body.data, expected);

    const first = await request(
        "GET",
        `/${a.id}/citations`
    );

    assert.deepEqual(first.body, [expected]);

    const second = await request(
        "GET",
        `/${b.id}/citations`
    );

    assert.deepEqual(second.body, [
        {
            id: 20,
            articleId: b.id,
            text: "Citazione B"
        }
    ]);
});

test("PUT citazione: citazione assente, altro articolo o articolo assente", async t => {
    const { request, a, b } = await setup(t);

    const routes = [
        `/${a.id}/citations/999`,
        `/${b.id}/citations/10`,
        "/999/citations/10"
    ];

    for (const route of routes) {
        const result = await request(
            "PUT",
            route,
            { text: "Non salvare" }
        );

        assert.equal(result.status, 404);
    }

    const list = await request(
        "GET",
        `/${a.id}/citations`
    );

    assert.deepEqual(list.body, [
        {
            id: 10,
            articleId: a.id,
            text: "Citazione A"
        }
    ]);
});

test("PUT citazione: ID e testo non validi non modificano i dati", async t => {
    const { request, a } = await setup(t);

    const routes = [
        "/abc/citations/10",
        `/${a.id}/citations/abc`,
        `/${a.id}/citations/0`
    ];

    for (const route of routes) {
        const result = await request(
            "PUT",
            route,
            { text: "Prova" }
        );

        assert.equal(result.status, 400);
    }

    for (const body of [{}, { text: " " }, { text: 123 }]) {
        const result = await request(
            "PUT",
            `/${a.id}/citations/10`,
            body
        );

        assert.equal(result.status, 400);
    }

    const list = await request(
        "GET",
        `/${a.id}/citations`
    );

    assert.deepEqual(list.body, [
        {
            id: 10,
            articleId: a.id,
            text: "Citazione A"
        }
    ]);
});

// CANCELLAZIONI

test("DELETE citazione: 204 vuoto, successiva 404 e altre citazioni conservate", async t => {
    const { request, a, b } = await setup(t);

    const result = await request(
        "DELETE",
        `/${a.id}/citations/10`
    );

    assert.equal(result.status, 204);
    assert.equal(result.body, "");

    const repeated = await request(
        "DELETE",
        `/${a.id}/citations/10`
    );

    assert.equal(repeated.status, 404);

    const first = await request(
        "GET",
        `/${a.id}/citations`
    );

    assert.deepEqual(first.body, []);

    const second = await request(
        "GET",
        `/${b.id}/citations`
    );

    assert.deepEqual(second.body, [
        {
            id: 20,
            articleId: b.id,
            text: "Citazione B"
        }
    ]);
});

test("DELETE citazione: errori e articolo sbagliato non cancellano dati", async t => {
    const { request, a, b, db } = await setup(t);

    const missingRoutes = [
        `/${b.id}/citations/10`,
        `/${a.id}/citations/999`,
        "/999/citations/10"
    ];

    for (const route of missingRoutes) {
        const result = await request("DELETE", route);
        assert.equal(result.status, 404);
    }

    const invalidRoutes = [
        "/abc/citations/10",
        `/${a.id}/citations/abc`,
        `/${a.id}/citations/0`
    ];

    for (const route of invalidRoutes) {
        const result = await request("DELETE", route);
        assert.equal(result.status, 400);
    }

    const count = db.prepare(`
        SELECT COUNT(*) AS n FROM citations
    `).get();

    assert.equal(count.n, 2);
});

test("DELETE articolo: cascata su autori e citazioni, altri articoli conservati", async t => {
    const { request, db, a, b } = await setup(t);

    const invalid = await request("DELETE", "/abc");
    assert.equal(invalid.status, 400);

    const result = await request("DELETE", `/${a.id}`);

    assert.equal(result.status, 204);
    assert.equal(result.body, "");

    assert.equal(
        (await request("GET", `/${a.id}`)).status,
        404
    );

    assert.equal(
        (await request("GET", `/${a.id}/citations`)).status,
        404
    );

    assert.equal(
        (await request("DELETE", `/${a.id}`)).status,
        404
    );

    const authors = db.prepare(`
        SELECT COUNT(*) AS n
        FROM article_authors
        WHERE article_id = ?
    `).get(a.id);

    const citations = db.prepare(`
        SELECT COUNT(*) AS n
        FROM citations
        WHERE article_id = ?
    `).get(a.id);

    assert.equal(authors.n, 0);
    assert.equal(citations.n, 0);

    const remainingArticle = await request(
        "GET",
        `/${b.id}`
    );

    assert.deepEqual(remainingArticle.body, b);

    const remainingCitations = await request(
        "GET",
        `/${b.id}/citations`
    );

    assert.deepEqual(remainingCitations.body, [
        {
            id: 20,
            articleId: b.id,
            text: "Citazione B"
        }
    ]);
});