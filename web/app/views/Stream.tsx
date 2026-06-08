import React, { useEffect, useRef, useState } from "react"
import { Button, Spinner } from "@heroui/react"
import { useView } from "../view.js"
import { useAuth } from "../hooks/useAuth.js"
import { useSettings, getLocalStreamSettings, applyPermissions } from "../hooks/useSettings.js"
import { Api as AppApi } from "../api.js"
// Import the stream engine — keeps the original api.ts import path unchanged
import type { Stream as StreamEngine } from "../../stream/index.js"
import type { StreamPermissions } from "../../api_bindings.js"

// Lazy import to avoid loading the stream engine into the main bundle eagerly
async function loadStreamEngine() {
    const { Stream } = await import("../../stream/index.js")
    return Stream
}

type ConnectionState = "connecting" | "connected" | "error"

export function StreamView() {
    const { streamParams, goBack } = useView()
    const { authState } = useAuth()
    const { settings } = useSettings()
    const containerRef = useRef<HTMLDivElement>(null)
    const streamRef = useRef<StreamEngine | null>(null)
    const [connState, setConnState] = useState<ConnectionState>("connecting")
    const [statusText, setStatusText] = useState("Connecting…")
    const [showExit, setShowExit] = useState(false)

    const api: AppApi | null = authState.status === "authenticated" ? authState.api : null
    const role = api?.role ?? null

    useEffect(() => {
        if (!api || !role || !streamParams || !containerRef.current) return
        const { hostId, appId } = streamParams
        const container = containerRef.current
        let stopped = false

        const permissions: StreamPermissions = role.permissions
        const effectiveSettings = applyPermissions(
            permissions,
            getLocalStreamSettings(role.default_settings ?? {})
        )
        const screenSize: [number, number] = [window.screen.width, window.screen.height]

        // Cast api to match the old Api type (structurally identical at runtime)
        const legacyApi = api as any

        async function startStream() {
            const StreamClass = await loadStreamEngine()
            if (stopped) return

            const stream = new StreamClass(
                legacyApi,
                hostId,
                appId,
                effectiveSettings,
                screenSize,
                permissions
            )

            streamRef.current = stream
            stream.mount(container)

            stream.addInfoListener(event => {
                const detail = event.detail
                if (detail.type === "connectionComplete") {
                    setConnState("connected")
                    setStatusText("Connected")
                } else if (detail.type === "addDebugLine") {
                    setStatusText(detail.line)
                } else if (detail.type === "serverMessage") {
                    setStatusText(detail.message)
                }
            })
        }

        startStream().catch(e => {
            if (!stopped) {
                setConnState("error")
                setStatusText(String(e))
            }
        })

        // Show exit button after a short delay
        const exitTimer = setTimeout(() => setShowExit(true), 3000)

        return () => {
            stopped = true
            clearTimeout(exitTimer)
            if (streamRef.current) {
                streamRef.current.stop().then(() => {
                    if (streamRef.current && containerRef.current) {
                        try { streamRef.current.unmount(containerRef.current) } catch { /* ignore */ }
                    }
                    streamRef.current = null
                })
            }
        }
    }, [api, role, streamParams])

    async function handleExit() {
        if (streamRef.current) {
            await streamRef.current.stop()
            try { if (containerRef.current) streamRef.current.unmount(containerRef.current) } catch { /* ignore */ }
            streamRef.current = null
        }
        goBack()
    }

    return (
        <div className="stream-container">
            {/* Stream engine renders here */}
            <div ref={containerRef} className="absolute inset-0" />

            {/* Overlay controls */}
            {connState === "connecting" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 z-10">
                    <Spinner color="white" />
                    <p className="text-white text-sm">{statusText}</p>
                </div>
            )}

            {connState === "error" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 z-10">
                    <p className="text-red-400 text-sm">{statusText}</p>
                    <Button color="danger" onPress={handleExit}>Exit</Button>
                </div>
            )}

            {showExit && connState !== "error" && (
                <div className="absolute top-2 right-2 z-20">
                    <Button size="sm" color="default" variant="solid" className="opacity-70 hover:opacity-100" onPress={handleExit}>
                        Exit
                    </Button>
                </div>
            )}
        </div>
    )
}
