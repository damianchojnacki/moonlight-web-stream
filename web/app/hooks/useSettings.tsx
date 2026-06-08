import React, { createContext, useCallback, useContext, useState } from "react"
import type { Settings } from "../../component/settings_menu.js"
import DEFAULT_SETTINGS from "../../default_settings.js"
import { StreamPermissions } from "../../api_bindings.js"

export type { Settings }

function deepClone<T>(value: T): T {
    return typeof structuredClone === "function"
        ? structuredClone(value)
        : JSON.parse(JSON.stringify(value))
}

function deepMerge(target: any, source: any): any {
    for (const key in source) {
        const sv = source[key]
        const tv = target[key]
        if (sv && typeof sv === "object" && !Array.isArray(sv)) {
            target[key] = deepMerge(tv && typeof tv === "object" ? tv : {}, sv)
        } else if (sv !== undefined) {
            target[key] = sv
        }
    }
    return target
}

export function globalDefaultSettings(): Settings {
    return deepClone(DEFAULT_SETTINGS)
}

export function getLocalStreamSettings(roleDefaults: Settings): Settings {
    let settings = globalDefaultSettings()
    settings = deepMerge(settings, roleDefaults)
    try {
        const json = localStorage.getItem("mlSettings")
        if (json) settings = deepMerge(settings, JSON.parse(json))
    } catch {
        localStorage.removeItem("mlSettings")
    }
    if ((settings as any).pageStyle === "old") (settings as any).pageStyle = "moonlight"
    return settings
}

export function saveLocalStreamSettings(settings: Settings) {
    localStorage.setItem("mlSettings", JSON.stringify(settings))
}

export function applyPermissions(permissions: StreamPermissions, settings: Settings): Settings {
    const s = deepClone(settings)
    if (permissions.maximum_bitrate_kbps != null && permissions.maximum_bitrate_kbps < s.bitrate) {
        s.bitrate = permissions.maximum_bitrate_kbps
    }
    if (!permissions.allow_codec_av1 && s.videoCodec === "av1") s.videoCodec = "h265"
    if (!permissions.allow_codec_h265 && s.videoCodec === "h265") s.videoCodec = "h264"
    if (!permissions.allow_codec_h264 && s.videoCodec === "h264") s.videoCodec = "auto"
    if (!permissions.allow_hdr && s.hdr) s.hdr = false
    if (!permissions.allow_transport_webrtc && s.dataTransport === "webrtc") s.dataTransport = "auto"
    if (!permissions.allow_transport_websockets && s.dataTransport === "websocket") s.dataTransport = "auto"
    return s
}

type SettingsContextType = {
    settings: Settings
    updateSettings: (partial: Partial<Settings>) => void
    applyRoleDefaults: (roleDefaults: any) => void
}

const SettingsContext = createContext<SettingsContextType | null>(null)

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [settings, setSettings] = useState<Settings>(() => getLocalStreamSettings(globalDefaultSettings()))

    const updateSettings = useCallback((partial: Partial<Settings>) => {
        setSettings(prev => {
            const next = deepMerge(deepClone(prev), partial) as Settings
            saveLocalStreamSettings(next)
            return next
        })
    }, [])

    const applyRoleDefaults = useCallback((roleDefaults: any) => {
        setSettings(getLocalStreamSettings(deepMerge(globalDefaultSettings(), roleDefaults ?? {})))
    }, [])

    return (
        <SettingsContext.Provider value={{ settings, updateSettings, applyRoleDefaults }}>
            {children}
        </SettingsContext.Provider>
    )
}

export function useSettings(): SettingsContextType {
    const ctx = useContext(SettingsContext)
    if (!ctx) throw new Error("useSettings must be used within SettingsProvider")
    return ctx
}
