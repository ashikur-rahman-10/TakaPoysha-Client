import axios from "axios";
import { auth } from "./firebase";

// Two copies of the same backend (same database) can be configured:
//   VITE_API_URL           -> primary   (Vercel)  - always tried first
//   VITE_API_URL_FALLBACK  -> fallback  (Render)  - used when the primary is down / unreachable
// With only VITE_API_URL set, everything works exactly as before.
const clean = (u) => (u || "").trim().replace(/\/+$/, "");
const PRIMARY = clean(import.meta.env.VITE_API_URL);
const FALLBACK = clean(import.meta.env.VITE_API_URL_FALLBACK);
const HAS_FALLBACK = !!FALLBACK && FALLBACK !== PRIMARY;

const PRIMARY_TIMEOUT = 25000;
const FALLBACK_TIMEOUT = 60000; // a sleeping Render free instance needs up to ~50s to wake up
const RECHECK_PRIMARY_AFTER = 5 * 60 * 1000; // after a switch, try the primary again after 5 minutes

const api = axios.create({ baseURL: PRIMARY, timeout: PRIMARY_TIMEOUT });

// Which server new requests start with. Switches to the fallback when the primary fails,
// and goes back to the primary after RECHECK_PRIMARY_AFTER.
let preferred = PRIMARY;
let switchedAt = 0;
const currentBase = () => {
    if (preferred !== PRIMARY && Date.now() - switchedAt > RECHECK_PRIMARY_AFTER) preferred = PRIMARY;
    return preferred;
};

// Every request carries the Firebase ID token (refreshed automatically) and the UI language.
api.interceptors.request.use(async (config) => {
    const user = auth.currentUser;
    if (user) {
        config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }
    config.headers["X-Lang"] = localStorage.getItem("lang") || "en";
    if (HAS_FALLBACK) {
        if (!config.__base) config.__base = currentBase();
        config.baseURL = config.__base;
        config.timeout = config.__base === FALLBACK ? FALLBACK_TIMEOUT : PRIMARY_TIMEOUT;
    }
    return config;
});

const isSafeMethod = (config) => {
    const method = (config.method || "get").toLowerCase();
    return method === "get" || method === "head" || (config.url || "").includes("/auth/sync");
};

// Can this failed request be sent to the other server without risking a duplicate save?
// Reads and the idempotent login sync: always. Saves (POST/PUT/PATCH/DELETE): only when the request
// clearly never reached the app - no connection at all, or an error page from the platform itself
// (503 paused / 402 disabled). A timeout is NOT safe: the first server may still have saved it.
const canFailover = (err, config) => {
    if (isSafeMethod(config)) return true;
    const status = err.response?.status;
    if (!err.response) return err.code !== "ECONNABORTED" && err.code !== "ETIMEDOUT";
    return status === 503 || status === 402;
};

// Failures that mean "this server is not working" (as opposed to a normal 4xx answer from the app).
const isServerDown = (err) => {
    const status = err.response?.status;
    return !err.response || status === 502 || status === 503 || status === 504 || status === 402;
};

// The first request after the server has been idle can be slow or fail (serverless cold start,
// weak mobile network). Retry it a few times. Only requests that are safe to repeat are retried:
// reads (GET/HEAD) and the idempotent login sync. Saves are never retried, so no duplicate entries.
const MAX_RETRIES = 3;
api.interceptors.response.use(
    (res) => res,
    async (err) => {
        const config = err.config;
        if (!config) throw err;

        // 1) Primary is down -> send the same request to the other server (once per server).
        if (HAS_FALLBACK && isServerDown(err) && canFailover(err, config)) {
            config.__tried = config.__tried || [config.__base || PRIMARY];
            const other = (config.__base || PRIMARY) === PRIMARY ? FALLBACK : PRIMARY;
            if (!config.__tried.includes(other)) {
                config.__tried.push(other);
                config.__base = other;
                config.__retry = 0;
                preferred = other;
                switchedAt = Date.now();
                return api(config);
            }
        }

        // 2) Otherwise retry safe requests on the same server.
        if (!isSafeMethod(config)) throw err;
        const status = err.response?.status;
        const transient = !err.response || status === 502 || status === 503 || status === 504;
        config.__retry = config.__retry || 0;
        if (!transient || config.__retry >= MAX_RETRIES) throw err;
        config.__retry += 1;
        await new Promise((r) => setTimeout(r, 1500 * config.__retry));
        return api(config);
    }
);

export const getErrorMessage = (err) => err?.response?.data?.message || err?.message || "Something went wrong";

export default api;
