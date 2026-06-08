import React, { createContext, useContext, useState } from "react"

export type ViewName = "main" | "admin" | "stream"

export type StreamParams = {
    hostId: number
    appId: number
}

export type ViewState = {
    view: ViewName
    streamParams: StreamParams | null
}

type ViewContextType = ViewState & {
    setView: (view: ViewName, params?: StreamParams) => void
    goBack: () => void
}

const ViewContext = createContext<ViewContextType | null>(null)

export function ViewProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<ViewState>({ view: "main", streamParams: null })

    function setView(view: ViewName, params?: StreamParams) {
        setState({ view, streamParams: params ?? null })
    }

    function goBack() {
        setState({ view: "main", streamParams: null })
    }

    return (
        <ViewContext.Provider value={{ ...state, setView, goBack }}>
            {children}
        </ViewContext.Provider>
    )
}

export function useView(): ViewContextType {
    const ctx = useContext(ViewContext)
    if (!ctx) throw new Error("useView must be used within ViewProvider")
    return ctx
}
