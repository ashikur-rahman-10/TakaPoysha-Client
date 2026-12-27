import React from "react";
import { Link } from "react-router-dom";
import useSite from "../Hooks/useSite";

// Money in every place (Bank, Wallet, bKash and other accounts) at the end of the selected period
const AccountBalances = ({ data, onOpen }) => {
    const { L, fmt, nameOf } = useSite();
    // an archived account is listed only while it still holds money
    const accounts = (data.accounts || []).filter((a) => a.isActive !== false || a.closing !== 0);

    const boxes = [
        { id: "bank", name: L.bankShort, value: data.closing.bank, statement: { kind: "bank" } },
        { id: "wallet", name: L.walletShort, value: data.closing.wallet, statement: { kind: "wallet" } },
        ...accounts.map((a) => ({ id: a.id, name: nameOf(a), value: a.closing, color: a.color, statement: { kind: "account", accountId: a.id } })),
    ];

    return (
        <section className="bg-base-100 border border-base-300 rounded-box overflow-hidden">
            <div className="flex flex-wrap justify-between gap-x-3 bg-primary text-primary-content px-3 py-1 font-semibold">
                <span>{L.accountBalances}</span>
                <span>
                    {L.wTotalMoney}: {fmt(data.closing.total)}
                </span>
            </div>
            {accounts.length === 0 && (
                <div className="px-3 pt-2 text-xs opacity-70 print:hidden">
                    {L.addAccountHint}{" "}
                    <Link to="/settings" className="link link-primary">
                        {L.accountsTab}
                    </Link>
                </div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-2 p-2">
                {boxes.map((b) => (
                    <button
                        type="button"
                        key={b.id}
                        title={L.statementHint}
                        onClick={() => onOpen({ ...b.statement, title: b.name })}
                        className="border border-base-300 rounded-lg px-3 py-2 min-w-0 text-left cursor-pointer hover:bg-base-200 transition-colors"
                    >
                        <div className="flex items-center gap-1.5 text-xs opacity-70 break-words">
                            {b.color && <span className="shrink-0 w-2.5 h-2.5 rounded-full" style={{ background: b.color }}></span>}
                            {b.name}
                        </div>
                        <div className={`text-lg sm:text-xl font-bold break-words ${b.value < 0 ? "text-error" : ""}`}>{fmt(b.value)}</div>
                    </button>
                ))}
            </div>
        </section>
    );
};

export default AccountBalances;
