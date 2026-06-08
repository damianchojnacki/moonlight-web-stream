import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import {
    Api, FetchError, apiAuthenticate, apiLogin, apiLogout, apiGetUser, apiGetRole, createApi,
} from "../api.js"
import { useSettings } from "./useSettings.js"

type AuthState =
    | { status: "loading" }
    | { status: "unauthenticated" }
    | { status: "authenticated"; api: Api }

type AuthContextType = {
    authState: AuthState
    login: (name: string, password: string) => Promise<boolean>
    logout: () => Promise<void>
    refreshApi: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { applyRoleDefaults } = useSettings()
    const [authState, setAuthState] = useState<AuthState>({ status: "loading" })
    const apiRef = useRef<Api>(createApi())

    const refreshApi = useCallback(async () => {
        const api = apiRef.current
        try {
            const ok = await apiAuthenticate(api)
            if (ok) {
                const [user, roleResponse] = await Promise.all([
                    apiGetUser(api),
                    apiGetRole(api, { id: null }),
                ])
                api.user = user
                api.role = roleResponse.role
                applyRoleDefaults(roleResponse.role?.default_settings)
                setAuthState({ status: "authenticated", api: { ...api } })
            } else {
                setAuthState({ status: "unauthenticated" })
            }
        } catch (e) {
            if (e instanceof FetchError && e.getResponse()?.status === 401) {
                setAuthState({ status: "unauthenticated" })
            } else {
                setAuthState({ status: "unauthenticated" })
            }
        }
    }, [applyRoleDefaults])

    useEffect(() => {
        refreshApi()
    }, [refreshApi])

    // Reload on 401 anywhere
    useEffect(() => {
        const onError = (e: ErrorEvent) => {
            if (e.error instanceof FetchError && e.error.getResponse()?.status === 401) {
                setAuthState({ status: "unauthenticated" })
            }
        }
        const onRejection = (e: PromiseRejectionEvent) => {
            if (e.reason instanceof FetchError && e.reason.getResponse()?.status === 401) {
                setAuthState({ status: "unauthenticated" })
            }
        }
        window.addEventListener("error", onError)
        window.addEventListener("unhandledrejection", onRejection)
        return () => {
            window.removeEventListener("error", onError)
            window.removeEventListener("unhandledrejection", onRejection)
        }
    }, [])

    const login = useCallback(async (name: string, password: string): Promise<boolean> => {
        const api = apiRef.current
        const ok = await apiLogin(api, { name, password })
        if (ok) {
            await refreshApi()
        }
        return ok
    }, [refreshApi])

    const logout = useCallback(async () => {
        try {
            await apiLogout(apiRef.current)
        } catch { /* ignore */ }
        apiRef.current = createApi()
        setAuthState({ status: "unauthenticated" })
    }, [])

    return (
        <AuthContext.Provider value={{ authState, login, logout, refreshApi }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth(): AuthContextType {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error("useAuth must be used within AuthProvider")
    return ctx
}
