import { defineConfig, Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// Plugin: intercept runtime assets that are served by the backend, not bundled.
// This covers both the main build and Web Worker sub-builds.
function runtimeExternalPlugin(): Plugin {
    return {
        name: "runtime-external",
        enforce: "pre",
        resolveId(id, importer) {
            // /config.js — served dynamically by the Rust backend
            if (id === "./config.js" || id === "/config.js") {
                return { id: "/config.js", external: true }
            }

            // libopenh264/decoder.js — compiled WASM loader, served at runtime
            if (id.endsWith("libopenh264/decoder.js") || id.endsWith("libopenh264/decoder")) {
                return { id: "/libopenh264/decoder.js", external: true }
            }

            // libopus — served at runtime
            if (id.includes("libopus.js") && importer && !importer.includes("node_modules")) {
                return { id: "/libopus/libopus.js", external: true }
            }
        },
    }
}

export default defineConfig({
    root: "web",
    plugins: [runtimeExternalPlugin(), tailwindcss(), react()],
    publicDir: "public",
    build: {
        outDir: "../dist",
        emptyOutDir: true,
        rollupOptions: {
            external: ["/config.js", "/libopenh264/decoder.js", "/libopus/libopus.js"],
        },
    },
    server: {
        proxy: {
            "/api": "http://localhost:8080",
            "/config.js": "http://localhost:8080",
            "/resources": "http://localhost:8080",
            "/libopenh264": "http://localhost:8080",
            "/libopus": "http://localhost:8080",
        },
    },
    worker: {
        format: "es",
        plugins: () => [runtimeExternalPlugin()],
    },
})
