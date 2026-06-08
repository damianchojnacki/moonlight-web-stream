import React from "react"
import { Button } from "@heroui/react"
import { useView } from "../view.js"

export function AdminView() {
    const { goBack } = useView()
    return (
        <div className="flex flex-col h-full p-4 gap-4">
            <div className="flex items-center gap-3">
                <Button variant="light" size="sm" onPress={goBack}>← Back</Button>
                <h1 className="text-xl font-bold">Admin</h1>
            </div>
            <p className="text-default-400">Admin panel — coming in Phase 1.</p>
        </div>
    )
}
