import React from "react"
import {
    Button, Checkbox, Input, Select, SelectItem, Slider, Switch
} from "@heroui/react"
import { useSettings, Settings } from "../hooks/useSettings.js"
import { useT } from "../hooks/useT.js"
import { getLanguageOptions } from "../../i18n.js"
import { Api, apiGetRole, apiPatchRole, FetchError } from "../api.js"
import { useAuth } from "../hooks/useAuth.js"

type Props = {
    api: Api
}

export function SettingsPanel({ api }: Props) {
    const t = useT()
    const s = t.settings
    const { settings, updateSettings } = useSettings()
    const { authState } = useAuth()
    const role = authState.status === "authenticated" ? authState.api.role : null
    const isAdmin = role?.ty === "Admin"

    function num(val: string) {
        const n = parseInt(val, 10)
        return isNaN(n) ? 0 : n
    }

    async function saveRoleDefaults() {
        if (!isAdmin || !role) return
        try {
            await apiPatchRole(api, {
                id: role.id,
                name: null,
                ty: role.ty,
                default_settings: settings,
                permissions: null,
            })
            alert(s.saveRoleDefaultsSuccess)
        } catch {
            alert(s.saveRoleDefaultsFailed)
        }
    }

    const langOptions = getLanguageOptions()

    return (
        <div className="flex flex-col gap-5 p-4 max-w-2xl">
            {/* Video */}
            <section>
                <h3 className="font-semibold mb-2">{s.video}</h3>
                <div className="flex flex-col gap-3">
                    <Input
                        label={s.bitrate}
                        type="number"
                        value={String(settings.bitrate)}
                        onValueChange={v => updateSettings({ bitrate: num(v) })}
                    />
                    <Input
                        label={s.fps}
                        type="number"
                        value={String(settings.fps)}
                        onValueChange={v => updateSettings({ fps: num(v) })}
                    />
                    <Select
                        label={s.videoSize}
                        selectedKeys={[settings.videoSize]}
                        onSelectionChange={k => updateSettings({ videoSize: Array.from(k)[0] as Settings["videoSize"] })}
                    >
                        {(["720p", "1080p", "1440p", "4k", "native", "custom"] as const).map(v => (
                            <SelectItem key={v}>{v}</SelectItem>
                        ))}
                    </Select>
                    {settings.videoSize === "custom" && (
                        <div className="flex gap-2">
                            <Input
                                label={s.videoWidth}
                                type="number"
                                value={String(settings.videoSizeCustom.width)}
                                onValueChange={v => updateSettings({ videoSizeCustom: { ...settings.videoSizeCustom, width: num(v) } })}
                            />
                            <Input
                                label={s.videoHeight}
                                type="number"
                                value={String(settings.videoSizeCustom.height)}
                                onValueChange={v => updateSettings({ videoSizeCustom: { ...settings.videoSizeCustom, height: num(v) } })}
                            />
                        </div>
                    )}
                    <Select
                        label={s.videoCodec}
                        selectedKeys={[settings.videoCodec]}
                        onSelectionChange={k => updateSettings({ videoCodec: Array.from(k)[0] as Settings["videoCodec"] })}
                    >
                        <SelectItem key="h264">H264</SelectItem>
                        <SelectItem key="h265">H265</SelectItem>
                        <SelectItem key="av1">{s.av1Experimental}</SelectItem>
                        <SelectItem key="auto">{s.autoExperimental}</SelectItem>
                    </Select>
                    <Checkbox
                        isSelected={settings.forceVideoElementRenderer}
                        onValueChange={v => updateSettings({ forceVideoElementRenderer: v })}
                    >
                        {s.forceVideoElementRenderer}
                    </Checkbox>
                    <Checkbox
                        isSelected={settings.canvasRenderer}
                        onValueChange={v => updateSettings({ canvasRenderer: v })}
                    >
                        {s.useCanvasRenderer}
                    </Checkbox>
                    {settings.canvasRenderer && (
                        <Checkbox
                            isSelected={settings.canvasVsync}
                            onValueChange={v => updateSettings({ canvasVsync: v })}
                        >
                            {s.canvasVsync}
                        </Checkbox>
                    )}
                    <Checkbox
                        isSelected={settings.hdr}
                        onValueChange={v => updateSettings({ hdr: v })}
                    >
                        {s.enableHdr}
                    </Checkbox>
                </div>
            </section>

            {/* Audio */}
            <section>
                <h3 className="font-semibold mb-2">{s.audio}</h3>
                <div className="flex flex-col gap-3">
                    <Checkbox
                        isSelected={settings.playAudioLocal}
                        onValueChange={v => updateSettings({ playAudioLocal: v })}
                    >
                        {s.playAudioLocal}
                    </Checkbox>
                    <Input
                        label={s.audioSampleQueueSize}
                        type="number"
                        value={String(settings.audioSampleQueueSize)}
                        onValueChange={v => updateSettings({ audioSampleQueueSize: num(v) })}
                    />
                </div>
            </section>

            {/* Mouse */}
            <section>
                <h3 className="font-semibold mb-2">{s.mouse}</h3>
                <div className="flex flex-col gap-3">
                    <Select
                        label={s.scrollMode}
                        selectedKeys={[settings.mouseScrollMode]}
                        onSelectionChange={k => updateSettings({ mouseScrollMode: Array.from(k)[0] as any })}
                    >
                        <SelectItem key="highres">{s.highRes}</SelectItem>
                        <SelectItem key="normal">{s.normal}</SelectItem>
                    </Select>
                    <Select
                        label={s.startupMouseMode}
                        selectedKeys={[settings.mouseMode]}
                        onSelectionChange={k => updateSettings({ mouseMode: Array.from(k)[0] as any })}
                    >
                        <SelectItem key="follow">{t.stream.follow}</SelectItem>
                        <SelectItem key="relative">{t.stream.relative}</SelectItem>
                        <SelectItem key="pointAndDrag">{t.stream.pointAndDrag}</SelectItem>
                    </Select>
                    <Select
                        label={s.startupTouchMode}
                        selectedKeys={[settings.touchMode]}
                        onSelectionChange={k => updateSettings({ touchMode: Array.from(k)[0] as any })}
                    >
                        <SelectItem key="touch">{t.stream.touch}</SelectItem>
                        <SelectItem key="mouseRelative">{t.stream.relative}</SelectItem>
                        <SelectItem key="localCursor">{t.stream.localCursor}</SelectItem>
                        <SelectItem key="pointAndDrag">{t.stream.pointAndDrag}</SelectItem>
                    </Select>
                    <Input
                        label={s.localCursorSensitivity}
                        type="number"
                        value={String(settings.localCursorSensitivity)}
                        onValueChange={v => updateSettings({ localCursorSensitivity: parseFloat(v) || 1 })}
                    />
                </div>
            </section>

            {/* Controller */}
            <section>
                <h3 className="font-semibold mb-2">{s.controller}</h3>
                <div className="flex flex-col gap-2">
                    <Checkbox
                        isSelected={settings.controllerConfig.invertAB}
                        onValueChange={v => updateSettings({ controllerConfig: { ...settings.controllerConfig, invertAB: v } })}
                    >
                        {s.invertAB}
                    </Checkbox>
                    <Checkbox
                        isSelected={settings.controllerConfig.invertXY}
                        onValueChange={v => updateSettings({ controllerConfig: { ...settings.controllerConfig, invertXY: v } })}
                    >
                        {s.invertXY}
                    </Checkbox>
                </div>
            </section>

            {/* Other */}
            <section>
                <h3 className="font-semibold mb-2">{s.other}</h3>
                <div className="flex flex-col gap-3">
                    <Select
                        label={s.language}
                        selectedKeys={[settings.language]}
                        onSelectionChange={k => updateSettings({ language: Array.from(k)[0] as any })}
                    >
                        {langOptions.map(l => (
                            <SelectItem key={l.value}>{l.name}</SelectItem>
                        ))}
                    </Select>
                    <Select
                        label={s.dataTransport}
                        selectedKeys={[settings.dataTransport]}
                        onSelectionChange={k => updateSettings({ dataTransport: Array.from(k)[0] as any })}
                    >
                        <SelectItem key="auto">{s.auto}</SelectItem>
                        <SelectItem key="webrtc">WebRTC</SelectItem>
                        <SelectItem key="websocket">{s.webSocket}</SelectItem>
                    </Select>
                    <Checkbox
                        isSelected={settings.enterFullscreenOnStreamStart}
                        onValueChange={v => updateSettings({ enterFullscreenOnStreamStart: v })}
                    >
                        {s.enterFullscreenOnStreamStart}
                    </Checkbox>
                    <Checkbox
                        isSelected={settings.toggleFullscreenWithKeybind}
                        onValueChange={v => updateSettings({ toggleFullscreenWithKeybind: v })}
                    >
                        {s.toggleFullscreenWithKeybind}
                    </Checkbox>
                </div>
            </section>

            {isAdmin && (
                <Button color="primary" onPress={saveRoleDefaults}>
                    {s.saveRoleDefaults}
                </Button>
            )}
        </div>
    )
}
