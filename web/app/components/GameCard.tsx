import React, { useEffect, useRef, useState } from "react"
import {
    Card, CardBody, CardFooter, Dropdown, DropdownItem, DropdownMenu, DropdownTrigger,
    Button, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader
} from "@heroui/react"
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
        if (hasActiveOther) {
            // show context menu — handled via dropdown only for now
            return
        }
        startStream()
    }

    return (
        <>
            <Card
                isPressable={!hasActiveOther}
                onPress={handleClick}
                className={`w-36 ${isActive ? "ring-2 ring-primary" : ""} ${hasActiveOther ? "opacity-50" : ""}`}
            >
                <CardBody className="p-0 overflow-hidden h-28 bg-default-100">
                    {imgUrl ? (
                        <img src={imgUrl} alt={app.title} className="w-full h-full object-cover" />
                    ) : (
                        <img
                            src={buildUrl("/resources/no_app_image.png")}
                            alt={app.title}
                            className="w-full h-full object-contain opacity-40"
                        />
                    )}
                </CardBody>
                <CardFooter className="py-1 px-2 justify-between items-center">
                    <span className="text-xs truncate flex-1">{app.title}</span>
                    <Dropdown>
                        <DropdownTrigger>
                            <Button isIconOnly size="sm" variant="light" className="min-w-0 w-6 h-6">
                                ⋮
                            </Button>
                        </DropdownTrigger>
                        <DropdownMenu aria-label="Game actions">
                            <DropdownItem key="details" onPress={() => setDetailOpen(true)}>
                                {t.game.showDetails}
                            </DropdownItem>
                            {isActive ? (
                                <DropdownItem key="resume" onPress={startStream}>
                                    {t.game.resumeSession}
                                </DropdownItem>
                            ) : null}
                            <DropdownItem key="open" onPress={startStream}>
                                {t.game.open}
                            </DropdownItem>
                            {activeAppId != null ? (
                                <DropdownItem key="stop" className="text-danger" color="danger" onPress={stopSession}>
                                    {t.game.stopCurrentSession}
                                </DropdownItem>
                            ) : null}
                        </DropdownMenu>
                    </Dropdown>
                </CardFooter>
            </Card>

            <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)}>
                <ModalContent>
                    <ModalHeader>App Details</ModalHeader>
                    <ModalBody>
                        <pre className="text-xs whitespace-pre-wrap">{t.game.details(app)}</pre>
                    </ModalBody>
                    <ModalFooter>
                        <Button onPress={() => setDetailOpen(false)}>Close</Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    )
}
