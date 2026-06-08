import React, { useEffect, useRef, useState } from "react"
import { Button, Card, Dropdown, Modal } from "@heroui/react"
import { Api, App, apiGetAppImage, apiHostCancel } from "../api.js"
import { useT } from "../hooks/useT.js"
import { useView } from "../view.js"
import { buildUrl } from "../../config_.js"

type Props = {
    api: Api
    hostId: number
    app: App
    activeAppId: number | null
    onReload: () => void
}

export function GameCard({ api, hostId, app, activeAppId, onReload }: Props) {
    const t = useT()
    const { setView } = useView()
    const [imgUrl, setImgUrl] = useState<string | null>(null)
    const [detailOpen, setDetailOpen] = useState(false)
    const blobRef = useRef<string | null>(null)

    useEffect(() => {
        let cancelled = false
        apiGetAppImage(api, { host_id: hostId, app_id: app.app_id, force_refresh: false })
            .then(blob => {
                if (cancelled) return
                const url = URL.createObjectURL(blob)
                blobRef.current = url
                setImgUrl(url)
            })
            .catch(() => { /* use fallback */ })
        return () => {
            cancelled = true
            if (blobRef.current) {
                URL.revokeObjectURL(blobRef.current)
                blobRef.current = null
            }
        }
    }, [api, hostId, app.app_id])

    const isActive = activeAppId === app.app_id
    const hasActiveOther = activeAppId != null && !isActive

    function startStream() {
        setView("stream", { hostId, appId: app.app_id })
    }

    async function stopSession() {
        const r = await apiHostCancel(api, { host_id: hostId })
        if (!r.success) alert(t.game.failedToCloseApp)
        onReload()
    }

    function handleClick() {
        if (hasActiveOther) return
        startStream()
    }

    return (
        <>
            <Card
                className={`w-36 overflow-hidden ${isActive ? "ring-2 ring-blue-500" : ""} ${hasActiveOther ? "opacity-50" : "cursor-pointer"}`}
                onClick={!hasActiveOther ? handleClick : undefined}
            >
                <Card.Content className="p-0 overflow-hidden h-28">
                    {imgUrl ? (
                        <img src={imgUrl} alt={app.title} className="w-full h-full object-cover" />
                    ) : (
                        <img
                            src={buildUrl("/resources/no_app_image.png")}
                            alt={app.title}
                            className="w-full h-full object-contain opacity-40"
                        />
                    )}
                </Card.Content>
                <Card.Footer className="py-1 px-2 flex justify-between items-center">
                    <span className="text-xs truncate flex-1">{app.title}</span>
                    <Dropdown>
                        <Dropdown.Trigger>
                            <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="min-w-0 w-6 h-6"
                                onClick={(e: React.MouseEvent) => e.stopPropagation()}
                            >
                                ⋮
                            </Button>
                        </Dropdown.Trigger>
                        <Dropdown.Popover>
                            <Dropdown.Menu aria-label="Game actions">
                                <Dropdown.Item id="details" onAction={() => setDetailOpen(true)}>
                                    {t.game.showDetails}
                                </Dropdown.Item>
                                {isActive ? (
                                    <Dropdown.Item id="resume" onAction={startStream}>
                                        {t.game.resumeSession}
                                    </Dropdown.Item>
                                ) : null}
                                <Dropdown.Item id="open" onAction={startStream}>
                                    {t.game.open}
                                </Dropdown.Item>
                                {activeAppId != null ? (
                                    <Dropdown.Item id="stop" variant="danger" onAction={stopSession}>
                                        {t.game.stopCurrentSession}
                                    </Dropdown.Item>
                                ) : null}
                            </Dropdown.Menu>
                        </Dropdown.Popover>
                    </Dropdown>
                </Card.Footer>
            </Card>

            <Modal isOpen={detailOpen} onOpenChange={(open) => !open && setDetailOpen(false)}>
                <Modal.Backdrop />
                <Modal.Container>
                    <Modal.Dialog>
                        <Modal.Header>
                            <Modal.Heading>App Details</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body className="py-4">
                            <pre className="text-xs whitespace-pre-wrap">{t.game.details(app)}</pre>
                        </Modal.Body>
                        <Modal.Footer className="flex justify-end">
                            <Button onPress={() => setDetailOpen(false)}>Close</Button>
                        </Modal.Footer>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal>
        </>
    )
}
