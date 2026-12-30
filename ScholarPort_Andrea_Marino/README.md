# ScholarPort - Portfolio accademico

## Descrizione

ScholarPort è un'applicazione web full-stack progettata
per la gestione di un portfolio accademico.

L'applicazione consente di organizzare pubblicazioni
scientifiche, gestire le relative citazioni e ricercare
articoli attraverso diversi criteri di ricerca.

## Autore

Andrea Marino

## Tecnologie utilizzate

### Frontend

- HTML5
- CSS3
- JavaScript
- React
- Vite

### Backend

- Node.js
- Express
- API REST
- SQLite

### Testing

- Node.js Test Runner
- Vitest
- React Testing Library
- ESLint

## Funzionalità

- Visualizzazione degli articoli.
- Inserimento, modifica ed eliminazione degli articoli.
- Ricerca per titolo, autore e anno di pubblicazione.
- Combinazione dei filtri di ricerca.
- Inserimento, visualizzazione, modifica ed eliminazione
  delle citazioni associate agli articoli.
- Validazione dei dati lato frontend e backend.
- Gestione degli errori HTTP.
- Persistenza dei dati tramite SQLite.
- Interfaccia responsive per desktop, tablet e smartphone.

## Architettura

Il progetto è suddiviso in due applicazioni indipendenti:

- `client`: Single Page Application sviluppata in React.
- `server`: applicazione Node.js ed Express che espone
  le API REST e gestisce il database.

Il backend è organizzato secondo una separazione
delle responsabilità:

- Routes: definizione degli endpoint HTTP.
- Validators: validazione dei dati ricevuti.
- Controllers: gestione delle richieste e delle risposte.
- Repositories: accesso ai dati.
- Database: connessione e inizializzazione di SQLite.
- Middleware: gestione centralizzata degli errori.

Il frontend utilizza componenti React riutilizzabili,
stati, props, callback e richieste asincrone.

## Database

Il database utilizzato è SQLite, tramite il modulo
nativo `node:sqlite` di Node.js.

Il file del database si trova in:

`server/storage/portfolio.sqlite`

Sono presenti tre tabelle:

| Tabella | Responsabilità |
|---|---|
| articles | Informazioni delle pubblicazioni |
| article_authors | Autori associati agli articoli |
| citations | Citazioni associate agli articoli |

Gli autori e le citazioni sono collegati agli articoli
mediante chiavi esterne.

ATTENZIONE - L'eliminazione di un articolo comporta anche
l'eliminazione dei relativi autori e delle citazioni
mediante ON DELETE CASCADE.

## Requisiti di installazione

- Node.js >= 24.13.0
- npm

## Installazione del backend

Dalla cartella principale del progetto:

```bash
cd server
npm ci
node scripts/init-db.js
npm start
```

Il backend è disponibile all'indirizzo:

http://localhost:3000

## Installazione del frontend

Aprire un secondo terminale dalla cartella principale:

```bash
cd client
npm ci
npm run dev
```

Il frontend è normalmente disponibile all'indirizzo:

http://localhost:5173

Il proxy di Vite inoltra automaticamente le richieste
/api al backend Express sulla porta 3000.

## API REST

### Articoli

| Metodo | Endpoint | Operazione |
|---|---|---|
| GET | /api/articles | Elenco articoli e ricerca |
| GET | /api/articles/:articleId | Dettaglio articolo |
| POST | /api/articles | Creazione |
| PUT | /api/articles/:articleId | Modifica |
| DELETE | /api/articles/:articleId | Eliminazione |

### Citazioni

| Metodo | Endpoint | Operazione |
|---|---|---|
| GET | /api/articles/:articleId/citations | Elenco citazioni |
| POST | /api/articles/:articleId/citations | Creazione |
| PUT | /api/articles/:articleId/citations/:citationId | Modifica |
| DELETE | /api/articles/:articleId/citations/:citationId | Eliminazione |

### Codici HTTP

| Codice | Significato |
|---|---|
| 200 | Operazione completata |
| 201 | Risorsa creata |
| 204 | Eliminazione completata |
| 400 | Richiesta non valida |
| 404 | Risorsa non trovata |
| 500 | Errore interno del server |

## Test automatici

### Backend

```bash
cd server
npm test
```

### Frontend

```bash
cd client
npm test
```

## Controllo e compilazione

Dalla cartella client:

```bash
npm run lint
npm run build
```

La compilazione genera la cartella dist.