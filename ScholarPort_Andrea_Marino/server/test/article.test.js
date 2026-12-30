const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const createApp = require('../src/app');
const createRepository = require('../src/repositories/memoryArticleRepository');
const { articles } = require('../src/data/initialData');

test('API articoli: lettura, validazione, inserimento e gestione errori', async t => {
    const app = createApp({
    articleRepository: createRepository(articles),
        citationRepository: {
            async findByArticleId() {
                return [];
            }
        }
    });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}`;
    
    // Data
    const valid = { title: ' Prova ', authors: [' Andrea '], abstract: ' Sintesi ', doi: ' 10.1234/esempio ', publicationDate: '2026-12-08' };
    
    // Chiamate API
    const post = data => fetch(base + '/api/articles', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    await t.test('health e lista iniziale', async () => {
        assert.deepEqual(await (await fetch(base + '/api/health')).json(), { status: 'ok', application: 'portfolio' });
        assert.deepEqual(await (await fetch(base + '/api/articles')).json(), articles);
    });
    await t.test('ID valido, assente e non valido', async () => {
        assert.equal((await fetch(base + '/api/articles/1')).status, 200);
        assert.equal((await fetch(base + '/api/articles/99')).status, 404);
        for (const id of ['abc', '0', '-1', '1.5']) {
            assert.equal((await fetch(base + '/api/articles/' + id)).status, 400);
        }
    });
    await t.test('titolo, autori, abstract e DOI non validi', async () => {
        for (const field of ['title', 'abstract', 'doi']) {
            for (const value of [undefined, '', '   ', 123, null]) {
                assert.equal((await post({ ...valid, [field]: value })).status, 400);
            }
        }
        for (const value of [undefined, [], 'Andrea', [' '], ['Andrea', 123], null]) {
            assert.equal((await post({ ...valid, authors: value })).status, 400);
        }
    });
    await t.test('date invalide e bisestile valido', async () => {
        for (const publicationDate of [undefined, '08/12/2026', '2026-02-30', '2026-13-01', '2026-02-29']) {
            assert.equal((await post({ ...valid, publicationDate })).status, 400);
        }
        assert.equal((await post({ ...valid, publicationDate: '2024-02-29' })).status, 201);
    });
    await t.test('creazione conserva tutti i campi e ignora ID client', async () => {
        const response = await post({ ...valid, id: 999, extra: 'ignora' });
        assert.equal(response.status, 201);
        const { data } = await response.json();
        assert.equal(data.id, 3);
        assert.deepEqual(data, { id: 3, title: 'Prova', authors: ['Andrea'], abstract: 'Sintesi', doi: '10.1234/esempio', publicationDate: '2026-12-08' });
        assert.deepEqual(await (await fetch(base + '/api/articles/3')).json(), data);
        assert.equal((await (await fetch(base + '/api/articles')).json()).length, 3);
    });
    await t.test('JSON malformato restituisce errore JSON', async () => {
        const response = await fetch(base + '/api/articles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"title":}' });
        assert.equal(response.status, 400);
        assert.deepEqual(await response.json(), { message: 'JSON non valido' });
        assert.equal((await fetch(base + '/api/inesistente')).status, 404);
    });
});