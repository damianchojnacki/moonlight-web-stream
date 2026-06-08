import React, { useEffect, useState } from "react"
import {
    Button, Card, Dropdown, Modal, Spinner
} from "@heroui/react"
import {
    Api, UndetailedHost, DetailedHost, FetchError,
    apiGetHost, apiPostPair, apiDeleteHost, apiPatchHost, apiWakeUp, apiGetUser, isDetailedHost
} from "../api.js"
import { useT } from "../hooks/useT.js"
import { buildUrl } from "../../config_.js"

type Props = {
    api: Api
    host: UndetailedHost
    onOpen: (hostId: number) => void
    onReload: () => void
}

type PairState = "idle" | "pairModalOpen" | "pairing"

export function HostCard({ api, host, onOpen, onReload }: Props) {
    const t = useT()
    const [detail, setDetail] = useState<DetailedHost | null>(null)
    const [pairState, setPairState] = useState<PairState>("idle")
    const [pin, setPin] = useState("")
    const [pairMessage, setPairMessage] = useState("")
    const [detailOpen, setDetailOpen] = useState(false)

    useEffect(() => {
        apiGetHost(api, { host_id: host.host_id })
            .then(d => setDetail(d))
            .catch(() => setDetail(null))
    }, [api, host.host_id])

    const isPaired = host.paired === "Paired"
    const isOnline = host.server_state != null
    const overlayUrl = !isOnline
        ? buildUrl("/resources/baseline-error_outline-24px.svg")
        : !isPaired
        ? buildUrl("/resources/baseline-lock-24px.svg")
        : ""

    async function startPairing() {
        setPairState("pairing")
        setPairMessage("")
        try {
            const stream = await apiPostPair(api, { host_id: host.host_id })
            const first = stream.response
            if (typeof first === "object" && "Pin" in first) {
                setPin(first.Pin)
                setPairState("pairModalOpen")
                const result = await stream.next()
                setPairState("idle")
                setPin("")
                if (result && typeof result === "object" && "Paired" in result) {
                    onReload()
                } else {
                    setPairMessage("Pairing failed")
                }
            } else {
                setPairState("idle")
                setPairMessage("Pairing failed: " + JSON.stringify(first))
            }
        } catch (e) {
            setPairState("idle")
            setPairMessage(e instanceof FetchError ? e.message : String(e))
        }
    }

    async function handleDelete() {
        try {
            await apiDeleteHost(api, { host_id: host.host_id })
            onReload()
        } catch (e) { /* ignore */ }
    }

    async function handleWakeUp() {
        if (!detail?.mac) return
        try {
            await apiWakeUp(api, { host_id: host.host_id, mac: detail.mac })
        } catch (e) { /* ignore */ }
    }

    async function handleMakePrivate() {
        const user = await apiGetUser(api).catch(() => null)
        if (!user) return
        await apiPatchHost(api, { host_id: host.host_id, change_owner: true, owner: user.id })
        onReload()
    }

    async function handleMakeGlobal() {
        await apiPatchHost(api, { host_id: host.host_id, change_owner: true, owner: null })
        onReload()
    }

    function handleClick() {
        if (!isOnline) return
        if (isPaired) {
            onOpen(host.host_id)
        } else {
            startPairing()
        }
    }

    return (
        <>
            <Card
                className="w-36 relative overflow-hidden"
                onClick={isOnline || isPaired ? handleClick : undefined}
                style={isOnline || isPaired ? { cursor: "pointer" } : undefined}
            >
                <Card.Content className="p-0 overflow-hidden flex items-center justify-center bg-default-100 h-28">
                    <img
                        src={buildUrl("/resources/desktop_windows-48px.svg")}
                        alt={host.name}
                        className="w-12 h-12 opacity-70"
                    />
                    {overlayUrl && (
                        <img
                            src={overlayUrl}
                            alt="status"
                            className="absolute bottom-1 right-1 w-5 h-5 opacity-80"
                        />
                    )}
                    {pairState === "pairing" && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                            <Spinner size="sm" />
                        </div>
                    )}
                </Card.Content>
                <Card.Footer className="py-1 px-2 flex justify-between items-center">
                    <span className="text-xs truncate flex-1">{host.name}</span>
                    <Dropdown>
                        <Dropdown.Trigger>
                            <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="min-w-0 w-6 h-6"
                                onPress={(e) => { (e as any).stopPropagation?.() }}
                                onClick={(e: React.MouseEvent) => e.stopPropagation()}
                            >
                                ⋮
                            </Button>
                        </Dropdown.Trigger>
                        <Dropdown.Popover>
                            <Dropdown.Menu aria-label="Host actions">
                                <Dropdown.Item id="details" onAction={() => setDetailOpen(true)}>
                                    {t.host.showDetails}
                                </Dropdown.Item>
                                {isOnline && isPaired ? (
                                    <Dropdown.Item id="open" onAction={() => onOpen(host.host_id)}>
                                        {t.host.open}
                                    </Dropdown.Item>
                                ) : null}
                                {isOnline && !isPaired ? (
                                    <Dropdown.Item id="pair" onAction={startPairing}>
                                        {t.host.pair}
                                    </Dropdown.Item>
                                ) : null}
                                {!isOnline && isPaired ? (
                                    <Dropdown.Item id="wakeup" onAction={handleWakeUp}>
                                        {t.host.sendWakeUpPacket}
                                    </Dropdown.Item>
                                ) : null}
                                <Dropdown.Item id="makePrivate" onAction={handleMakePrivate}>
                                    {t.host.makePrivate}
                                </Dropdown.Item>
                                <Dropdown.Item id="makeGlobal" onAction={handleMakeGlobal}>
                                    {t.host.makeGlobal}
                                </Dropdown.Item>
                                <Dropdown.Item id="remove" variant="danger" onAction={handleDelete}>
                                    {t.host.removeHost}
                                </Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown.Popover>
                    </Dropdown>
                </Card.Footer>
            </Card>

            {/* Pairing pin modal */}
            <Modal isOpen={pairState === "pairModalOpen"}>
                <Modal.Backdrop isDismissable={false} />
                <Modal.Container>
                    <Modal.Dialog>
                        <Modal.Header>
                            <Modal.Heading>Pairing</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body className="py-4">
                            <p>{t.host.pairPrompt(host.name, pin)}</p>
                        </Modal.Body>
                        <Modal.Footer className="flex items-center gap-2">
                            <Spinner size="sm" />
                            <span className="text-sm">Waiting for confirmation…</span>
                        </Modal.Footer>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal>

            {/* Details modal */}
            <Modal isOpen={detailOpen} onOpenChange={(open) => !open && setDetailOpen(false)}>
                <Modal.Backdrop />
                <Modal.Container>
                    <Modal.Dialog>
                        <Modal.Header>
                            <Modal.Heading>Host Details</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body className="py-4">
                            {detail && <pre className="text-xs whitespace-pre-wrap">{t.host.details(detail)}</pre>}
                        </Modal.Body>
                        <Modal.Footer className="flex justify-end">
                            <Button onPress={() => setDetailOpen(false)}>Close</Button>
                        </Modal.Footer>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal>

            {pairMessage && (
                <p className="text-red-500 text-xs mt-1">{pairMessage}</p>
            )}
        </>
    )
}
