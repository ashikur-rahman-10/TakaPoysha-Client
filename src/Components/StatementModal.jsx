import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api, { getErrorMessage } from "../services/api";
import useSite from "../Hooks/useSite";
import { monthLong } from "../utils/dates";
import { localizeList } from "../utils/localize";

// Month-wise statement behind a dashboard box.
// Some boxes need entries (income, other cash in, withdrawals, expense, a focus category): these are loaded from the server.
// The others (savings, net cash flow, bank, wallet, total money ...) are built from the month numbers already on the screen.
const SERVER_KINDS = ["income", "inflow", "withdrawal", "expense", "focus", "loan", "account"];
const LOAN_LABEL = { lend: "loanGiven", repay_in: "loanBack", borrow: "loanTaken", repay_out: "loanRepaid" };
const LOAN_SIGN = { lend: -1, repay_out: -1, repay_in: 1, borrow: 1 }; // effect on your wallet cash

const Cell = ({ children, bold = false, className = "" }) => <td className={`xl-num ${bold ? "font-semibold" : ""} ${className}`}>{children}</td>;

const StatementModal = ({ statement, data, onClose }) => {
    const { L, lang, fmt, fmtDate, categoryById, nameOf } = useSite();
    const [server, setServer] = useState(null);
    const [loading, setLoading] = useState(false);
    const [showDates, setShowDates] = useState(false);

    const kind = statement?.kind;
    const isServer = SERVER_KINDS.includes(kind);

    useEffect(() => {
        if (!statement || !isServer) {
            setServer(null);
            return;
        }
        setShowDates(kind !== "income" && kind !== "expense"); // dates on for other cash in, withdrawals, focus, loans
        setLoading(true);
        const params = { fromMonth: data.fromMonth, toMonth: data.toMonth, kind };
        if (statement.categoryId) params.categoryId = statement.categoryId;
        if (statement.accountId) params.accountId = statement.accountId;
        setServer(null); // never show the previous statement under the new title
        api.get("/reports/statement", { params })
            .then((res) => setServer(res.data.data))
            .catch((err) => toast.error(getErrorMessage(err)))
            .finally(() => setLoading(false));
    }, [statement, isServer, kind, data.fromMonth, data.toMonth]);

    // month blocks coming from the server (groups can be filtered, e.g. only "family" sources)
    const blocks = useMemo(() => {
        if (!server || !statement || server.kind !== kind || kind === "account") return []; // the window is closed: nothing to show (this used to crash the page)
        return server.months.map((m) => {
            let groups = localizeList(m.groups, lang).filter((g) => !statement.group || g.group === statement.group);
            if (kind === "loan") {
                // signed: money you lent or paid back is minus, money that came back or that you borrowed is plus
                groups = groups.map((g) => {
                    const items = g.items.map((it) => ({ ...it, signed: LOAN_SIGN[it.type] * it.amount }));
                    return { ...g, items, total: items.reduce((x, it) => x + it.signed, 0) };
                });
            }
            return { ...m, groups, total: groups.reduce((x, g) => x + g.total, 0) };
        });
    }, [server, lang, statement, kind]);
    const grandTotal = blocks.reduce((s, m) => s + m.total, 0);

    const months = data.months;
    const t = data.totals;
    const rate = (n) => `${(n * 100).toFixed(1)}%`;
    const neg = (n) => (n < 0 ? "text-error" : "");

    // ---- tables built from numbers already loaded
    const derived = () => {
        const loanNet = (m) => m.loanIn - m.loanOut;
        const sumOf = (fn) => months.reduce((x, m) => x + fn(m), 0);
        const tables = {
            saved: {
                head: [L.income, L.withdrawShort, L.bankExpenseShort, L.savedShort, L.savingsRate],
                row: (m) => [fmt(m.income), fmt(m.withdrawals), fmt(m.expenseBank || 0), <span className={neg(m.saved)}>{fmt(m.saved)}</span>, rate(m.savingsRate)],
                foot: [fmt(t.income), fmt(t.withdrawals), fmt(sumOf((m) => m.expenseBank || 0)), <span className={neg(t.saved)}>{fmt(t.saved)}</span>, rate(t.savingsRate)],
                note: L.savedNote,
            },
            surplus: {
                head: [L.income, L.expense, L.surplusShort],
                row: (m) => [fmt(m.income), fmt(m.expense), <span className={neg(m.net)}>{fmt(m.net)}</span>],
                foot: [fmt(t.income), fmt(t.expense), <span className={neg(t.net)}>{fmt(t.net)}</span>],
                note: L.surplusNote,
            },
            totalMoney: {
                head: [L.openingShort, L.income, L.inflowShort, L.loansNetShort, L.expense, L.adjustmentShort, L.closingShort],
                row: (m) => [fmt(m.bankOpening + m.walletOpening), fmt(m.income), fmt(m.inflow), fmt(loanNet(m)), fmt(m.expense), fmt(m.adjustment), fmt(m.totalMoney)],
                foot: [fmt(months[0].bankOpening + months[0].walletOpening), fmt(t.income), fmt(t.inflow), fmt(sumOf(loanNet)), fmt(t.expense), fmt(t.adjustment), fmt(data.closing.total)],
                note: L.totalMoneyNote,
            },
            bank: {
                head: [L.openingShort, L.bankIncomeCol, L.bankOtherCol, L.transfersShort, L.withdrawShort, L.bankExpenseShort, L.closingShort],
                row: (m) => [fmt(m.bankOpening), fmt(m.incomeToBank), fmt(m.inflowToBank + m.deposits), fmt(m.tBank), fmt(m.withdrawals), fmt(m.expenseBank || 0), <span className={neg(m.bankClosing)}>{fmt(m.bankClosing)}</span>],
                foot: [fmt(months[0].bankOpening), fmt(sumOf((m) => m.incomeToBank)), fmt(sumOf((m) => m.inflowToBank + m.deposits)), fmt(sumOf((m) => m.tBank)), fmt(t.withdrawals), fmt(sumOf((m) => m.expenseBank || 0)), fmt(data.closing.bank)],
            },
            wallet: {
                head: [L.openingShort, L.withdrawShort, L.inflowShort, L.walletIncomeCol, L.loanIn, L.loanOut, L.adjustmentShort, L.expense, L.depositShort, L.transfersShort, L.closingShort],
                row: (m) => [fmt(m.walletOpening), fmt(m.withdrawals), fmt(m.inflow - m.inflowToBank - m.inflowAcct), fmt(m.incomeToWallet), fmt(m.loanIn - m.loanInAcct), fmt(m.loanOut - m.loanOutAcct), fmt(m.adjustment), fmt(m.expense - m.expenseAcct - (m.expenseBank || 0)), fmt(m.deposits), fmt(m.tWallet), fmt(m.walletClosing)],
                foot: [fmt(months[0].walletOpening), fmt(t.withdrawals), fmt(t.inflow - sumOf((m) => m.inflowToBank + m.inflowAcct)), fmt(sumOf((m) => m.incomeToWallet)), fmt(sumOf((m) => m.loanIn - m.loanInAcct)), fmt(sumOf((m) => m.loanOut - m.loanOutAcct)), fmt(t.adjustment), fmt(t.expense - sumOf((m) => m.expenseAcct + (m.expenseBank || 0))), fmt(t.deposits), fmt(sumOf((m) => m.tWallet)), fmt(data.closing.wallet)],
            },
            avgMonthly: {
                head: [L.expense, L.avgDayShort],
                row: (m) => [fmt(m.expense), fmt(m.avgDaily)],
                foot: [fmt(t.expense), fmt(t.avgMonthlyExpense)],
            },
            checks: {
                head: [L.checkNoCategory, L.checkNoSource, L.bankNegative, "Status"],
                row: (m) => [fmt(m.noCategory), fmt(m.noSource), m.bankClosing < 0 ? L.yes : L.no, m.checksOk ? L.allOk : L.needsCheck],
                foot: null,
            },
        };
        tables.savingsRate = tables.saved;
        return tables[kind];
    };

    const renderDerived = () => {
        const cfg = derived();
        if (!cfg) return null;
        return (
            <>
                <div className="overflow-x-auto">
                    <table className="xl-table xl-sticky">
                        <thead>
                            <tr>
                                <th>{L.monthCol}</th>
                                {cfg.head.map((h, i) => (
                                    <th key={i}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {months.map((m) => (
                                <tr key={m.monthKey}>
                                    <td className="font-semibold whitespace-nowrap">{monthLong(m.monthKey, lang)}</td>
                                    {cfg.row(m).map((v, i) => (
                                        <Cell key={i}>{v}</Cell>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                        {cfg.foot && (
                            <tfoot>
                                <tr className="bg-base-200 font-semibold">
                                    <td>{L.total}</td>
                                    {cfg.foot.map((v, i) => (
                                        <Cell key={i} bold>
                                            {v}
                                        </Cell>
                                    ))}
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
                {cfg.note && <p className="text-xs opacity-70 mt-2">{cfg.note}</p>}
            </>
        );
    };

    // ---- month blocks: "January: Salary - 19650 ... Total"
    //   income / other cash in : one line per source (dates under it when "Show dates" is on)
    //   withdrawal             : every withdrawal with its date
    //   focus category         : every entry with its date
    //   expense                : month total only; "By category" adds one line per category
    const showGroupRows = kind === "income" || kind === "inflow" || kind === "loan" || (kind === "expense" && showDates);
    const showItems = kind === "withdrawal" || ((kind === "income" || kind === "inflow" || kind === "focus" || kind === "loan") && showDates);

    // one extra account: every entry that moved it, month by month, newest month first
    const renderAccount = () => {
        if (loading || !server || server.kind !== "account") {
            return (
                <div className="flex justify-center py-10">
                    <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
            );
        }
        const signed = (n) => `${n > 0 ? "+" : n < 0 ? "-" : ""}${fmt(Math.abs(n))}`;
        return (
            <>
                {[...server.months]
                    .reverse()
                    .filter((m) => m.items.length > 0) // months with no movement would only repeat the balance
                    .map((m) => (
                    <section key={m.monthKey} className="border border-base-300 rounded-box overflow-hidden mb-3">
                        <div className="bg-base-200 px-3 py-1 font-semibold flex justify-between gap-2">
                            <span>{monthLong(m.monthKey, lang)}</span>
                            <span className={`xl-num ${neg(m.closing)}`}>
                                {L.closingShort}: {fmt(m.closing)}
                            </span>
                        </div>
                        <table className="w-full text-[13px]">
                            <tbody>
                                <tr className="opacity-70">
                                    <td className="px-3 py-0.5">{L.openingShort}</td>
                                    <td className="px-3 py-0.5 xl-num">{fmt(m.opening)}</td>
                                </tr>
                                {m.items.map((it) => {
                                    const category = categoryById[it.categoryId];
                                    return (
                                        <tr key={it._id} className="border-t border-base-300">
                                            <td className="px-3 py-1 break-words">{[fmtDate(it.dateKey), category && nameOf(category), it.description].filter(Boolean).join(" - ")}</td>
                                            <td className={`px-3 py-1 xl-num font-semibold ${neg(it.signed)}`}>{signed(it.signed)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </section>
                ))}
                <div className="bg-primary text-primary-content px-3 py-2 rounded-box font-semibold flex justify-between">
                    <span>{L.closingShort}</span>
                    <span className="xl-num">{fmt(server.closing)}</span>
                </div>
            </>
        );
    };

    const renderBlocks = () => (
        <>
            {kind !== "withdrawal" && (
                <label className="label cursor-pointer gap-2 py-0 w-fit mb-2">
                    <input type="checkbox" className="checkbox checkbox-sm" checked={showDates} onChange={(e) => setShowDates(e.target.checked)} />
                    <span className="label-text">{kind === "expense" ? L.showCategories : L.showDates}</span>
                </label>
            )}
            {loading && (
                <div className="flex justify-center py-10">
                    <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
            )}
            {!loading &&
                blocks.map((m) => {
                    const rows = [];
                    m.groups.forEach((g) => {
                        if (showGroupRows) {
                            rows.push(
                                <tr key={`g-${g.id || "none"}`} className="border-t border-base-300">
                                    <td className="px-3 py-1" style={{ backgroundColor: `${g.color}22` }}>
                                        {g.name}
                                        {kind === "expense" && <span className="opacity-60"> ({g.count})</span>}
                                    </td>
                                    <td className="px-3 py-1 xl-num font-semibold">{fmt(g.total)}</td>
                                </tr>
                            );
                        }
                        if (showItems) {
                            g.items.forEach((it) =>
                                rows.push(
                                    <tr key={it._id} className="text-xs opacity-90">
                                        <td className={`${showGroupRows ? "pl-8" : "pl-3"} pr-3 py-0.5`}>
                                            {fmtDate(it.dateKey)}
                                            {kind === "loan" ? ` - ${L[LOAN_LABEL[it.type]]}` : ""}
                                            {it.description ? ` - ${it.description}` : ""}
                                        </td>
                                        <td className="px-3 py-0.5 xl-num">{kind === "loan" ? `${it.signed > 0 ? "+" : "-"}${fmt(Math.abs(it.signed))}` : fmt(it.amount)}</td>
                                    </tr>
                                )
                            );
                        }
                    });

                    return (
                        <section key={m.monthKey} className="border border-base-300 rounded-box overflow-hidden mb-3">
                            <div className="bg-base-200 px-3 py-1 font-semibold flex justify-between">
                                <span>{monthLong(m.monthKey, lang)}</span>
                                <span className="xl-num">{m.groups.length === 0 ? "-" : fmt(m.total)}</span>
                            </div>
                            {rows.length > 0 && (
                                <table className="w-full text-[13px]">
                                    <tbody>{rows}</tbody>
                                </table>
                            )}
                        </section>
                    );
                })}
            {!loading && (
                <div className="bg-primary text-primary-content px-3 py-2 rounded-box font-semibold flex justify-between">
                    <span>{L.total}</span>
                    <span className="xl-num">{fmt(grandTotal)}</span>
                </div>
            )}
            {!loading && kind === "loan" && <p className="text-xs opacity-70 mt-2">{L.loanStatementNote}</p>}
        </>
    );

    return (
        <Modal open={!!statement} title={statement ? `${statement.title} - ${data.fromMonth} / ${data.toMonth}` : ""} onClose={onClose} wide>
            <div className="max-h-[60dvh] sm:max-h-[70vh] overflow-y-auto pr-1">{statement && (kind === "account" ? renderAccount() : isServer ? renderBlocks() : renderDerived())}</div>
            <div className="modal-action">
                <button type="button" className="btn btn-sm" onClick={onClose}>
                    {L.close}
                </button>
            </div>
        </Modal>
    );
};

export default StatementModal;
