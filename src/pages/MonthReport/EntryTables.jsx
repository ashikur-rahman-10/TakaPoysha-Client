import React, { useEffect, useState } from "react";
import { FaEdit, FaRedo } from "react-icons/fa";
import Panel from "../../Components/Panel";
import useSite from "../../Hooks/useSite";

const TITLE = { expense: "expensesTable", income: "incomeTable", withdrawal: "withdrawals", inflow: "otherCashIn", loan: "loans" };
const LOAN_LABEL = { lend: "loanGiven", repay_in: "loanBack", borrow: "loanTaken", repay_out: "loanRepaid" };
const LOAN_SIGN = { lend: -1, repay_out: -1, repay_in: 1, borrow: 1 };

// A cell you can type in. It saves when you leave the cell (Tab / click away) or press Enter; Escape cancels.
// onCommit(value) must return true when saved. If it fails, the old value comes back.
const EditCell = ({ value, onCommit, type = "text", className = "", label }) => {
    const [text, setText] = useState(value ?? "");
    useEffect(() => setText(value ?? ""), [value]);

    const commit = async () => {
        if (String(text) === String(value ?? "")) return;
        if (type === "date" && !text) return setText(value ?? "");
        if (type === "number" && (text === "" || Number.isNaN(Number(text)) || Number(text) === 0)) return setText(value ?? "");
        const ok = await onCommit(type === "number" ? Number(text) : text);
        if (!ok) setText(value ?? "");
    };

    return (
        <input
            className={`xl-input ${className}`}
            type={type}
            step={type === "number" ? "any" : undefined}
            aria-label={label}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") {
                    setText(value ?? "");
                    e.currentTarget.blur();
                }
            }}
        />
    );
};

// Entries of one type for the month, Excel-like. Click a cell to change it right here.
// type = "expense" | "income" | "withdrawal" (bank -> wallet) | "inflow" (other cash in) | "loan"
const EntryTables = ({ type, rows, total, onEdit, onPatch }) => {
    const { L, categoryById, sourceById, activeCategories, incomeSources, inflowSources, fmt, settings } = useSite();
    const isExpense = type === "expense";
    const isLoanTable = type === "loan"; // every loan entry of the month: type + person
    const hasRef = type !== "withdrawal" && !isLoanTable;
    const cols = isLoanTable ? 6 : hasRef ? 5 : 4;
    const options = isExpense ? activeCategories : type === "income" ? incomeSources : inflowSources;
    const showTags = !!settings?.extraFields?.tags;
    const showPayment = !!settings?.extraFields?.paymentMethod;

    const refSelect = (e) => {
        const key = isExpense ? "categoryId" : "sourceId";
        const current = (isExpense ? categoryById : sourceById)[e[key]];
        const list = current && !options.some((o) => o._id === current._id) ? [...options, current] : options; // keep an archived item selectable
        return (
            <select className="xl-input" aria-label={isExpense ? L.category : L.source} value={e[key] || ""} onChange={(ev) => ev.target.value && onPatch(e._id, { [key]: ev.target.value })}>
                {!e[key] && <option value="">-</option>}
                {list.map((o) => (
                    <option key={o._id} value={o._id}>
                        {o.name}
                    </option>
                ))}
            </select>
        );
    };

    return (
        <Panel title={L[TITLE[type]]} className="min-w-0">
          <div className="max-md:p-2 overflow-y-auto md:overflow-x-auto max-h-[70dvh] lg:max-h-[3000px] print:max-h-none print:overflow-visible">
                <table className="xl-table xl-cards">
                    <thead className="sticky top-0 z-10">
                        <tr>
                            <th>{L.date}</th>
                            {isLoanTable && <th>{L.type}</th>}
                            {isLoanTable && <th>{L.person}</th>}
                            {hasRef && <th>{isExpense ? L.category : L.source}</th>}
                            <th>{isExpense ? L.description : L.note}</th>
                            <th>{L.amount}</th>
                            <th className="w-8 print:hidden"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={cols} className="text-center py-4 opacity-60">
                                    {L.noData}
                                </td>
                            </tr>
                        )}
                        {rows.map((e) => {
                            const ref = isExpense ? categoryById[e.categoryId] : sourceById[e.sourceId];
                            const extra = [showTags && e.tags?.length ? e.tags.map((t) => `#${t}`).join(" ") : "", showPayment ? e.paymentMethod : ""].filter(Boolean).join(" · ");
                            return (
                                <tr key={e._id}>
                                    <td data-label={L.date} className="whitespace-nowrap md:min-w-[8.5rem] max-md:-order-2">
                                        <EditCell type="date" value={e.dateKey} label={L.date} onCommit={(v) => onPatch(e._id, { dateKey: v })}></EditCell>
                                    </td>
                                    {isLoanTable && <td data-label={L.type} className="md:whitespace-nowrap">{L[LOAN_LABEL[e.type]]}</td>}
                                    {isLoanTable && <td data-label={L.person} className="card-full">{e.person}</td>}
                                    {hasRef && <td data-label={isExpense ? L.category : L.source} className="card-full" style={{ backgroundColor: ref ? `${ref.color}33` : undefined }}>{refSelect(e)}</td>}
                                    <td data-label={isExpense ? L.description : L.note} className="card-full">
                                        <div className="flex items-center gap-1">
                                            {e.recurringId && <FaRedo className="shrink-0 opacity-50 text-[10px]" title={L.autoBadge}></FaRedo>}
                                            <EditCell value={e.description} label={isExpense ? L.description : L.note} onCommit={(v) => onPatch(e._id, { description: v })}></EditCell>
                                        </div>
                                        {extra && <div className="text-[11px] opacity-70 px-1">{extra}</div>}
                                    </td>
                                    <td data-label={L.amount} className="xl-num md:min-w-[6rem] max-md:-order-1">
                                        <div className="flex items-center justify-end">
                                            {isLoanTable && <span className="opacity-70">{LOAN_SIGN[e.type] > 0 ? "+" : "-"}</span>}
                                            <EditCell type="number" className="xl-num" value={e.amount} label={L.amount} onCommit={(v) => onPatch(e._id, { amount: v })}></EditCell>
                                        </div>
                                    </td>
                                    <td className="card-full text-right md:text-center print:hidden">
                                        <button type="button" className="btn btn-ghost btn-xs" title={L.edit} onClick={() => onEdit(e)}>
                                            <FaEdit></FaEdit>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    {!isLoanTable && (
                        <tfoot className="">
                            <tr className="font-semibold bg-base-200">
                                <td colSpan={hasRef ? 3 : 2} className="max-md:!hidden text-right">
                                    {L.total}
                                </td>
                                <td data-label={L.total} className="card-full xl-num">{fmt(total)}</td>
                                <td className="print:hidden"></td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
            <div className="px-2 py-1 text-[11px] opacity-60 print:hidden">{L.clickToEdit}</div>
        </Panel>
    );
};

export default EntryTables;
