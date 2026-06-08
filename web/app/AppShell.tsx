import React from "react"
import { useView } from "./view.js"
import { useAuth } from "./hooks/useAuth.js"
import { LoginModal } from "./components/LoginModal.js"
import { MainView } from "./views/Main.js"
import { AdminView } from "./views/Admin.js"
import { StreamView } from "./views/Stream.js"

export function AppShell() {
    const { view } = useView()
    const { authState } = useAuth()

    const isAuthenticated = authState.status === "authenticated"
    const isLoading = authState.status === "loading"

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
        )
    }

    return (
        <div className="h-full">
            {/* Always render Main so the tree doesn't unmount/remount during login */}
            {isAuthenticated && view === "main" && <MainView />}
            {isAuthenticated && view === "admin" && <AdminView />}
            {isAuthenticated && view === "stream" && <StreamView />}

            {/* Login modal sits on top when unauthenticated */}
            <LoginModal isOpen={!isAuthenticated} />
        </div>
    )
}
