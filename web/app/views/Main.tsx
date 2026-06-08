import React, { useEffect, useState } from "react"
import { Button, Spinner, toast } from "@heroui/react"
import { useAuth } from "../hooks/useAuth.js"
import { useHosts } from "../hooks/useHosts.js"
import { useT } from "../hooks/useT.js"
import { useView } from "../view.js"
import { HostCard } from "../components/HostCard.js"
import { GameCard } from "../components/GameCard.js"
import { SettingsPanel } from "../components/SettingsPanel.js"
import { AddHostModal } from "../components/AddHostModal.js"
import { Api, App, apiGetApps, apiGetHost } from "../api.js"

type AppView = "hosts" | "games" | "settings"

export function MainView() {
    const { authState, logout } = useAuth()
    const { setView } = useView()
    const t = useT()

    const api: Api | null = authState.status === "authenticated" ? authState.api : null
    const { hosts, loading: hostsLoading, reload: reloadHosts } = useHosts(api)

    const [appView, setAppView] = useState<AppView>("hosts")
    const [selectedHostId, setSelectedHostId] = useState<number | null>(null)
    const [apps, setApps] = useState<App[]>([])
    const [activeAppId, setActiveAppId] = useState<number | null>(null)
    const [appsLoading, setAppsLoading] = useState(false)
    const [addHostOpen, setAddHostOpen] = useState(false)

    const selectedHost = hosts.find(h => h.host_id === selectedHostId)

    useEffect(() => {
        if (appView !== "games" || selectedHostId == null || !api) return
        let cancelled = false
        setAppsLoading(true)

        async function load() {
            try {
                const [appList, detail] = await Promise.all([
                    apiGetApps(api!, { host_id: selectedHostId! }),
                    apiGetHost(api!, { host_id: selectedHostId! }),
                ])
                if (cancelled) return
                setApps(appList)
                setActiveAppId(detail.current_game !== 0 ? detail.current_game : null)
            } catch (e) {
                if (!cancelled) setApps([])
            } finally {
                if (!cancelled) setAppsLoading(false)
            }
        }

        load()
        return () => { cancelled = true }
    }, [api, appView, selectedHostId])

    function openHost(hostId: number) {
        setSelectedHostId(hostId)
        setAppView("games")
    }

    function goBackToHosts() {
        setSelectedHostId(null)
        setAppView("hosts")
    }

    const role = authState.status === "authenticated" ? authState.api.role : null
    const isAdmin = role?.ty === "Admin"

    return (
        <div className="flex flex-col h-full">
            <nav className="border-b px-4 py-2 flex items-center gap-2">
                <span className="font-bold flex-1">Moonlight</span>
                {appView === "games" && selectedHost && (
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onPress={goBackToHosts}>
                            ← {t.index.back}
                        </Button>
                        <span className="font-semibold text-sm">{selectedHost.name}</span>
                    </div>
                )}
                <div className="flex items-center gap-1 ml-auto">
                    {isAdmin && (
                        <Button variant="ghost" size="sm" onPress={() => setView("admin")}>
                            Admin
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        onPress={() => setAppView(appView === "settings" ? (selectedHostId ? "games" : "hosts") : "settings")}
                    >
                        {appView === "settings" ? "✕" : "⚙"}
                    </Button>
                    <Button variant="ghost" size="sm" onPress={logout}>
                        Logout
                    </Button>
                </div>
            </nav>

            <main className="flex-1 overflow-auto p-4">
                {appView === "settings" && api && (
                    <SettingsPanel api={api} />
                )}

                {appView === "hosts" && (
                    <>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold">Hosts</h2>
                            <Button size="sm" variant="primary" onPress={() => setAddHostOpen(true)}>
                                + Add Host
                            </Button>
                        </div>
                        {hostsLoading && hosts.length === 0 ? (
                            <div className="flex justify-center p-8">
                                <Spinner />
                            </div>
                        ) : (
                            <div className="flex flex-wrap gap-3">
                                {hosts.map(host => (
                                    <HostCard
                                        key={host.host_id}
                                        api={api!}
                                        host={host}
                                        onOpen={openHost}
                                        onReload={reloadHosts}
                                    />
                                ))}
                                {hosts.length === 0 && !hostsLoading && (
                                    <p className="text-gray-400">No hosts found. Add one above.</p>
                                )}
                            </div>
                        )}
                    </>
                )}

                {appView === "games" && (
                    <>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold">{selectedHost?.name}</h2>
                            <Button size="sm" variant="outline" onPress={() => {
                                setAppsLoading(true)
                                setAppView("games")
                            }}>
                                {t.index.reload}
                            </Button>
                        </div>
                        {appsLoading ? (
                            <div className="flex justify-center p-8">
                                <Spinner />
                            </div>
                        ) : (
                            <div className="flex flex-wrap gap-3">
                                {apps.map(app => (
                                    <GameCard
                                        key={app.app_id}
                                        api={api!}
                                        hostId={selectedHostId!}
                                        app={app}
                                        activeAppId={activeAppId}
                                        onReload={() => {
                                            setAppsLoading(true)
                                            setAppView("hosts")
                                            setTimeout(() => setAppView("games"), 0)
                                        }}
                                    />
                                ))}
                                {apps.length === 0 && !appsLoading && (
                                    <p className="text-gray-400">No apps found on this host.</p>
                                )}
                            </div>
                        )}
                    </>
                )}
            </main>

            {api && (
                <AddHostModal
                    isOpen={addHostOpen}
                    onClose={() => setAddHostOpen(false)}
                    api={api}
                    onAdded={reloadHosts}
                />
            )}
        </div>
    )
}
