import React from "react";
import useSite from "../../Hooks/useSite";
import { monthShort } from "../../utils/dates";

const Badge = ({ kind, children }) => {
    const color = kind === "ok" ? "badge-success" : kind === "bad" ? "badge-error" : "badge-ghost";
    return <span className={`badge badge-sm ${color}`}>{children}</span>;
};

// Month by month: income, expense, surplus / deficit, saved in bank, withdrawals, other cash in, loans, bank / wallet / total money
const MonthlyOverviewTable = ({ data }) => {
    const { L, lang, fmt } = useSite();
    const t = data.totals;
    const allOk = data.months.every((m) => m.checksOk);
    const neg = (n) => (n < 0 ? "text-error" : "");
    const loanNet = (m) => m.loanIn - m.loanOut;
    const totalLoanNet = data.months.reduce((s, m) => s + loanNet(m), 0);

    return (
        <div className="overflow-x-auto">
            <table className="xl-table xl-sticky min-w-[1500px]">
                <thead>
                    <tr>
                        <th>{L.monthCol}</th>
                        <th>{L.income}</th>
                        <th>{L.expense}</th>
                        <th>{L.surplusShort}</th>
                        <th>{L.savedShort}</th>
                        <th>{L.withdrawShort}</th>
                        <th>{L.inflowShort}</th>
                        <th>{L.loansNetShort}</th>
                        <th>{L.adjustmentShort}</th>
                        <th>{L.bankShort}</th>
                        <th>{L.walletShort}</th>
                        <th>{L.totalShort}</th>
                        <th>{L.owedToMe}</th>
                        <th>{L.iOwe}</th>
                        <th>{L.wFocus}</th>
                        <th>{L.avgDayShort}</th>
                        <th>{L.checkShort}</th>
                        <th>{L.cashShort}</th>
                    </tr>
                </thead>
                <tbody>
                    {data.months.map((m) => (
                        <tr key={m.monthKey}>
                            <td className="font-semibold">{monthShort(m.monthKey, lang)}</td>
                            <td className="xl-num">{fmt(m.income)}</td>
                            <td className="xl-num">{fmt(m.expense)}</td>
                            <td className={`xl-num ${neg(m.net)}`}>{fmt(m.net)}</td>
                            <td className={`xl-num font-semibold ${neg(m.saved)}`}>{fmt(m.saved)}</td>
                            <td className="xl-num">{fmt(m.withdrawals)}</td>
                            <td className="xl-num">{fmt(m.inflow)}</td>
                            <td className={`xl-num ${neg(loanNet(m))}`}>{loanNet(m) ? fmt(loanNet(m)) : "-"}</td>
                            <td className="xl-num">{m.adjustment ? fmt(m.adjustment) : "-"}</td>
                            <td className={`xl-num ${neg(m.bankClosing)}`}>{fmt(m.bankClosing)}</td>
                            <td className={`xl-num ${neg(m.walletClosing)}`}>{fmt(m.walletClosing)}</td>
                            <td className="xl-num font-semibold">{fmt(m.totalMoney)}</td>
                            <td className="xl-num">{m.receivable ? fmt(m.receivable) : "-"}</td>
                            <td className="xl-num">{m.payable ? fmt(m.payable) : "-"}</td>
                            <td className="xl-num bg-warning/10">{fmt(m.focus)}</td>
                            <td className="xl-num">{fmt(m.avgDaily)}</td>
                            <td className="text-center">
                                <Badge kind={m.checksOk ? "ok" : "bad"}>{m.checksOk ? L.allOk : L.needsCheck}</Badge>
                            </td>
                            <td className="text-center">
                                <Badge kind={m.cashStatus}>{m.cashStatus === "ok" ? L.matched : m.cashStatus === "bad" ? L.mismatch : L.notCounted}</Badge>
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="font-semibold bg-base-200">
                        <td>{L.total}</td>
                        <td className="xl-num">{fmt(t.income)}</td>
                        <td className="xl-num">{fmt(t.expense)}</td>
                        <td className={`xl-num ${neg(t.net)}`}>{fmt(t.net)}</td>
                        <td className={`xl-num ${neg(t.saved)}`}>{fmt(t.saved)}</td>
                        <td className="xl-num">{fmt(t.withdrawals)}</td>
                        <td className="xl-num">{fmt(t.inflow)}</td>
                        <td className={`xl-num ${neg(totalLoanNet)}`}>{totalLoanNet ? fmt(totalLoanNet) : "-"}</td>
                        <td className="xl-num">{t.adjustment ? fmt(t.adjustment) : "-"}</td>
                        <td className="xl-num">{fmt(data.closing.bank)}</td>
                        <td className="xl-num">{fmt(data.closing.wallet)}</td>
                        <td className="xl-num">{fmt(data.closing.total)}</td>
                        <td className="xl-num">{data.closing.receivable ? fmt(data.closing.receivable) : "-"}</td>
                        <td className="xl-num">{data.closing.payable ? fmt(data.closing.payable) : "-"}</td>
                        <td className="xl-num">{fmt(t.focus)}</td>
                        <td></td>
                        <td className="text-center" colSpan={2}>
                            <Badge kind={allOk ? "ok" : "bad"}>{allOk ? L.allMonthsOk : L.needsCheck}</Badge>
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
};

export default MonthlyOverviewTable;
