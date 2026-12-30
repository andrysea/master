// Funzione centralizzata per effettuare richieste HTTP al backend.
export async function api(path, options = {}) {
    const response = await fetch(path, {
        ...options,
        headers: options.body
            ? {
                "Content-Type": "application/json",
                ...options.headers
            }
            : options.headers
    });

    const text = await response.text();

    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            throw new Error(
                "Risposta del server non valida. Controlla che Express sia avviato."
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            data?.message || `Richiesta non riuscita (${response.status}).`
        );
    }

    return data;
}