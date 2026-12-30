import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({

    plugins: [react()],

    // Inoltra le richieste API al backend Express.
    server: {
        proxy: {
            "/api": "http://localhost:3000"
        }
    },

    // Configurazione dell'ambiente dei test frontend.
    test: {
        environment: "jsdom",
        setupFiles: "./src/test/setup.js"
    }

});