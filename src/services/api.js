import axios from "axios";
import { auth } from "./firebase";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 25000 });

// Every request carries the Firebase ID token (refreshed automatically) and the UI language.
api.interceptors.request.use(async (config) => {
    const user = auth.currentUser;
    if (user) {
        config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }
    config.headers["X-Lang"] = localStorage.getItem("lang") || "en";
    return config;
});

// The first request after the server has been idle can be slow or fail (serverless cold start,
// weak mobile network). Retry it a few times. Only requests that are safe to repeat are retried:
// reads (GET/HEAD) and the idempotent login sync. Saves are never retried, so no duplicate entries.
const MAX_RETRIES = 3;
const canRetry = (config) => {
    const method = (config.method || "get").toLowerCase();
    return method === "get" || method === "head" || (config.url || "").includes("/auth/sync");
};
api.interceptors.response.use(
    (res) => res,
    async (err) => {
        const config = err.config;
        if (!config || !canRetry(config)) throw err;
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
