// Pure API layer — no UI side effects.
// UI coupling (showModal, showMessage) lives in hooks/useAuth.tsx instead.
import {
    App, DeleteHostQuery, DeleteUserRequest, DetailedHost, DetailedRole, DetailedUser,
    GetAppImageQuery, GetAppsQuery, GetAppsResponse, GetHostQuery, GetHostResponse,
    GetHostsResponse, GetRoleQuery, GetRoleResponse, GetRolesResponse, GetUserQuery,
    GetUsersResponse, PatchHostRequest, PatchRoleRequest, PatchUserRequest,
    PostCancelRequest, PostCancelResponse, PostHostRequest, PostHostResponse,
    PostLoginRequest, PostPairRequest, PostPairResponse1, PostPairResponse2,
    PostRoleRequest, PostRoleResponse, PostUserRequest, PostWakeUpRequest,
    UndetailedHost, UndetailedRole,
} from "../api_bindings.js"
import { buildUrl } from "../config_.js"

export type { DetailedUser, DetailedRole, DetailedHost, UndetailedHost, UndetailedRole, App }

const API_TIMEOUT = 12000

const GET = "GET"
const POST = "POST"
const PATCH = "PATCH"
const DELETE = "DELETE"

export type Api = {
    host_url: string
    bearer: string | null
    user: DetailedUser | null
    role: DetailedRole | null
}

export type ApiFetchInit = {
    json?: any
    query?: any
    noTimeout?: boolean
}

export function createApi(): Api {
    return { host_url: buildUrl("/api"), bearer: null, user: null, role: null }
}

export function isDetailedHost(host: UndetailedHost | DetailedHost): host is DetailedHost {
    return (host as DetailedHost).https_port !== undefined
}

export class FetchError extends Error {
    private response?: Response

    constructor(type: "timeout", endpoint: string, method: string)
    constructor(type: "failed", endpoint: string, method: string, response: Response, reason?: string)
    constructor(type: "unknown", endpoint: string, method: string, error: Error)

    constructor(
        type: "timeout" | "failed" | "unknown",
        endpoint: string,
        method: string,
        responseOrError?: Response | any,
        reason?: string
    ) {
        if (type === "timeout") {
            super(`failed to fetch ${method} at ${endpoint} because of timeout`)
        } else if (type === "failed") {
            const response = responseOrError as Response
            super(`failed to fetch ${method} at ${endpoint} with code ${response?.status}${reason ? ` because of ${reason}` : ""}`)
            this.response = response
        } else {
            const error = responseOrError as Error
            super(`failed to fetch ${method} at ${endpoint} because of ${error}`)
        }
    }

    getResponse(): Response | null {
        return this.response ?? null
    }
}

export class StreamedJsonResponse<Initial, Other> {
    response: Initial

    private reader: ReadableStreamDefaultReader
    private decoder = new TextDecoder()
    private bufferedText = ""

    constructor(reader: ReadableStreamDefaultReader, response: Initial) {
        this.reader = reader
        this.response = response
    }

    async next(): Promise<Other | null> {
        while (true) {
            const { done, value } = await this.reader.read()
            if (done) return null
            this.bufferedText += this.decoder.decode(value)
            const split = this.bufferedText.split("\n", 2)
            if (split.length === 2) {
                this.bufferedText = split[1]
                return JSON.parse(split[0]) as Other
            }
        }
    }
}

function buildRequest(api: Api, endpoint: string, method: string, init?: ApiFetchInit): [string, RequestInit] {
    const queryObj = init?.query || {}
    const queryParts: string[] = []
    for (const key in queryObj) {
        if (queryObj[key] != null) {
            queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(queryObj[key])}`)
        }
    }
    const queryString = queryParts.length > 0 ? "?" + queryParts.join("&") : ""
    const url = `${api.host_url}${endpoint}${queryString}`

    const headers: Record<string, string> = {}
    if (api.bearer) headers["Authorization"] = `Bearer ${api.bearer}`
    if (init?.json) headers["Content-Type"] = "application/json"

    const request: RequestInit = {
        method,
        headers,
        body: init?.json ? JSON.stringify(init.json) : undefined,
        credentials: "include",
    }

    return [url, request]
}

export async function fetchApi(api: Api, endpoint: string, method: string, init?: { response?: "json" } & ApiFetchInit, timeout?: number): Promise<any>
export async function fetchApi(api: Api, endpoint: string, method: string, init: { response: "ignore" } & ApiFetchInit, timeout?: number): Promise<Response>
export async function fetchApi<Initial, Other>(api: Api, endpoint: string, method: string, init: { response: "jsonStreaming" } & ApiFetchInit, timeout?: number): Promise<StreamedJsonResponse<Initial, Other>>

export async function fetchApi(
    api: Api,
    endpoint: string,
    method: string = GET,
    init?: { response?: "json" | "ignore" | "jsonStreaming" } & ApiFetchInit,
    timeout: number = API_TIMEOUT
) {
    const [url, request] = buildRequest(api, endpoint, method, init)
    if (!init?.noTimeout) request.signal = AbortSignal.timeout(timeout)

    let response: Response
    try {
        response = await fetch(url, request)
    } catch (e: any) {
        throw new FetchError("unknown", endpoint, method, e)
    }

    if (!response.ok) {
        throw new FetchError("failed", endpoint, method, response)
    }

    if (init?.response === "ignore") return response

    if (!init?.response || init.response === "json") {
        return await response.json()
    }

    if (init.response === "jsonStreaming") {
        if (!response.body) throw new FetchError("failed", endpoint, method, response)
        const stream = new StreamedJsonResponse<any, any>(response.body.getReader(), null)
        stream.response = await stream.next()
        return stream
    }
}

// -- Auth --
export async function apiLogin(api: Api, request: PostLoginRequest): Promise<boolean> {
    try {
        await fetchApi(api, "/login", POST, { json: request, response: "ignore" })
        return true
    } catch (e) {
        if (e instanceof FetchError) {
            const r = e.getResponse()
            if (r && (r.status === 401 || r.status === 404)) return false
        }
        return false
    }
}

export async function apiLogout(api: Api): Promise<void> {
    await fetchApi(api, "/logout", POST, { response: "ignore" })
}

export async function apiAuthenticate(api: Api, retryOnFail = true): Promise<boolean> {
    try {
        const r = await fetchApi(api, "/authenticate", GET, { response: "ignore" })
        return r != null
    } catch (e) {
        if (e instanceof FetchError) {
            const r = e.getResponse()
            if (r?.status === 401) return false
            if (r?.status === 409 && retryOnFail) return apiAuthenticate(api, false)
        }
        throw e
    }
}

// -- Users --
export async function apiGetUser(api: Api, query?: GetUserQuery): Promise<DetailedUser> {
    if (!query || (query.name == null && query.user_id == null)) {
        if (api.user) return api.user
    }
    return await fetchApi(api, "/user", GET, { query: query ?? { name: null, user_id: null } }) as DetailedUser
}
export async function apiGetUsers(api: Api): Promise<GetUsersResponse> {
    return await fetchApi(api, "/users", GET) as GetUsersResponse
}
export async function apiPostUser(api: Api, data: PostUserRequest): Promise<DetailedUser> {
    return await fetchApi(api, "/user", POST, { json: data }) as DetailedUser
}
export async function apiPatchUser(api: Api, data: PatchUserRequest): Promise<void> {
    await fetchApi(api, "/user", PATCH, { json: data, response: "ignore" })
}
export async function apiDeleteUser(api: Api, data: DeleteUserRequest): Promise<void> {
    await fetchApi(api, "/user", DELETE, { json: data, response: "ignore" })
}

// -- Roles --
export async function apiGetRoles(api: Api): Promise<GetRolesResponse> {
    return await fetchApi(api, "/roles", GET) as GetRolesResponse
}
export async function apiGetRole(api: Api, query: GetRoleQuery): Promise<GetRoleResponse> {
    return await fetchApi(api, "/role", GET, { query }) as GetRoleResponse
}
export async function apiPostRole(api: Api, request: PostRoleRequest): Promise<PostRoleResponse> {
    return await fetchApi(api, "/role", POST, { json: request }) as PostRoleResponse
}
export async function apiPatchRole(api: Api, request: PatchRoleRequest): Promise<void> {
    await fetchApi(api, "/role", PATCH, { json: request, response: "ignore" })
}
export async function apiDeleteRole(api: Api, query: DeleteRoleQuery): Promise<void> {
    await fetchApi(api, "/role", DELETE, { query, response: "ignore" })
}

// -- Hosts --
export async function apiGetHosts(api: Api): Promise<StreamedJsonResponse<GetHostsResponse, UndetailedHost>> {
    return fetchApi<GetHostsResponse, UndetailedHost>(api, "/hosts", GET, { response: "jsonStreaming" })
}
export async function apiGetHost(api: Api, query: GetHostQuery): Promise<DetailedHost> {
    const r = await fetchApi(api, "/host", GET, { query }) as GetHostResponse
    return r.host
}
export async function apiPostHost(api: Api, data: PostHostRequest): Promise<DetailedHost> {
    const r = await fetchApi(api, "/host", POST, { json: data }) as PostHostResponse
    return r.host
}
export async function apiPatchHost(api: Api, data: PatchHostRequest): Promise<void> {
    await fetchApi(api, "/host", PATCH, { json: data, response: "ignore" })
}
export async function apiDeleteHost(api: Api, query: DeleteHostQuery): Promise<void> {
    await fetchApi(api, "/host", DELETE, { query, response: "ignore" })
}

// -- Pair / Wake --
export async function apiPostPair(api: Api, request: PostPairRequest): Promise<StreamedJsonResponse<PostPairResponse1, PostPairResponse2>> {
    return fetchApi(api, "/pair", POST, { json: request, response: "jsonStreaming", noTimeout: true })
}
export async function apiWakeUp(api: Api, request: PostWakeUpRequest): Promise<void> {
    await fetchApi(api, "/host/wake", POST, { json: request, response: "ignore" })
}

// -- Apps --
export async function apiGetApps(api: Api, query: GetAppsQuery): Promise<App[]> {
    const r = await fetchApi(api, "/apps", GET, { query }) as GetAppsResponse
    return r.apps
}
export async function apiGetAppImage(api: Api, query: GetAppImageQuery): Promise<Blob> {
    const r = await fetchApi(api, "/app/image", GET, { query, response: "ignore" }, 60000)
    return r.blob()
}
export async function apiHostCancel(api: Api, request: PostCancelRequest): Promise<PostCancelResponse> {
    return await fetchApi(api, "/host/cancel", POST, { json: request }) as PostCancelResponse
}
