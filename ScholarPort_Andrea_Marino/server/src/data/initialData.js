// Dati dimostrativi attuali, separati dal codice HTTP. Non sono ancora persistenti.
const articles = [{
    id: 1,
    title: "Ricerca scientifica sur cucchiaio applicato ai razzi SpaceX",
    authors: ["Andrea Marino", "Francesco Totti", "Elon Musk"],
    abstract: "xyz",
    publicationDate: "2026-12-08",
    doi: "10.1111"
}];
const citations = [{ id: 1, articleId: 1, text: "Mo je faccio er cucchiaio..." }];
module.exports = { articles, citations };