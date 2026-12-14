import React, { useEffect, useMemo, useState } from "react";
import { FaExclamationTriangle, FaTimes } from "react-icons/fa";
import api from "../services/api";
import useSite from "../Hooks/useSite";
import { budgetMessage, budgetState } from "../utils/budget";
import { localizeList } from "../utils/localize";

// Warns when a category of the current month used most of (or more than) its budget.
const BudgetAlerts = () => {
    const { L, lang, today, fmt, settings } = useSite();
    const [categories, setCategories] = useState([]);
    const [hidden, setHidden] = useState(false);
    const enabled = !!settings?.features?.budget;
    const alertPercent = settings?.budgetAlertPercent || 80;
    const month = today.slice(0, 7);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        api.get("/reports/month", { params: { month } })
            .then((res) => !cancelled && setCategories(res.data.data.categories))
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [enabled, month]);

    const alerts = useMemo(
        () =>
            localizeList(categories, lang)
                .filter((c) => budgetState(c.amount, c.budget, alertPercent) !== "none" && budgetState(c.amount, c.budget, alertPercent) !== "ok")
                .map((c) => ({ id: c.id, over: c.amount > c.budget, text: budgetMessage(L, fmt, c, alertPercent) })),
        [categories, lang, L, fmt, alertPercent]
    );

    if (!enabled || hidden || alerts.length === 0) return null;

    return (
        <div role="alert" className="bg-base-100 border border-warning/60 rounded-box px-3 py-2 text-sm print:hidden">
            <div className="flex items-center gap-2 font-semibold text-warning">
                <FaExclamationTriangle></FaExclamationTriangle> {L.budgetAlertTitle}
                <button type="button" className="btn btn-ghost btn-xs ml-auto" onClick={() => setHidden(true)} aria-label={L.cancel}>
                    <FaTimes></FaTimes>
                </button>
            </div>
            <ul className="mt-1 space-y-0.5">
                {alerts.map((a) => (
                    <li key={a.id} className={a.over ? "text-error" : ""}>
                        {a.text}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default BudgetAlerts;
