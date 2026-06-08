import React, { useState } from "react"
import { Button, Input, Label, Modal, Spinner, TextField } from "@heroui/react"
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
        <Modal isOpen={isOpen}>
            <Modal.Backdrop isDismissable={false} />
            <Modal.Container>
                <Modal.Dialog>
                    <form onSubmit={handleSubmit}>
                        <Modal.Header>
                            <Modal.Heading>Login</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body className="flex flex-col gap-3 py-4">
                            <TextField value={name} onChange={setName} autoComplete="username">
                                <Label>Username</Label>
                                <Input autoFocus className="w-full" />
                            </TextField>
                            <TextField value={password} onChange={setPassword} type="password" autoComplete="current-password">
                                <Label>Password</Label>
                                <Input className="w-full" />
                            </TextField>
                            {error && <p className="text-red-500 text-sm">{error}</p>}
                        </Modal.Body>
                        <Modal.Footer className="flex justify-end">
                            <Button type="submit" variant="primary" isDisabled={loading} fullWidth>
                                {loading ? <Spinner size="sm" /> : "Login"}
                            </Button>
                        </Modal.Footer>
                    </form>
                </Modal.Dialog>
            </Modal.Container>
        </Modal>
    )
}
