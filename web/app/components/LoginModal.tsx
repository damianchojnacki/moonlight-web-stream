import React, { useState } from "react"
import { Button, Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/react"
import { useAuth } from "../hooks/useAuth.js"

export function LoginModal({ isOpen }: { isOpen: boolean }) {
    const { login } = useAuth()
    const [name, setName] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError("")
        const ok = await login(name, password)
        setLoading(false)
        if (!ok) setError("Invalid credentials")
    }

    return (
        <Modal isOpen={isOpen} isDismissable={false} hideCloseButton>
            <ModalContent>
                <form onSubmit={handleSubmit}>
                    <ModalHeader>Login</ModalHeader>
                    <ModalBody className="gap-3">
                        <Input
                            label="Username"
                            value={name}
                            onValueChange={setName}
                            autoComplete="username"
                            autoFocus
                        />
                        <Input
                            label="Password"
                            type="password"
                            value={password}
                            onValueChange={setPassword}
                            autoComplete="current-password"
                        />
                        {error && <p className="text-danger text-sm">{error}</p>}
                    </ModalBody>
                    <ModalFooter>
                        <Button type="submit" color="primary" isLoading={loading} fullWidth>
                            Login
                        </Button>
                    </ModalFooter>
                </form>
            </ModalContent>
        </Modal>
    )
}
