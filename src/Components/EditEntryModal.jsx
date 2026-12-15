import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Modal from "./Modal";
import EntryHistory from "./EntryHistory";
import api, { getErrorMessage } from "../services/api";
import useSite from "../Hooks/useSite";

const LOAN_TYPES = ["lend", "repay_in", "borrow", "repay_out"];
// An entry can change its type inside its group: money out of the wallet, or money into the wallet.
// Example: an "Other cash in" entry that was really a loan paid back to you becomes "Loan received back".
const OUT_GROUP = ["expense", "deposit", "lend", "repay_out"];
const IN_GROUP = ["inflow", "withdrawal", "repay_in", "borrow"];
const TYPE_LABEL = { expense: "expense", lend: "loanGiven", repay_out: "loanRepaid", inflow: "otherCashIn", withdrawal: "withdrawal", deposit: "deposit", repay_in: "loanBack", borrow: "loanTaken" };

const refKindOf = (type) => (type === "expense" ? "category" : type === "inflow" || type === "income" ? "source" : "none");

const EditEntryModal = ({ entry, onClose, onSaved }) => {
    const { L, activeCategories, incomeSources, inflowSources, categoryById, sourceById, settings } = useSite();
    const [saving, setSaving] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const showTags = !!settings?.extraFields?.tags;
    const showPayment = !!settings?.extraFields?.paymentMethod;
    const paymentMethods = settings?.paymentMethods || [];
    const { register, handleSubmit, reset, watch, setValue, formState } = useForm();

    const originalType = entry?.type;
    const group = OUT_GROUP.includes(originalType) ? OUT_GROUP : IN_GROUP.includes(originalType) ? IN_GROUP : null;
    const type = watch("type") || originalType;
    const isLoan = LOAN_TYPES.includes(type);
    const refKind = refKindOf(type);
    const refField = refKind === "category" ? "categoryId" : "sourceId";

    useEffect(() => {
        if (!entry) return;
        reset({
            type: entry.type,
            dateKey: entry.dateKey,
            refId: entry.categoryId || entry.sourceId || "",
            person: entry.person || "",
            description: entry.description || "",
            amount: entry.amount,
            note: entry.note || "",
            tags: (entry.tags || []).join(", "),
            paymentMethod: entry.paymentMethod || "",
        });
        setShowHistory(false);
    }, [entry, reset]);

    // when the type moves to another kind of reference (category <-> source <-> person) the old choice is not valid any more
    useEffect(() => {
        if (!entry) return;
        if (refKindOf(type) !== refKindOf(entry.type)) setValue("refId", "");
    }, [type, entry, setValue]);

    const options = refKind === "category" ? activeCategories : type === "income" ? incomeSources : inflowSources;
    // keep an archived category / source selectable when editing an old entry
    const current = entry && refKind !== "none" && refKind === refKindOf(entry.type) ? (refKind === "category" ? categoryById : sourceById)[entry.categoryId || entry.sourceId] : null;
    const list = current && !options.some((o) => o._id === current._id) ? [...options, current] : options;

    const onSubmit = async (data) => {
        if (refKind !== "none" && !data.refId) return toast.error(refKind === "category" ? L.selectCategory : L.selectSource);
        if (isLoan && !data.person.trim()) return toast.error(L.person);
        setSaving(true);
        try {
            await api.patch(`/entries/${entry._id}`, {
                ...(group ? { type } : {}),
                dateKey: data.dateKey,
                ...(refKind !== "none" ? { [refField]: data.refId } : {}),
                ...(isLoan ? { person: data.person } : {}),
                description: data.description,
                amount: Number(data.amount),
                note: data.note,
                ...(showTags ? { tags: data.tags } : {}),
                ...(showPayment ? { paymentMethod: data.paymentMethod } : {}),
            });
            toast.success(L.saved);
            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={!!entry} title={L.editEntry} onClose={onClose}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                {group && (
                    <label className="form-control">
                        <span className="label-text mb-1">{L.changeType}</span>
                        <select className="select select-bordered select-sm" {...register("type")}>
                            {group.map((t) => (
                                <option key={t} value={t}>
                                    {L[TYPE_LABEL[t]]}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="form-control">
                    <span className="label-text mb-1">{L.date}</span>
                    <input type="date" className="input input-bordered input-sm" {...register("dateKey", { required: true })} />
                </label>
                {refKind !== "none" && (
                    <label className="form-control">
                        <span className="label-text mb-1">{refKind === "category" ? L.category : L.source}</span>
                        <select className="select select-bordered select-sm" {...register("refId")}>
                            <option value="">{refKind === "category" ? L.selectCategory : L.selectSource}</option>
                            {list.map((o) => (
                                <option key={o._id} value={o._id}>
                                    {o.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {isLoan && (
                    <label className="form-control">
                        <span className="label-text mb-1">{L.person}</span>
                        <input className="input input-bordered input-sm" {...register("person")} />
                    </label>
                )}
                <label className="form-control">
                    <span className="label-text mb-1">{L.description}</span>
                    <input className="input input-bordered input-sm" {...register("description")} />
                </label>
                <label className="form-control">
                    <span className="label-text mb-1">{L.amount}</span>
                    <input
                        type="number"
                        step="any"
                        className={`input input-bordered input-sm ${formState.errors.amount ? "input-error" : ""}`}
                        {...register("amount", { required: true, validate: (v) => Number(v) !== 0 })}
                    />
                </label>
                <label className="form-control">
                    <span className="label-text mb-1">{L.note}</span>
                    <input className="input input-bordered input-sm" {...register("note")} />
                </label>
                {showTags && (
                    <label className="form-control">
                        <span className="label-text mb-1">{L.tagsField}</span>
                        <input className="input input-bordered input-sm" placeholder={L.tagsPlaceholder} {...register("tags")} />
                        <span className="text-xs opacity-60 mt-1">{L.tagsHelp}</span>
                    </label>
                )}
                {showPayment && (
                    <label className="form-control">
                        <span className="label-text mb-1">{L.paymentMethodField}</span>
                        <select className="select select-bordered select-sm" {...register("paymentMethod")}>
                            <option value="">-</option>
                            {[...new Set([...paymentMethods, ...(entry?.paymentMethod ? [entry.paymentMethod] : [])])].map((m) => (
                                <option key={m} value={m}>
                                    {m}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {entry && (
                    <div>
                        <button type="button" className="link link-primary text-xs" onClick={() => setShowHistory(!showHistory)}>
                            {L.editHistory}
                        </button>
                        {showHistory && (
                            <div className="mt-2">
                                <EntryHistory entryId={entry._id}></EntryHistory>
                            </div>
                        )}
                    </div>
                )}
                <div className="modal-action">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
                        {L.cancel}
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                        {L.save}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default EditEntryModal;
