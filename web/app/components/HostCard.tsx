import React, { useEffect, useState } from "react"
import {
    Button, Card, CardBody, CardFooter, Dropdown, DropdownItem, DropdownMenu,
    DropdownTrigger, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, Spinner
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
                isPressable={isOnline || isPaired}
                onPress={handleClick}
                className="w-36 relative"
            >
                <CardBody className="p-0 overflow-hidden items-center justify-center bg-default-100 h-28">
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
                            <Spinner size="sm" color="white" />
                        </div>
                    )}
                </CardBody>
                <CardFooter className="py-1 px-2 justify-between items-center">
                    <span className="text-xs truncate flex-1">{host.name}</span>
                    <Dropdown>
                        <DropdownTrigger>
                            <Button isIconOnly size="sm" variant="light" className="min-w-0 w-6 h-6"
                                onPress={e => e.stopPropagation?.()}>
                                ⋮
                            </Button>
                        </DropdownTrigger>
                        <DropdownMenu aria-label="Host actions">
                            <DropdownItem key="details" onPress={() => setDetailOpen(true)}>
                                {t.host.showDetails}
                            </DropdownItem>
                            {isOnline && isPaired ? (
                                <DropdownItem key="open" onPress={() => onOpen(host.host_id)}>
                                    {t.host.open}
                                </DropdownItem>
                            ) : null}
                            {isOnline && !isPaired ? (
                                <DropdownItem key="pair" onPress={startPairing}>
                                    {t.host.pair}
                                </DropdownItem>
                            ) : null}
                            {!isOnline && isPaired ? (
                                <DropdownItem key="wakeup" onPress={handleWakeUp}>
                                    {t.host.sendWakeUpPacket}
                                </DropdownItem>
                            ) : null}
                            <DropdownItem key="makePrivate" onPress={handleMakePrivate}>
                                {t.host.makePrivate}
                            </DropdownItem>
                            <DropdownItem key="makeGlobal" onPress={handleMakeGlobal}>
                                {t.host.makeGlobal}
                            </DropdownItem>
                            <DropdownItem key="remove" className="text-danger" color="danger" onPress={handleDelete}>
                                {t.host.removeHost}
                            </DropdownItem>
                        </DropdownMenu>
                    </Dropdown>
                </CardFooter>
            </Card>

            {/* Pairing pin modal */}
            <Modal isOpen={pairState === "pairModalOpen"} isDismissable={false} hideCloseButton>
                <ModalContent>
                    <ModalHeader>Pairing</ModalHeader>
                    <ModalBody>
                        <p>{t.host.pairPrompt(host.name, pin)}</p>
                    </ModalBody>
                    <ModalFooter>
                        <Spinner size="sm" />
                        <span className="text-sm">Waiting for confirmation…</span>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* Details modal */}
            {detail && (
                <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)}>
                    <ModalContent>
                        <ModalHeader>Host Details</ModalHeader>
                        <ModalBody>
                            <pre className="text-xs whitespace-pre-wrap">{t.host.details(detail)}</pre>
                        </ModalBody>
                        <ModalFooter>
                            <Button onPress={() => setDetailOpen(false)}>Close</Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
            )}

            {pairMessage && (
                <p className="text-danger text-xs mt-1">{pairMessage}</p>
            )}
        </>
    )
}
