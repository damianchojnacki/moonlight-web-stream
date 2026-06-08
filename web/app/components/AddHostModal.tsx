import React, { useState } from "react"
import {
    Button, Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader
} from "@heroui/react"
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
        <Modal isOpen={isOpen} onClose={onClose}>
            <ModalContent>
                <form onSubmit={handleSubmit}>
                    <ModalHeader>Add Host</ModalHeader>
                    <ModalBody className="gap-3">
                        <Input
                            label="Address"
                            placeholder="192.168.1.x or hostname"
                            value={address}
                            onValueChange={setAddress}
                            autoFocus
                        />
                        <Input
                            label="Port (optional)"
                            placeholder="47989"
                            value={port}
                            onValueChange={setPort}
                            type="number"
                        />
                        {error && <p className="text-danger text-sm">{error}</p>}
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="flat" onPress={onClose}>Cancel</Button>
                        <Button type="submit" color="primary" isLoading={loading}>Add</Button>
                    </ModalFooter>
                </form>
            </ModalContent>
        </Modal>
    )
}
