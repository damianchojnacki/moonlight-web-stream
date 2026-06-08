import { useCallback, useEffect, useRef, useState } from "react"
import { Api, UndetailedHost, apiGetHosts, FetchError } from "../api.js"

export type HostsState = {
    hosts: UndetailedHost[]
    loading: boolean
    error: string | null
    reload: () => void
}

export function useHosts(api: Api | null): HostsState {
    const [hosts, setHosts] = useState<UndetailedHost[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const abortRef = useRef<AbortController | null>(null)
    const [tick, setTick] = useState(0)

    const reload = useCallback(() => setTick(t => t + 1), [])

    useEffect(() => {
        if (!api) return
        abortRef.current?.abort()
        const ctrl = new AbortController()
        abortRef.current = ctrl

        setLoading(true)
        setError(null)

        let cancelled = false

        async function run() {
            try {
                const stream = await apiGetHosts(api!)
                if (cancelled) return

                // Initial batch
                const initialHosts = stream.response?.hosts ?? []
                setHosts(initialHosts)

                // Incremental updates
                while (true) {
                    const next = await stream.next()
                    if (cancelled) return
                    if (next === null) break
                    setHosts(prev => {
                        const exists = prev.find(h => h.host_id === next.host_id)
                        if (exists) {
                            return prev.map(h => h.host_id === next.host_id ? next : h)
                        }
                        return [...prev, next]
                    })
                }
                setLoading(false)
            } catch (e) {
                if (cancelled) return
                if (e instanceof FetchError) {
                    setError(e.message)
                } else {
                    setError(String(e))
                }
                setLoading(false)
            }
        }

        run()
        return () => {
            cancelled = true
            ctrl.abort()
        }
    }, [api, tick])

    return { hosts, loading, error, reload }
}
