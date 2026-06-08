import React, { useEffect, useState } from "react"
import {
    Button, Navbar, NavbarBrand, NavbarContent, NavbarItem,
    Spinner, Tab, Tabs, addToast
} from "@heroui/react"
import { useAuth } from "../hooks/useAuth.js"
import { useHosts } from "../hooks/useHosts.js"
import { useT } from "../hooks/useT.js"
import { useView } from "../view.js"
import { HostCard } from "../components/HostCard.js"
import { GameCard } from "../components/GameCard.js"
import { SettingsPanel } from "../components/SettingsPanel.js"
import { AddHostModal } from "../components/AddHostModal.js"
import { Api, App, apiGetApps, apiGetHost, FetchError } from "../api.js"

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
            <Navbar isBordered>
                <NavbarBrand>
                    <span className="font-bold text-inherit">Moonlight</span>
                </NavbarBrand>
                <NavbarContent justify="center">
                    {appView === "games" && selectedHost && (
                        <NavbarItem>
                            <Button variant="light" size="sm" onPress={goBackToHosts}>
                                ← {t.index.back}
                            </Button>
                            <span className="ml-2 font-semibold">{selectedHost.name}</span>
                        </NavbarItem>
                    )}
                </NavbarContent>
                <NavbarContent justify="end">
                    {isAdmin && (
                        <NavbarItem>
                            <Button variant="light" size="sm" onPress={() => setView("admin")}>
                                Admin
                            </Button>
                        </NavbarItem>
                    )}
                    <NavbarItem>
                        <Button
                            variant="light"
                            size="sm"
                            onPress={() => setAppView(appView === "settings" ? (selectedHostId ? "games" : "hosts") : "settings")}
                        >
                            {appView === "settings" ? "✕" : "⚙"}
                        </Button>
                    </NavbarItem>
                    <NavbarItem>
                        <Button variant="light" size="sm" onPress={logout}>
                            Logout
                        </Button>
                    </NavbarItem>
                </NavbarContent>
            </Navbar>

            <main className="flex-1 overflow-auto p-4">
                {appView === "settings" && api && (
                    <SettingsPanel api={api} />
                )}

                {appView === "hosts" && (
                    <>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold">Hosts</h2>
                            <Button size="sm" color="primary" onPress={() => setAddHostOpen(true)}>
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
                                    <p className="text-default-400">No hosts found. Add one above.</p>
                                )}
                            </div>
                        )}
                    </>
                )}

                {appView === "games" && (
                    <>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold">{selectedHost?.name}</h2>
                            <Button size="sm" variant="flat" onPress={() => {
                                setAppsLoading(true)
                                setAppView("games") // trigger re-fetch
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
                                            // re-trigger by toggling
                                            setAppView("hosts")
                                            setTimeout(() => {
                                                setAppView("games")
                                            }, 0)
                                        }}
                                    />
                                ))}
                                {apps.length === 0 && !appsLoading && (
                                    <p className="text-default-400">No apps found on this host.</p>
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
