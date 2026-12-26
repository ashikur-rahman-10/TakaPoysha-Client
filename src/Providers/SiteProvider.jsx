import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../services/api";
import useAuth from "../Hooks/useAuth";
import en from "../locales/en";
import bn from "../locales/bn";
import { formatDate, todayKey } from "../utils/dates";
import { localizeList, pickName } from "../utils/localize";

export const SiteContext = createContext(null);

const dictionaries = { en, bn };

const initialTheme = () => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

// Holds everything the whole app needs: language labels (L), theme, user settings,
// categories and income sources.
const SiteProvider = ({ children }) => {
    const { user } = useAuth();
    const [lang, setLangState] = useState(localStorage.getItem("lang") || "en");
    const [theme, setThemeState] = useState(initialTheme);
    const [settings, setSettings] = useState(null);
    const [rawCategories, setCategories] = useState([]);
    const [rawSources, setSources] = useState([]);
    const [rawAccounts, setAccounts] = useState([]);
    const [ready, setReady] = useState(false);

    const L = useMemo(() => ({ ...en, ...dictionaries[lang] }), [lang]);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("theme", theme);
    }, [theme]);

    useEffect(() => {
        document.documentElement.lang = lang;
        localStorage.setItem("lang", lang);
    }, [lang]);

    const reloadCatalog = useCallback(async () => {
        const [c, s, a] = await Promise.all([api.get("/categories?all=1"), api.get("/income-sources?all=1"), api.get("/accounts?all=1")]);
        setCategories(c.data.data);
        setSources(s.data.data);
        setAccounts(a.data.data);
    }, []);

    // Load settings + catalog after login
    useEffect(() => {
        if (!user) {
            setSettings(null);
            setCategories([]);
            setSources([]);
            setAccounts([]);
            setReady(false);
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const st = await api.get("/settings");
                if (cancelled) return;
                setSettings(st.data.data);
                setLangState(st.data.data.language);
                setThemeState(st.data.data.theme);
                await reloadCatalog();
            } catch (err) {
                toast.error(getErrorMessage(err));
            } finally {
                if (!cancelled) setReady(true);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [user, reloadCatalog]);

    const reloadSettings = useCallback(async () => {
        const st = await api.get("/settings");
        setSettings(st.data.data);
    }, []);

    // Save a (partial) settings change on the server
    const updateSettings = useCallback(async (partial) => {
        const res = await api.put("/settings", partial);
        setSettings(res.data.data);
        return res.data.data;
    }, []);

    const setLang = (value) => {
        setLangState(value);
        if (user) updateSettings({ language: value }).catch(() => {});
    };

    const setTheme = (value) => {
        setThemeState(value);
        if (user) updateSettings({ theme: value }).catch(() => {});
    };

    const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

    // Category and source names follow the selected language (English / Bangla)
    const categories = useMemo(() => localizeList(rawCategories, lang), [rawCategories, lang]);
    const sources = useMemo(() => localizeList(rawSources, lang).map((s) => ({ ...s, kind: s.kind || "income" })), [rawSources, lang]);
    const accounts = useMemo(() => localizeList(rawAccounts, lang), [rawAccounts, lang]);
    const activeAccounts = useMemo(() => accounts.filter((a) => a.isActive && a.kind !== "family"), [accounts]);
    const accountById = useMemo(() => Object.fromEntries(accounts.map((a) => [a._id, a])), [accounts]);
    const multiWallet = !!settings?.features?.multiWallet;
    // "wallet" / "bank" / an account id -> a readable name (used by transfers)
    const placeName = useCallback((v) => (v === "wallet" ? L.wallet : v === "bank" ? L.bank : accountById[v]?.name || "-"), [L, accountById]);
    const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);
    const activeSources = useMemo(() => sources.filter((s) => s.isActive), [sources]);
    const incomeSources = useMemo(() => activeSources.filter((s) => s.kind === "income"), [activeSources]);
    const inflowSources = useMemo(() => activeSources.filter((s) => s.kind === "inflow"), [activeSources]);
    const categoryById = useMemo(() => Object.fromEntries(categories.map((c) => [c._id, c])), [categories]);
    const sourceById = useMemo(() => Object.fromEntries(sources.map((s) => [s._id, s])), [sources]);
    const nameOf = useCallback((item) => pickName(item, lang), [lang]);

    const timezone = settings?.timezone || "Asia/Dhaka";
    const today = todayKey(timezone);

    const fmt = useCallback(
        (n) =>
            new Intl.NumberFormat(settings?.ui?.digits === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits: 2 }).format(Number(n) || 0),
        [settings]
    );
    const fmtDate = useCallback((key) => formatDate(key, lang), [lang]);

    const value = {
        L,
        lang,
        setLang,
        theme,
        setTheme,
        toggleTheme,
        settings,
        updateSettings,
        reloadSettings,
        categories,
        sources,
        accounts,
        activeAccounts,
        accountById,
        multiWallet,
        placeName,
        rawCategories,
        rawSources,
        activeCategories,
        activeSources,
        incomeSources,
        inflowSources,
        nameOf,
        categoryById,
        sourceById,
        reloadCatalog,
        ready,
        today,
        fmt,
        fmtDate,
    };

    return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export default SiteProvider;
