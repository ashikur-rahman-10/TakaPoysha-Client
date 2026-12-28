import React, { useState } from "react";
import EntryForm from "../../Components/EntryForm";
import TransferForm from "../../Components/TransferForm";
import useSite from "../../Hooks/useSite";

const TABS = [
    { type: "expense", label: "expense" },
    { type: "income", label: "income" },
    { type: "withdrawal", label: "withdrawal" },
    { type: "deposit", label: "deposit" },
    { type: "inflow", label: "otherCashIn" },
    { type: "loan", label: "loan" },
];
const LOAN_KINDS = [
    { type: "lend", label: "loanGiven" },
    { type: "repay_in", label: "loanBack" },
    { type: "borrow", label: "loanTaken" },
    { type: "repay_out", label: "loanRepaid" },
];

const EntryPage = () => {
    const { L, today, settings, multiWallet, activeAccounts } = useSite();
    const tabs = multiWallet && activeAccounts.length > 0 ? [...TABS, { type: "transfer", label: "transfer" }] : TABS;
    const [type, setType] = useState("expense");
    const [loanType, setLoanType] = useState("lend");
    const formType = type === "loan" ? loanType : type;
    const [dateKey, setDateKey] = useState(today); // by default today's date, can be changed

    const onSaved = () => {
        if (!settings?.entryForm?.keepDate) setDateKey(today);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-3">
            <div className="flex flex-wrap items-end gap-3">
                <label className="form-control">
                    <span className="label-text mb-1">{L.entryDate}</span>
                    <input type="date" className="input input-bordered input-sm" value={dateKey} onChange={(e) => setDateKey(e.target.value || today)} />
                </label>
                {dateKey !== today && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDateKey(today)}>
                        {L.today}
                    </button>
                )}
                <div role="tablist" className="tabs tabs-boxed bg-base-100 flex flex-nowrap overflow-x-auto gap-1 w-full min-w-0 sm:flex-wrap sm:w-auto sm:ml-auto">
                    {tabs.map((t) => (
                        <button key={t.type} type="button" role="tab" className={`tab h-auto min-h-9 shrink-0 whitespace-nowrap py-1 ${type === t.type ? "tab-active" : ""}`} onClick={() => setType(t.type)}>
                            {L[t.label]}
                        </button>
                    ))}
                </div>
            </div>

            {type === "withdrawal" && <div className="text-sm opacity-80 px-1">{L.withdrawalHelp}</div>}
            {type === "transfer" && <div className="text-sm opacity-80 px-1">{L.transferHelp}</div>}
            {type === "deposit" && <div className="text-sm opacity-80 px-1">{L.depositHelp}</div>}
            {type === "inflow" && <div className="text-sm opacity-80 px-1">{L.otherCashInHelp}</div>}
            {type === "loan" && (
                <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap">
                        {LOAN_KINDS.map((k) => (
                            <button key={k.type} type="button" className={`btn btn-sm h-auto py-1 ${loanType === k.type ? "btn-primary" : "btn-outline"}`} onClick={() => setLoanType(k.type)}>
                                {L[k.label]}
                            </button>
                        ))}
                    </div>
                    <div className="text-sm opacity-80 px-1">{L.loanTypeHelp}</div>
                </div>
            )}

            <div className="bg-base-100 border border-base-300 rounded-box p-3">
                {type === "transfer" ? (
                    <TransferForm dateKey={dateKey} onSaved={onSaved}></TransferForm>
                ) : (
                    <EntryForm key={formType} type={formType} dateKey={dateKey} onSaved={onSaved}></EntryForm>
                )}
            </div>
        </div>
    );
};

export default EntryPage;
