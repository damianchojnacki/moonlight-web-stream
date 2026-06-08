import React from "react"
import ReactDOM from "react-dom/client"
import { HeroUIProvider } from "@heroui/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ViewProvider } from "./app/view.js"
import { SettingsProvider } from "./app/hooks/useSettings.js"
import { I18nProvider } from "./app/hooks/useT.js"
import { AuthProvider } from "./app/hooks/useAuth.js"
import { AppShell } from "./app/AppShell.js"
import "./index.css"

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            staleTime: 30_000,
        },
    },
})

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <SettingsProvider>
                <I18nProvider>
                    <AuthProvider>
                        <ViewProvider>
                            <HeroUIProvider>
                                <AppShell />
                            </HeroUIProvider>
                        </ViewProvider>
                    </AuthProvider>
                </I18nProvider>
            </SettingsProvider>
        </QueryClientProvider>
    </React.StrictMode>
)
