import React, { useEffect, useState } from "react";
import Panel from "../../Components/Panel";
import useSite from "../../Hooks/useSite";

const Row = ({ label, children, bold = false, indent = false, className = "" }) => (
    <tr className={className}>
        <td className={`bg-base-200 border border-base-300 px-2 py-1 ${bold ? "font-semibold" : ""} ${indent ? "pl-6" : ""}`}>{label}</td>
        <td className={`border border-base-300 px-2 py-1 xl-num ${bold ? "font-semibold" : ""}`}>{children}</td>
    </tr>
);

const Table = ({ children }) => (
    <table className="w-full border-collapse text-[13px]">
        <tbody>{children}</tbody>
    </table>
);

// Income, Bank, Wallet, Savings, focus category and category breakdown
const SummaryPanel = ({ report, onSave, afterWallet }) => {
    const { L, fmt, nameOf } = useSite();
    const [adj, setAdj] = useState({ amount: 0, note: "" });
    const [bankAdj, setBankAdj] = useState({ amount: 0, note: "" });
    const [statement, setStatement] = useState("");

    useEffect(() => {
        setAdj({ amount: report.adjustment.amount || 0, note: report.adjustment.note || "" });
        setBankAdj({ amount: report.bankAdjustment?.amount || 0, note: report.bankAdjustment?.note || "" });
        setStatement("");
    }, [report]);

    const saveBankAdjustment = (next = bankAdj) => {
        const amount = Number(next.amount) || 0;
        if (amount === (report.bankAdjustment?.amount || 0) && next.note === (report.bankAdjustment?.note || "")) return;
        onSave({ bankAdjustment: { amount, note: next.note } });
    };

    // The real bank balance is typed in; the adjustment is what is missing between the app's number and the statement.
    const matchStatement = () => {
        if (statement === "" || Number.isNaN(Number(statement))) return;
        const before = report.bank.closing - (report.bankAdjustment?.amount || 0);
        const next = { ...bankAdj, amount: Math.round((Number(statement) - before) * 100) / 100 };
        setBankAdj(next);
        saveBankAdjustment(next);
    };

    const saveAdjustment = () => {
        const amount = Number(adj.amount) || 0;
        if (amount === (report.adjustment.amount || 0) && adj.note === (report.adjustment.note || "")) return;
        onSave({ adjustment: { amount, note: adj.note } });
    };

    const incomeRows = report.income.bySource.filter((s) => s.amount !== 0);
    const inflowRows = report.inflow.bySource.filter((s) => s.amount !== 0 && s.receivedIn !== "bank");
    const inflowBankRows = report.inflow.bySource.filter((s) => s.amount !== 0 && s.receivedIn === "bank");
    const { bank, wallet } = report;

    return (
        <div className="space-y-3">
            <Panel title={L.incomeSummary}>
                <Table>
                    {incomeRows.length === 0 && <Row label={L.noData}>-</Row>}
                    {incomeRows.map((s) => (
                        <Row key={s.id || "none"} label={s.name} indent>
                            {fmt(s.amount)}
                        </Row>
                    ))}
                    <Row label={L.totalIncome} bold className="bg-success/10">
                        {fmt(report.income.total)}
                    </Row>
                </Table>
            </Panel>

            <Panel title={L.bankSection}>
                <Table>
                    <Row label={L.bankOpening}>{fmt(bank.opening)}</Row>
                    <Row label={L.bankIncomeIn}>{fmt(bank.income)}</Row>
                    {bank.inflow !== 0 && <Row label={L.bankOtherIn}>{fmt(bank.inflow)}</Row>}
                    {inflowBankRows.map((s) => (
                        <Row key={s.id || "none"} label={s.name} indent>
                            {fmt(s.amount)}
                        </Row>
                    ))}
                    {bank.deposits !== 0 && <Row label={L.bankDeposited}>{fmt(bank.deposits)}</Row>}
                    {bank.transfers !== 0 && <Row label={L.bankTransfers}>{fmt(bank.transfers)}</Row>}
                    <Row label={L.bankWithdrawn}>{fmt(bank.withdrawals)}</Row>
                    {!!bank.expense && <Row label={L.bankExpense}>{fmt(bank.expense)}</Row>}
                    <Row label={L.bankAdjustment}>
                        <input
                            type="number"
                            step="any"
                            className="xl-input xl-num"
                            value={bankAdj.amount}
                            onChange={(e) => setBankAdj({ ...bankAdj, amount: e.target.value })}
                            onBlur={() => saveBankAdjustment()}
                        />
                    </Row>
                    <tr>
                        <td colSpan={2} className="border border-base-300 px-2 py-1">
                            <input
                                className="xl-input text-xs"
                                placeholder={L.bankAdjustmentNote}
                                value={bankAdj.note}
                                onChange={(e) => setBankAdj({ ...bankAdj, note: e.target.value })}
                                onBlur={() => saveBankAdjustment()}
                            />
                        </td>
                    </tr>
                    <Row label={L.bankLeft} bold className="bg-primary/10">
                        <span className={bank.closing < 0 ? "text-error" : ""}>{fmt(bank.closing)}</span>
                    </Row>
                    <tr>
                        <td colSpan={2} className="border border-base-300 px-2 py-2">
                            <div className="text-xs opacity-70 mb-1">{L.bankStatementHelp}</div>
                            <div className="flex gap-2 items-center">
                                <input
                                    type="number"
                                    step="any"
                                    className="input input-bordered input-xs flex-1 min-w-0 xl-num"
                                    placeholder={L.bankStatementBalance}
                                    aria-label={L.bankStatementBalance}
                                    value={statement}
                                    onChange={(e) => setStatement(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && matchStatement()}
                                />
                                <button type="button" className="btn btn-outline btn-xs" disabled={statement === ""} onClick={matchStatement}>
                                    {L.bankMatch}
                                </button>
                            </div>
                        </td>
                    </tr>
                </Table>
            </Panel>

            <Panel title={L.walletSection}>
                <Table>
                    <Row label={L.walletOpening}>{fmt(wallet.opening)}</Row>
                    <Row label={L.walletWithdrawn}>{fmt(wallet.withdrawals)}</Row>
                    <Row label={L.walletOtherIn}>{fmt(wallet.inflow)}</Row>
                    {inflowRows.map((s) => (
                        <Row key={s.id || "none"} label={s.name} indent>
                            {fmt(s.amount)}
                        </Row>
                    ))}
                    {wallet.deposits !== 0 && <Row label={L.walletDeposited}>{fmt(wallet.deposits)}</Row>}
                    {wallet.income !== 0 && <Row label={L.walletIncomeIn}>{fmt(wallet.income)}</Row>}
                    {wallet.transfers !== 0 && <Row label={L.walletTransfers}>{fmt(wallet.transfers)}</Row>}
                    {wallet.loanIn !== 0 && <Row label={L.walletLoanIn}>{fmt(wallet.loanIn)}</Row>}
                    {wallet.loanOut !== 0 && <Row label={L.walletLoanOut}>{fmt(wallet.loanOut)}</Row>}
                    <Row label={L.adjustment}>
                        <input
                            type="number"
                            step="any"
                            className="xl-input xl-num"
                            value={adj.amount}
                            onChange={(e) => setAdj({ ...adj, amount: e.target.value })}
                            onBlur={saveAdjustment}
                        />
                    </Row>
                    <tr>
                        <td colSpan={2} className="border border-base-300 px-2 py-1">
                            <input
                                className="xl-input text-xs"
                                placeholder={L.adjustmentNote}
                                value={adj.note}
                                onChange={(e) => setAdj({ ...adj, note: e.target.value })}
                                onBlur={saveAdjustment}
                            />
                        </td>
                    </tr>
                    <Row label={L.walletExpense}>{fmt(wallet.expense)}</Row>
                    <Row label={L.walletClosing} bold className="bg-primary/10">
                        {fmt(wallet.closing)}
                    </Row>
                </Table>
            </Panel>

            {afterWallet}

            {(report.accounts || []).length > 0 && (
                <Panel title={L.accountsSection}>
                    {report.accounts.map((a) => (
                        <div key={a.id} className="mb-2">
                            <Table>
                                <Row label={nameOf(a)} bold>
                                    <span className="inline-block w-3 h-3 rounded-full" style={{ background: a.color }}></span>
                                </Row>
                                <Row label={L.openingShort} indent>
                                    {fmt(a.opening)}
                                </Row>
                                {a.moneyIn !== 0 && (
                                    <Row label={L.accountMoneyIn} indent>
                                        {fmt(a.moneyIn)}
                                    </Row>
                                )}
                                {a.moneyOut !== 0 && (
                                    <Row label={L.accountMoneyOut} indent>
                                        {fmt(a.moneyOut)}
                                    </Row>
                                )}
                                {a.transferIn !== 0 && (
                                    <Row label={L.accountTransferIn} indent>
                                        {fmt(a.transferIn)}
                                    </Row>
                                )}
                                {a.transferOut !== 0 && (
                                    <Row label={L.accountTransferOut} indent>
                                        {fmt(a.transferOut)}
                                    </Row>
                                )}
                                <Row label={L.accountClosing} bold className="bg-primary/10">
                                    {fmt(a.closing)}
                                </Row>
                            </Table>
                        </div>
                    ))}
                </Panel>
            )}

            <Panel title={L.monthSummary}>
                <Table>
                    <Row label={L.totalExpense}>{fmt(report.expense)}</Row>
                    <Row label={L.savedLabel} bold className="bg-success/10">
                        <span className={report.saved < 0 ? "text-error" : ""}>{fmt(report.saved)}</span>
                    </Row>
                    <Row label={L.savingsRate}>{(report.savingsRate * 100).toFixed(1)}%</Row>
                    <Row label={L.surplusLabel} className={report.net >= 0 ? "" : "bg-error/10"}>
                        <span className={report.net < 0 ? "text-error" : ""}>{fmt(report.net)}</span>
                    </Row>
                    <Row label={L.totalMoney} bold>
                        {fmt(report.totalMoney)}
                    </Row>
                    {(report.loans.receivable !== 0 || report.loans.payable !== 0) && <Row label={L.netWorthLabel}>{fmt(report.netWorth)}</Row>}
                    <Row label={L.avgDaily}>{fmt(report.avgDaily)}</Row>
                </Table>
            </Panel>

            {(report.loanList.length > 0 || report.loans.receivable !== 0 || report.loans.payable !== 0) && (
                <Panel title={L.loans}>
                    <Table>
                        <Row label={L.loanGiven}>{fmt(report.loans.given)}</Row>
                        <Row label={L.loanBack}>{fmt(report.loans.receivedBack)}</Row>
                        <Row label={L.loanTaken}>{fmt(report.loans.borrowed)}</Row>
                        <Row label={L.loanRepaid}>{fmt(report.loans.repaid)}</Row>
                        <Row label={L.owedToMe} bold className="bg-success/10">
                            {fmt(report.loans.receivable)}
                        </Row>
                        <Row label={L.iOwe} bold className="bg-error/10">
                            {fmt(report.loans.payable)}
                        </Row>
                    </Table>
                </Panel>
            )}

            {report.focus.map((f) => (
                <Panel key={f.id} title={`${f.name} - ${L.focusSummary}`}>
                    <Table>
                        <Row label={L.total} bold className="bg-warning/10">
                            {fmt(f.total)}
                        </Row>
                        <Row label={L.entriesCount}>{fmt(f.count)}</Row>
                        <Row label={L.avgPerEntry}>{fmt(f.avg)}</Row>
                        <Row label={L.shareOfExpense}>{(f.pct * 100).toFixed(1)}%</Row>
                    </Table>
                </Panel>
            ))}

            <Panel title={L.categoryBreakdown}>
                <table className="xl-table">
                    <thead>
                        <tr>
                            <th>{L.category}</th>
                            <th>{L.amount}</th>
                            <th>%</th>
                        </tr>
                    </thead>
                    <tbody>
                        {report.categories.map((c) => (
                            <tr key={c.id} className={c.isActive ? "" : "opacity-60"}>
                                <td style={{ backgroundColor: `${c.color}33` }}>{c.name}</td>
                                <td className="xl-num">{fmt(c.amount)}</td>
                                <td className="xl-num">{(c.pct * 100).toFixed(1)}%</td>
                            </tr>
                        ))}
                        <tr className={report.uncategorized.amount ? "bg-error/20" : ""}>
                            <td>{L.uncategorized}</td>
                            <td className="xl-num">{fmt(report.uncategorized.amount)}</td>
                            <td className="xl-num">{(report.uncategorized.pct * 100).toFixed(1)}%</td>
                        </tr>
                    </tbody>
                    <tfoot>
                        <tr className="font-semibold bg-base-200">
                            <td>{L.total}</td>
                            <td className="xl-num">{fmt(report.expense)}</td>
                            <td className="xl-num">{report.expense ? "100.0%" : "0.0%"}</td>
                        </tr>
                    </tfoot>
                </table>
            </Panel>
        </div>
    );
};

export default SummaryPanel;
