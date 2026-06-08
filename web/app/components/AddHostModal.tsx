import React, { useState } from "react"
import { Button, Input, Label, Modal, Spinner, TextField } from "@heroui/react"
import { Api, apiPostHost, FetchError } from "../api.js"

type Props = {
    isOpen: boolean
    onClose: () => void
    api: Api
    onAdded: () => void
}

export function AddHostModal({ isOpen, onClose, api, onAdded }: Props) {
    const [address, setAddress] = useState("")
    const [port, setPort] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!address.trim()) return
        setLoading(true)
        setError("")
        try {
            await apiPostHost(api, {
                address: address.trim(),
                http_port: port ? parseInt(port, 10) : null,
            })
            setAddress("")
            setPort("")
            onAdded()
            onClose()
        } catch (e) {
            if (e instanceof FetchError) {
                setError(`Host "${address}" is not reachable`)
            } else {
                setError(String(e))
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <Modal isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
            <Modal.Backdrop />
            <Modal.Container>
                <Modal.Dialog>
                    <form onSubmit={handleSubmit}>
                        <Modal.Header>
                            <Modal.Heading>Add Host</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body className="flex flex-col gap-3 py-4">
                            <TextField value={address} onChange={setAddress} autoComplete="off">
                                <Label>Address</Label>
                                <Input placeholder="192.168.1.x or hostname" autoFocus className="w-full" />
                            </TextField>
                            <TextField value={port} onChange={setPort} type="number">
                                <Label>Port (optional)</Label>
                                <Input placeholder="47989" className="w-full" />
                            </TextField>
                            {error && <p className="text-red-500 text-sm">{error}</p>}
                        </Modal.Body>
                        <Modal.Footer className="flex gap-2 justify-end">
                            <Button variant="ghost" onPress={onClose}>Cancel</Button>
                            <Button type="submit" variant="primary" isDisabled={loading}>
                                {loading ? <Spinner size="sm" /> : "Add"}
                            </Button>
                        </Modal.Footer>
                    </form>
                </Modal.Dialog>
            </Modal.Container>
        </Modal>
    )
}
