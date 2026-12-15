import React, { useEffect, useState } from "react";
import api from "../services/api";
import useSite from "../Hooks/useSite";

const ACTION_LABEL = { create: "hCreate", update: "hUpdate", delete: "hDelete", restore: "hRestore", bulk: "hBulk", recurring: "hRecurring" };

// Shows one history record as text lines. Ids of categories / sources are shown by name.
export const useHistoryText = () => {
    const { L, categoryById, sourceById, fmtDate } = useSite();
    const typeLabel = { expense: L.expense, income: L.income, withdrawal: L.withdrawal, deposit: L.deposit, inflow: L.otherCashIn, lend: L.loanGiven, repay_in: L.loanBack, borrow: L.loanTaken, repay_out: L.loanRepaid };
    const value = (field, v) => {
        if (v === "" || v === null || v === undefined) return "-";
        if (field === "categoryId") return categoryById[v]?.name || "?";
        if (field === "sourceId") return sourceById[v]?.name || "?";
        if (field === "type") return typeLabel[v] || v;
        if (field === "dateKey") return fmtDate(v);
        return String(v);
    };
    const lines = (h) => (h.changes || []).map((c) => `${L.historyFields[c.field] || c.field}: ${value(c.field, c.from)} → ${value(c.field, c.to)}`);
    return { lines, label: (h) => L[ACTION_LABEL[h.action]] || h.action };
};

const when = (at, lang) => new Date(at).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

// All changes of one entry (shown inside the Edit window)
const EntryHistory = ({ entryId }) => {
    const { L, lang } = useSite();
    const { lines, label } = useHistoryText();
    const [items, setItems] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setItems(null);
        api.get(`/entries/${entryId}/history`)
            .then((res) => !cancelled && setItems(res.data.data))
            .catch(() => !cancelled && setItems([]));
        return () => {
            cancelled = true;
        };
    }, [entryId]);

    if (!items) return <span className="loading loading-spinner loading-xs"></span>;
    if (items.length === 0) return <div className="text-sm opacity-60">{L.historyNone}</div>;

    return (
        <ul className="space-y-2 max-h-52 overflow-y-auto text-xs">
            {items.map((h) => (
                <li key={h._id} className="border-l-2 border-primary/50 pl-2">
                    <div className="font-semibold">
                        {label(h)} <span className="font-normal opacity-60">· {when(h.at, lang)}</span>
                    </div>
                    {h.summary && <div className="opacity-80">{h.summary}</div>}
                    {lines(h).map((t, i) => (
                        <div key={i} className="opacity-80">
                            {t}
                        </div>
                    ))}
                </li>
            ))}
        </ul>
    );
};

export default EntryHistory;
