-- Articoli del portfolio.
CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    abstract TEXT NOT NULL CHECK (length(trim(abstract)) > 0),
    publication_date TEXT NOT NULL CHECK (
        publication_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
        AND COALESCE(
            date(publication_date, '+0 days') = publication_date,
            0
        )
    ),
    doi TEXT NOT NULL CHECK (length(trim(doi)) > 0)
) STRICT;

-- Autori associati agli articoli.
-- position conserva l'ordine degli autori, partendo da zero.
CREATE TABLE IF NOT EXISTS article_authors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL
        REFERENCES articles(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    position INTEGER NOT NULL CHECK (position >= 0),
    UNIQUE (article_id, position)
) STRICT;

-- Citazioni testuali associate agli articoli.
CREATE TABLE IF NOT EXISTS citations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL
        REFERENCES articles(id) ON DELETE CASCADE,
    text TEXT NOT NULL CHECK (length(trim(text)) > 0)
) STRICT;

-- Indici per le ricerche e i collegamenti.
CREATE INDEX IF NOT EXISTS idx_articles_title
    ON articles(title COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_articles_publication_date
    ON articles(publication_date);

CREATE INDEX IF NOT EXISTS idx_article_authors_name
    ON article_authors(name COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_citations_article_id
    ON citations(article_id);