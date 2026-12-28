import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaTrash } from "react-icons/fa";
import Panel from "../../Components/Panel";
import Modal from "../../Components/Modal";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import { confirmAction } from "../../utils/confirm";

// Family members, the money shared with them, and giving / returning money.
// action = { kind: "give" | "return", member, mine }   mine = true: my money comes back to me
const MoneyModal = ({ action, onClose, onSaved }) => {
    const { L, fmt, today, activeAccounts } = useSite();
    const [amount, setAmount] = useState("");
    const [dateKey, setDateKey] = useState(today);
    const [place, setPlace] = useState("wallet");
    const [note, setNote] = useState("");
    const [saving, setSaving] = useState(false);

    const isGive = action?.kind === "give";
    const limit = !action || isGive ? null : action.mine ? action.member.myMoneyWithThem : action.member.theirMoneyWithMe;

    useEffect(() => {
        if (!action) return;
        setAmount(limit ? String(limit) : "");
        setDateKey(today);
        setPlace("wallet");
        setNote("");
    }, [action]); // eslint-disable-line react-hooks/exhaustive-deps

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const body = { amount: Number(amount), dateKey, note };
            if (isGive) await api.post(`/family/${action.member.id}/give`, { ...body, from: place });
            else await api.post(`/family/${action.member.id}/return`, { ...body, mine: action.mine, to: place });
            toast.success(L.saved);
            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const title = !action ? "" : `${isGive ? L.familyGive : action.mine ? L.familyGotBack : L.familyReturn} - ${action.member.name}`;

    return (
        <Modal open={!!action} title={title} onClose={onClose}>
            <form onSubmit={submit} className="space-y-3">
                <label className="form-control">
                    <span className="label-text mb-1">{L.amount}</span>
                    <input type="number" step="any" min="0" inputMode="decimal" required className="input input-bordered input-sm" value={amount} onChange={(e) => setAmount(e.target.value)} />
                    {limit !== null && (
                        <span className="text-xs opacity-70 mt-1">
                            {L.familyLeft}: {fmt(limit)}
                        </span>
                    )}
                </label>
                <label className="form-control">
                    <span className="label-text mb-1">{L.date}</span>
                    <input type="date" required className="input input-bordered input-sm" value={dateKey} onChange={(e) => setDateKey(e.target.value)} />
                </label>
                {(isGive || action?.mine) && (
                    <label className="form-control">
                        <span className="label-text mb-1">{isGive ? L.familyFrom : L.familyTo}</span>
                        <select className="select select-bordered select-sm" value={place} onChange={(e) => setPlace(e.target.value)}>
                            <option value="wallet">{L.wallet}</option>
                            <option value="bank">{L.bank}</option>
                            {activeAccounts.map((a) => (
                                <option key={a._id} value={a._id}>
                                    {a.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="form-control">
                    <span className="label-text mb-1">{L.note}</span>
                    <input className="input input-bordered input-sm" maxLength={150} value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <button type="submit" className="btn btn-primary btn-sm w-full" disabled={saving}>
                    {L.save}
                </button>
            </form>
        </Modal>
    );
};

const FamilyPage = () => {
    const { L, fmt, fmtDate, reloadCatalog } = useSite();
    const [data, setData] = useState(null);
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [action, setAction] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await api.get("/family");
            setData(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const run = async (request, message) => {
        setBusy(true);
        try {
            await request();
            if (message) toast.success(message);
            await Promise.all([load(), reloadCatalog()]);
            return true;
        } catch (err) {
            toast.error(getErrorMessage(err));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const invite = async (e) => {
        e.preventDefault();
        if (await run(() => api.post("/family/invite", { email }), L.familyInviteSent)) setEmail("");
    };

    if (!data) {
        return (
            <div className="flex justify-center py-20">
                <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
        );
    }

    const kindName = (h) => (h.kind === "give" ? (h.mine ? L.familyGave : L.familyReceived) : h.kind === "spend" ? (h.mine ? L.familySpentMine : L.familySpentTheirs) : h.mine ? L.familyGotBack : L.familyReturned);

    return (
        <div className="max-w-4xl mx-auto space-y-3">
            <h1 className="text-xl font-semibold text-primary">{L.family}</h1>

            <Panel title={L.familyAdd} bodyClass="p-3">
                <form onSubmit={invite} className="flex flex-col sm:flex-row gap-2">
                    <input type="email" required className="input input-bordered input-sm flex-1" placeholder={L.familyEmail} value={email} onChange={(e) => setEmail(e.target.value)} />
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                        {L.familyInvite}
                    </button>
                </form>
                <p className="text-xs opacity-70 mt-2">{L.familyHelp}</p>
            </Panel>

            {data.invitesIn.map((i) => (
                <div key={i.id} className="alert bg-base-100 border border-primary/40 flex flex-wrap justify-between gap-2">
                    <span className="break-all">
                        {i.name} ({i.email}) {L.familyWantsYou}
                    </span>
                    <span className="flex gap-2">
                        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => api.post(`/family/${i.id}/accept`), L.saved)}>
                            {L.familyAccept}
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => api.delete(`/family/${i.id}`))}>
                            {L.familyDecline}
                        </button>
                    </span>
                </div>
            ))}

            {data.invitesOut.map((i) => (
                <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 bg-base-100 border border-base-300 rounded-box px-3 py-2 text-sm">
                    <span className="break-all">
                        {i.email} - {L.familyPending}
                    </span>
                    <button type="button" className="btn btn-ghost btn-xs" disabled={busy} onClick={() => run(() => api.delete(`/family/${i.id}`))}>
                        {L.cancel}
                    </button>
                </div>
            ))}

            <div className="grid gap-3 sm:grid-cols-2">
                {data.members.map((m) => (
                    <Panel key={m.id} title={m.name} bodyClass="p-3 space-y-3">
                        <div className="text-xs opacity-70 break-all">{m.email}</div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="border border-base-300 rounded-lg px-3 py-2">
                                <div className="text-xs opacity-70">{L.familyMineWithThem}</div>
                                <div className="text-xl font-bold break-words">{fmt(m.myMoneyWithThem)}</div>
                            </div>
                            <div className="border border-base-300 rounded-lg px-3 py-2">
                                <div className="text-xs opacity-70">{L.familyTheirsWithMe}</div>
                                <div className="text-xl font-bold break-words">{fmt(m.theirMoneyWithMe)}</div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => setAction({ kind: "give", member: m, mine: true })}>
                                {L.familyGive}
                            </button>
                            {m.myMoneyWithThem > 0 && (
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction({ kind: "return", member: m, mine: true })}>
                                    {L.familyGotBack}
                                </button>
                            )}
                            {m.theirMoneyWithMe > 0 && (
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction({ kind: "return", member: m, mine: false })}>
                                    {L.familyReturn}
                                </button>
                            )}
                            {m.myMoneyWithThem === 0 && m.theirMoneyWithMe === 0 && (
                                <button type="button" className="btn btn-ghost btn-sm text-error ml-auto" onClick={async () => (await confirmAction(L, L.familyRemoveConfirm)) && run(() => api.delete(`/family/${m.id}`))}>
                                    {L.remove}
                                </button>
                            )}
                        </div>
                    </Panel>
                ))}
            </div>

            {data.history.length > 0 && (
                <Panel title={L.familyHistory}>
                    <ul className="divide-y divide-base-300">
                        {data.history.map((h) => (
                            <li key={`${h.group}-${h.mine}`} className="flex items-center gap-2 px-3 py-2 text-sm">
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium break-words">
                                        {kindName(h)} {h.member && `- ${h.member}`}
                                    </div>
                                    <div className="text-xs opacity-70 break-words">
                                        {fmtDate(h.dateKey)} {h.description}
                                    </div>
                                </div>
                                <div className="font-semibold tabular-nums">{fmt(h.amount)}</div>
                                {h.kind === "spend" ? (
                                    <span className="w-8"></span>
                                ) : (
                                    <button type="button" className="btn btn-ghost btn-xs text-error" title={L.remove} onClick={async () => (await confirmAction(L, L.familyUndoConfirm)) && run(() => api.delete(`/family/actions/${h.group}`))}>
                                        <FaTrash></FaTrash>
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}

            <MoneyModal
                action={action}
                onClose={() => setAction(null)}
                onSaved={() => {
                    setAction(null);
                    load();
                    reloadCatalog();
                }}
            ></MoneyModal>
        </div>
    );
};

export default FamilyPage;
