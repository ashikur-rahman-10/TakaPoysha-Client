import React from "react";
import Panel from "./Panel";
import useSite from "../Hooks/useSite";
import { budgetState } from "../utils/budget";

const BAR = { ok: "progress-success", near: "progress-warning", over: "progress-error" };

// Budget vs actual for one month (Month report). categories = report.categories (each has amount and budget)
const BudgetPanel = ({ categories }) => {
    const { L, fmt, settings } = useSite();
    const alertPercent = settings?.budgetAlertPercent || 80;
    const rows = categories.filter((c) => c.budget > 0);

    return (
        <Panel title={L.budgetTitle}>
            {rows.length === 0 ? (
                <div className="p-3 text-sm opacity-70">{L.budgetNone}</div>
            ) : (
                <table className="xl-table xl-cards max-md:p-2">
                    <thead>
                        <tr>
                            <th>{L.category}</th>
                            <th>{L.budgetLimit}</th>
                            <th>{L.budgetUsed}</th>
                            <th>{L.budgetLeft}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((c) => {
                            const state = budgetState(c.amount, c.budget, alertPercent);
                            const left = c.budget - c.amount;
                            return (
                                <tr key={c.id}>
                                    <td className="card-full" style={{ backgroundColor: `${c.color}33` }}>
                                        <div className="font-medium">{c.name}</div>
                                        <progress className={`progress w-full h-1.5 ${BAR[state]}`} value={Math.min(c.amount, c.budget)} max={c.budget}></progress>
                                    </td>
                                    <td data-label={L.budgetLimit} className="xl-num">{fmt(c.budget)}</td>
                                    <td data-label={L.budgetUsed} className="xl-num">
                                        {fmt(c.amount)} <span className="opacity-60">({fmt(Math.round((c.amount / c.budget) * 100))}%)</span>
                                    </td>
                                    <td data-label={L.budgetLeft} className={`card-full xl-num ${left < 0 ? "text-error font-semibold" : ""}`}>{left < 0 ? `${L.budgetOver}: ${fmt(-left)}` : fmt(left)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </Panel>
    );
};

export default BudgetPanel;
