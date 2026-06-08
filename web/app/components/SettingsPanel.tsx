import React from "react"
import {
    Button, Checkbox, Input, Label, ListBox, Select, TextField
} from "@heroui/react"
import { useSettings, Settings } from "../hooks/useSettings.js"
import { useT } from "../hooks/useT.js"
import { getLanguageOptions } from "../../i18n.js"
import { Api, apiGetRole, apiPatchRole, FetchError } from "../api.js"
import { useAuth } from "../hooks/useAuth.js"

type Props = {
    api: Api
}

function SelectField<T extends string>({
    label, value, onChange, children,
}: {
    label: string
    value: T
    onChange: (v: T) => void
    children: React.ReactNode
}) {
    return (
        <Select selectedKey={value} onSelectionChange={(key) => onChange(key as T)}>
            <Label>{label}</Label>
            <Select.Trigger className="w-full">
                <Select.Value />
                <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
                <ListBox>{children}</ListBox>
            </Select.Popover>
        </Select>
    )
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
    return (
        <TextField
            value={String(value)}
            onChange={(v) => {
                const n = parseInt(v, 10)
                if (!isNaN(n)) onChange(n)
            }}
            type="number"
        >
            <Label>{label}</Label>
            <Input className="w-full" />
        </TextField>
    )
}

function BoolField({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
    return (
        <Checkbox isSelected={value} onChange={onChange}>
            <Checkbox.Control>
                <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Content>{label}</Checkbox.Content>
        </Checkbox>
    )
}

export function SettingsPanel({ api }: Props) {
    const t = useT()
    const s = t.settings
    const { settings, updateSettings } = useSettings()
    const { authState } = useAuth()
    const role = authState.status === "authenticated" ? authState.api.role : null
    const isAdmin = role?.ty === "Admin"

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
                    <NumberField label={s.bitrate} value={settings.bitrate} onChange={v => updateSettings({ bitrate: v })} />
                    <NumberField label={s.fps} value={settings.fps} onChange={v => updateSettings({ fps: v })} />
                    <SelectField
                        label={s.videoSize}
                        value={settings.videoSize}
                        onChange={v => updateSettings({ videoSize: v })}
                    >
                        {(["720p", "1080p", "1440p", "4k", "native", "custom"] as const).map(v => (
                            <ListBox.Item key={v} id={v} textValue={v}>{v}</ListBox.Item>
                        ))}
                    </SelectField>
                    {settings.videoSize === "custom" && (
                        <div className="flex gap-2">
                            <NumberField
                                label={s.videoWidth}
                                value={settings.videoSizeCustom.width}
                                onChange={v => updateSettings({ videoSizeCustom: { ...settings.videoSizeCustom, width: v } })}
                            />
                            <NumberField
                                label={s.videoHeight}
                                value={settings.videoSizeCustom.height}
                                onChange={v => updateSettings({ videoSizeCustom: { ...settings.videoSizeCustom, height: v } })}
                            />
                        </div>
                    )}
                    <SelectField
                        label={s.videoCodec}
                        value={settings.videoCodec}
                        onChange={v => updateSettings({ videoCodec: v as Settings["videoCodec"] })}
                    >
                        <ListBox.Item id="h264" textValue="H264">H264</ListBox.Item>
                        <ListBox.Item id="h265" textValue="H265">H265</ListBox.Item>
                        <ListBox.Item id="av1" textValue={s.av1Experimental}>{s.av1Experimental}</ListBox.Item>
                        <ListBox.Item id="auto" textValue={s.autoExperimental}>{s.autoExperimental}</ListBox.Item>
                    </SelectField>
                    <BoolField label={s.forceVideoElementRenderer} value={settings.forceVideoElementRenderer} onChange={v => updateSettings({ forceVideoElementRenderer: v })} />
                    <BoolField label={s.useCanvasRenderer} value={settings.canvasRenderer} onChange={v => updateSettings({ canvasRenderer: v })} />
                    {settings.canvasRenderer && (
                        <BoolField label={s.canvasVsync} value={settings.canvasVsync} onChange={v => updateSettings({ canvasVsync: v })} />
                    )}
                    <BoolField label={s.enableHdr} value={settings.hdr} onChange={v => updateSettings({ hdr: v })} />
                </div>
            </section>

            {/* Audio */}
            <section>
                <h3 className="font-semibold mb-2">{s.audio}</h3>
                <div className="flex flex-col gap-3">
                    <BoolField label={s.playAudioLocal} value={settings.playAudioLocal} onChange={v => updateSettings({ playAudioLocal: v })} />
                    <NumberField label={s.audioSampleQueueSize} value={settings.audioSampleQueueSize} onChange={v => updateSettings({ audioSampleQueueSize: v })} />
                </div>
            </section>

            {/* Mouse */}
            <section>
                <h3 className="font-semibold mb-2">{s.mouse}</h3>
                <div className="flex flex-col gap-3">
                    <SelectField label={s.scrollMode} value={settings.mouseScrollMode} onChange={v => updateSettings({ mouseScrollMode: v as any })}>
                        <ListBox.Item id="highres" textValue={s.highRes}>{s.highRes}</ListBox.Item>
                        <ListBox.Item id="normal" textValue={s.normal}>{s.normal}</ListBox.Item>
                    </SelectField>
                    <SelectField label={s.startupMouseMode} value={settings.mouseMode} onChange={v => updateSettings({ mouseMode: v as any })}>
                        <ListBox.Item id="follow" textValue={t.stream.follow}>{t.stream.follow}</ListBox.Item>
                        <ListBox.Item id="relative" textValue={t.stream.relative}>{t.stream.relative}</ListBox.Item>
                        <ListBox.Item id="pointAndDrag" textValue={t.stream.pointAndDrag}>{t.stream.pointAndDrag}</ListBox.Item>
                    </SelectField>
                    <SelectField label={s.startupTouchMode} value={settings.touchMode} onChange={v => updateSettings({ touchMode: v as any })}>
                        <ListBox.Item id="touch" textValue={t.stream.touch}>{t.stream.touch}</ListBox.Item>
                        <ListBox.Item id="mouseRelative" textValue={t.stream.relative}>{t.stream.relative}</ListBox.Item>
                        <ListBox.Item id="localCursor" textValue={t.stream.localCursor}>{t.stream.localCursor}</ListBox.Item>
                        <ListBox.Item id="pointAndDrag" textValue={t.stream.pointAndDrag}>{t.stream.pointAndDrag}</ListBox.Item>
                    </SelectField>
                    <TextField
                        value={String(settings.localCursorSensitivity)}
                        onChange={v => updateSettings({ localCursorSensitivity: parseFloat(v) || 1 })}
                        type="number"
                    >
                        <Label>{s.localCursorSensitivity}</Label>
                        <Input className="w-full" />
                    </TextField>
                </div>
            </section>

            {/* Controller */}
            <section>
                <h3 className="font-semibold mb-2">{s.controller}</h3>
                <div className="flex flex-col gap-2">
                    <BoolField label={s.invertAB} value={settings.controllerConfig.invertAB} onChange={v => updateSettings({ controllerConfig: { ...settings.controllerConfig, invertAB: v } })} />
                    <BoolField label={s.invertXY} value={settings.controllerConfig.invertXY} onChange={v => updateSettings({ controllerConfig: { ...settings.controllerConfig, invertXY: v } })} />
                </div>
            </section>

            {/* Other */}
            <section>
                <h3 className="font-semibold mb-2">{s.other}</h3>
                <div className="flex flex-col gap-3">
                    <SelectField label={s.language} value={settings.language} onChange={v => updateSettings({ language: v as any })}>
                        {langOptions.map(l => (
                            <ListBox.Item key={l.value} id={l.value} textValue={l.name}>{l.name}</ListBox.Item>
                        ))}
                    </SelectField>
                    <SelectField label={s.dataTransport} value={settings.dataTransport} onChange={v => updateSettings({ dataTransport: v as any })}>
                        <ListBox.Item id="auto" textValue={s.auto}>{s.auto}</ListBox.Item>
                        <ListBox.Item id="webrtc" textValue="WebRTC">WebRTC</ListBox.Item>
                        <ListBox.Item id="websocket" textValue={s.webSocket}>{s.webSocket}</ListBox.Item>
                    </SelectField>
                    <BoolField label={s.enterFullscreenOnStreamStart} value={settings.enterFullscreenOnStreamStart} onChange={v => updateSettings({ enterFullscreenOnStreamStart: v })} />
                    <BoolField label={s.toggleFullscreenWithKeybind} value={settings.toggleFullscreenWithKeybind} onChange={v => updateSettings({ toggleFullscreenWithKeybind: v })} />
                </div>
            </section>

            {isAdmin && (
                <Button variant="primary" onPress={saveRoleDefaults}>
                    {s.saveRoleDefaults}
                </Button>
            )}
        </div>
    )
}
