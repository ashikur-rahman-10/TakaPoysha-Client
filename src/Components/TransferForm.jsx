import React, { useState } from "react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../services/api";
import useSite from "../Hooks/useSite";

// Move money between the Wallet, the Bank and the extra accounts (bKash ...). Not income, not expense.
const TransferForm = ({ dateKey, onSaved }) => {
    const { L, activeAccounts } = useSite();
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [amount, setAmount] = useState("");
    const [description, setDescription] = useState("");
    const [saving, setSaving] = useState(false);

    const places = [{ v: "wallet", n: L.wallet }, { v: "bank", n: L.bank }, ...activeAccounts.map((a) => ({ v: a._id, n: a.name }))];
    const isMain = (v) => v === "wallet" || v === "bank";

    const submit = async (e) => {
        e.preventDefault();
        if (!from || !to) return toast.error(L.chooseBoth);
        if (from === to) return toast.error(L.transferSame);
        if (isMain(from) && isMain(to)) return toast.error(L.transferMainOnly);
        const n = Number(amount);
        if (!Number.isFinite(n) || n === 0) return toast.error(L.amount);
        setSaving(true);
        try {
            await api.post("/entries/bulk", { type: "transfer", dateKey, rows: [{ fromAccount: from, toAccount: to, description: description.trim(), amount: n }] });
            toast.success(L.saved);
            setAmount("");
            setDescription("");
            if (onSaved) onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="form-control">
                <span className="label-text mb-1">{L.transferFrom}</span>
                <select className="select select-bordered select-sm" value={from} onChange={(e) => setFrom(e.target.value)}>
                    <option value=""></option>
                    {places.map((o) => (
                        <option key={o.v} value={o.v}>
                            {o.n}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-1">{L.transferTo}</span>
                <select className="select select-bordered select-sm" value={to} onChange={(e) => setTo(e.target.value)}>
                    <option value=""></option>
                    {places.map((o) => (
                        <option key={o.v} value={o.v}>
                            {o.n}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-1">{L.amount}</span>
                <input type="number" step="any" className="input input-bordered input-sm" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <label className="form-control">
                <span className="label-text mb-1">{L.note}</span>
                <input className="input input-bordered input-sm" value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div className="sm:col-span-2">
                <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={saving}>
                    {L.save}
                </button>
            </div>
        </form>
    );
};

export default TransferForm;
