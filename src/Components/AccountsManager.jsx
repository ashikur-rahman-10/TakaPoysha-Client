import React, { useState } from "react";
import { FaPlus } from "react-icons/fa";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../services/api";
import useSite from "../Hooks/useSite";
import Modal from "./Modal";
import { confirmAction } from "../utils/confirm";

const KINDS = ["mobile", "bank", "cash", "card", "other"];
const KIND_LABEL = { mobile: "accKindMobile", bank: "accKindBank", cash: "accKindCash", card: "accKindCard", other: "accKindOther" };
const emptyForm = { nameEn: "", nameBn: "", kind: "mobile", color: "#2E75B6", openingBalance: "0", isActive: true };

// Extra accounts (bKash, Nagad, a second bank, a card ...). The main Wallet and Bank stay as they are.
const AccountsManager = () => {
    const { L, accounts, reloadCatalog, fmt } = useSite();
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [showArchived, setShowArchived] = useState(false);

    const rawName = (a, lang) => a.names?.[lang] || "";
    const openForm = (item) => {
        setEditing(item);
        setForm(
            item
                ? { nameEn: rawName(item, "en") || item.name, nameBn: rawName(item, "bn"), kind: item.kind || "other", color: item.color || "#7F7F7F", openingBalance: String(item.openingBalance || 0), isActive: item.isActive !== false }
                : emptyForm
        );
        setOpen(true);
    };

    const save = async (e) => {
        e.preventDefault();
        const nameEn = form.nameEn.trim();
        const nameBn = form.nameBn.trim();
        if (!nameEn && !nameBn) return toast.error(L.nameHelp);
        const opening = Number(form.openingBalance);
        if (!Number.isFinite(opening)) return toast.error(L.amountInvalid || "Invalid amount");
        const body = { names: { en: nameEn, bn: nameBn }, kind: form.kind, color: form.color, openingBalance: opening, isActive: form.isActive };
        setSaving(true);
        try {
            if (editing) await api.patch(`/accounts/${editing._id}`, body);
            else await api.post("/accounts", body);
            await reloadCatalog();
            setOpen(false);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const remove = async (item) => {
        if (!(await confirmAction(L, L.accountDeleteConfirm))) return;
        try {
            const res = await api.delete(`/accounts/${item._id}`);
            if (res.data.data.archived) toast(L.accountArchived);
            await reloadCatalog();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const list = accounts.filter((a) => a.kind !== "family" && (showArchived || a.isActive));

    return (
        <div className="space-y-3">
            <p className="text-sm opacity-80">{L.accountsHelp}</p>
            <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-primary btn-sm gap-1" onClick={() => openForm(null)}>
                    <FaPlus></FaPlus> {L.addAccount}
                </button>
                <label className="label cursor-pointer gap-2 ml-auto">
                    <span className="label-text">{L.showArchived}</span>
                    <input type="checkbox" className="checkbox checkbox-sm" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
                </label>
            </div>

            <div className="md:overflow-x-auto">
                <table className="xl-table xl-cards md:min-w-[480px]">
                    <thead>
                        <tr>
                            <th>{L.name}</th>
                            <th>{L.type}</th>
                            <th>{L.openingBalance}</th>
                            <th className="w-32"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.length === 0 && (
                            <tr>
                                <td colSpan={4} className="text-center opacity-70">
                                    {L.noData}
                                </td>
                            </tr>
                        )}
                        {list.map((a) => (
                            <tr key={a._id} className={a.isActive ? "" : "opacity-50"}>
                                <td className="card-full font-semibold md:font-normal">
                                    <span className="inline-block w-3 h-3 rounded-full mr-2 align-middle" style={{ background: a.color }}></span>
                                    {a.name}
                                </td>
                                <td data-label={L.type}>{L[KIND_LABEL[a.kind]] || a.kind}</td>
                                <td data-label={L.openingBalance} className="xl-num">{fmt(a.openingBalance)}</td>
                                <td className="card-full whitespace-nowrap text-right md:text-center">
                                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => openForm(a)}>
                                        {L.edit}
                                    </button>
                                    <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => remove(a)}>
                                        {L.delete}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal open={open} title={editing ? L.editAccount : L.addAccount} onClose={() => setOpen(false)}>
                <form onSubmit={save} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="form-control">
                            <span className="label-text mb-1">{L.nameEn}</span>
                            <input className="input input-bordered input-sm" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} placeholder="bKash" />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.nameBn}</span>
                            <input className="input input-bordered input-sm" value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} placeholder="বিকাশ" />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.type}</span>
                            <select className="select select-bordered select-sm" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                                {KINDS.map((k) => (
                                    <option key={k} value={k}>
                                        {L[KIND_LABEL[k]]}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.color}</span>
                            <input type="color" className="input input-bordered input-sm p-1 h-9 w-full" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
                        </label>
                        <label className="form-control sm:col-span-2">
                            <span className="label-text mb-1">{L.openingBalance}</span>
                            <input type="number" step="any" className="input input-bordered input-sm" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} />
                            <span className="label-text-alt opacity-70 mt-1">{L.accountOpeningHelp}</span>
                        </label>
                    </div>
                    <label className="label cursor-pointer justify-start gap-3">
                        <input type="checkbox" className="checkbox checkbox-sm" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                        <span className="label-text">{L.active}</span>
                    </label>
                    <div className="modal-action">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
                            {L.cancel}
                        </button>
                        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                            {L.save}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default AccountsManager;
