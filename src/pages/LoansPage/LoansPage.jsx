import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";

const TYPE_LABEL = { lend: "loanGiven", repay_in: "loanBack", borrow: "loanTaken", repay_out: "loanRepaid" };
const SIGN = { lend: -1, repay_out: -1, repay_in: 1, borrow: 1 }; // effect on your wallet cash

// Who owes me, and whom do I owe. Click a person to see the history.
const LoansPage = () => {
    const { L, fmt, fmtDate } = useSite();
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await api.get("/loans");
            setData(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (!data) {
        return (
            <div className="flex justify-center py-20">
                <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
        );
    }

    return (
        <div className="space-y-3 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-primary mr-2">{L.loans}</h1>
                <Link to="/add" className="btn btn-primary btn-sm h-auto py-1 ml-auto">
                    {L.addLoanHint}
                </Link>
            </div>
            <p className="text-sm opacity-80">{L.loansIntro}</p>

            <div className="grid grid-cols-2 gap-2">
                <div className="bg-base-100 border border-base-300 rounded-box px-3 py-2">
                    <div className="text-[11px] opacity-70">{L.owedToMe}</div>
                    <div className="text-xl md:text-2xl font-bold text-success">{fmt(data.receivable)}</div>
                </div>
                <div className="bg-base-100 border border-base-300 rounded-box px-3 py-2">
                    <div className="text-[11px] opacity-70">{L.iOwe}</div>
                    <div className="text-xl md:text-2xl font-bold text-error">{fmt(data.payable)}</div>
                </div>
            </div>

            <div className="md:overflow-x-auto md:bg-base-100 md:border md:border-base-300 md:rounded-box">
                <table className="xl-table xl-cards md:min-w-[720px]">
                    <thead>
                        <tr>
                            <th>{L.person}</th>
                            <th>{L.loanGivenShort}</th>
                            <th>{L.loanBackShort}</th>
                            <th>{L.loanTakenShort}</th>
                            <th>{L.loanRepaidShort}</th>
                            <th>{L.balanceCol}</th>
                            <th>{L.lastDate}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.people.length === 0 && (
                            <tr>
                                <td colSpan={7} className="text-center py-6 opacity-60">
                                    {L.noData}
                                </td>
                            </tr>
                        )}
                        {data.people.map((p) => (
                            <React.Fragment key={p.key}>
                                <tr className="cursor-pointer max-md:!bg-base-100" onClick={() => setOpen(open === p.key ? null : p.key)}>
                                    <td className="card-full font-semibold max-md:text-base">{p.person}</td>
                                    <td data-label={L.loanGivenShort} className="xl-num">{p.lend ? fmt(p.lend) : "-"}</td>
                                    <td data-label={L.loanBackShort} className="xl-num">{p.repay_in ? fmt(p.repay_in) : "-"}</td>
                                    <td data-label={L.loanTakenShort} className="xl-num">{p.borrow ? fmt(p.borrow) : "-"}</td>
                                    <td data-label={L.loanRepaidShort} className="xl-num">{p.repay_out ? fmt(p.repay_out) : "-"}</td>
                                    <td data-label={L.balanceCol} className="xl-num">
                                        <span className={`font-semibold ${p.balance > 0 ? "text-success" : p.balance < 0 ? "text-error" : ""}`}>{fmt(Math.abs(p.balance))}</span>{" "}
                                        <span className="text-xs opacity-70">{p.balance > 0 ? L.theyOweMe : p.balance < 0 ? L.iOweThem : L.settled}</span>
                                    </td>
                                    <td data-label={L.lastDate} className="whitespace-nowrap">{fmtDate(p.lastDate)}</td>
                                </tr>
                                {open === p.key && (
                                    <tr>
                                        <td colSpan={7} className="bg-base-200">
                                            <div className="text-xs font-semibold mb-1">
                                                {L.history} - {p.person}
                                            </div>
                                            {p.items.map((it) => (
                                                <div key={it._id} className="flex justify-between gap-2 text-xs py-1 md:py-0.5 border-b border-base-300 last:border-0">
                                                    <span>
                                                        {fmtDate(it.dateKey)} - {L[TYPE_LABEL[it.type]]}
                                                        {it.description ? ` (${it.description})` : ""}
                                                    </span>
                                                    <span className="xl-num shrink-0">{SIGN[it.type] > 0 ? "+" : "-"}{fmt(it.amount)}</span>
                                                </div>
                                            ))}
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default LoansPage;
