import React, { useEffect, useState } from "react";
import Panel from "../../Components/Panel";
import useSite from "../../Hooks/useSite";

// Count the notes in your wallet and compare with the closing balance
// part: "checks" = only the data checks box, "count" = only the cash count box
const CashCountPanel = ({ report, onSave, part }) => {
    const { L, fmt } = useSite();
    const { denominations, notes, coins } = report.cashCount;
    const [counts, setCounts] = useState({});
    const [coinValue, setCoinValue] = useState(0);

    useEffect(() => {
        setCounts(notes || {});
        setCoinValue(coins || 0);
    }, [notes, coins]);

    const counted = denominations.reduce((s, d) => s + d * (Number(counts[String(d)]) || 0), 0) + (Number(coinValue) || 0);
    const difference = counted - report.closing;
    const status = counted === 0 ? "none" : difference === 0 ? "ok" : "bad";

    const save = () => onSave({ cashCount: { notes: counts, coins: Number(coinValue) || 0 } });

    return (
        <div className="space-y-3">
            {part !== "count" && <Panel title={L.dataChecks}>
                <table className="w-full border-collapse text-[13px]">
                    <tbody>
                        <tr>
                            <td className="bg-base-200 border border-base-300 px-2 py-1">{L.checkNoCategory}</td>
                            <td className="border border-base-300 px-2 py-1 xl-num">{report.checks.expenseNoCategory}</td>
                        </tr>
                        <tr>
                            <td className="bg-base-200 border border-base-300 px-2 py-1">{L.checkNoSource}</td>
                            <td className="border border-base-300 px-2 py-1 xl-num">{report.checks.incomeNoSource}</td>
                        </tr>
                        <tr>
                            <td className="bg-base-200 border border-base-300 px-2 py-1">{L.bankNegative}</td>
                            <td className="border border-base-300 px-2 py-1 xl-num">{report.checks.bankNegative ? L.yes : L.no}</td>
                        </tr>
                        <tr>
                            <td className="bg-base-200 border border-base-300 px-2 py-1 font-semibold">Status</td>
                            <td className="border border-base-300 px-2 py-1 text-center">
                                <span className={`badge ${report.checks.ok ? "badge-success" : "badge-error"}`}>{report.checks.ok ? L.allOk : L.needsCheck}</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </Panel>}

            {part !== "checks" && <Panel title={L.cashCount}>
                <table className="xl-table">
                    <thead>
                        <tr>
                            <th>{L.noteLabel}</th>
                            <th>{L.count}</th>
                            <th>{L.amount}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {denominations.map((d) => (
                            <tr key={d}>
                                <td className="xl-num">{fmt(d)}</td>
                                <td>
                                    <input
                                        type="number"
                                        min="0"
                                        className="xl-input xl-num"
                                        value={counts[String(d)] ?? ""}
                                        onChange={(e) => setCounts({ ...counts, [String(d)]: e.target.value })}
                                    />
                                </td>
                                <td className="xl-num">{fmt(d * (Number(counts[String(d)]) || 0))}</td>
                            </tr>
                        ))}
                        <tr>
                            <td colSpan={2}>{L.coins}</td>
                            <td>
                                <input type="number" min="0" className="xl-input xl-num" value={coinValue} onChange={(e) => setCoinValue(e.target.value)} />
                            </td>
                        </tr>
                    </tbody>
                    <tfoot>
                        <tr className="font-semibold bg-base-200">
                            <td colSpan={2}>{L.counted}</td>
                            <td className="xl-num">{fmt(counted)}</td>
                        </tr>
                        <tr>
                            <td colSpan={2}>{L.expected}</td>
                            <td className="xl-num">{fmt(report.closing)}</td>
                        </tr>
                        <tr className="font-semibold">
                            <td colSpan={2}>{L.difference}</td>
                            <td className="xl-num">{status === "none" ? "-" : fmt(difference)}</td>
                        </tr>
                        <tr>
                            <td colSpan={2}>Status</td>
                            <td className="text-center">
                                <span className={`badge ${status === "ok" ? "badge-success" : status === "bad" ? "badge-error" : "badge-ghost"}`}>
                                    {status === "ok" ? L.matched : status === "bad" ? L.mismatch : L.notCounted}
                                </span>
                            </td>
                        </tr>
                    </tfoot>
                </table>
                <div className="p-2">
                    <button type="button" className="btn btn-primary btn-sm w-full" onClick={save}>
                        {L.saveCount}
                    </button>
                </div>
            </Panel>}
        </div>
    );
};

export default CashCountPanel;
