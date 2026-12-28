import React, { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api, { getErrorMessage } from "../services/api";
import useSite from "../Hooks/useSite";
import { confirmAction } from "../utils/confirm";

const TYPES = [
    { type: "expense", label: "expense" },
    { type: "income", label: "income" },
    { type: "withdrawal", label: "withdrawal" },
    { type: "inflow", label: "otherCashIn" },
];

// Settings > Recurring: rules that add an entry every month (rent, internet bill...).
// The server creates the entries by itself when a report or the dashboard is opened.
const RecurringManager = () => {
    const { L, today, fmt, activeCategories, incomeSources, inflowSources, categoryById, sourceById } = useSite();
    const [items, setItems] = useState(null);
    const [editing, setEditing] = useState(null); // rule, or {} for a new one
    const { register, handleSubmit, reset, watch, setValue, formState } = useForm();
    const type = watch("type");

    const load = useCallback(async () => {
        try {
            const res = await api.get("/recurring");
            setItems(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
            setItems([]);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const options = type === "expense" ? activeCategories : type === "income" ? incomeSources : type === "inflow" ? inflowSources : [];

    const openForm = (item) => {
        reset({
            type: item?.type || "expense",
            refId: item?.categoryId || item?.sourceId || "",
            description: item?.description || "",
            amount: item?.amount ?? "",
            dayOfMonth: item?.dayOfMonth || 1,
            startMonth: item?.startMonth || today.slice(0, 7),
            endMonth: item?.endMonth || "",
            isActive: item ? item.isActive : true,
        });
        setEditing(item || {});
    };

    const onSubmit = async (d) => {
        if (d.type !== "withdrawal" && !d.refId) return toast.error(d.type === "expense" ? L.selectCategory : L.selectSource);
        const body = {
            type: d.type,
            description: d.description,
            amount: Number(d.amount),
            dayOfMonth: Number(d.dayOfMonth),
            startMonth: d.startMonth,
            endMonth: d.endMonth || "",
            isActive: d.isActive,
            ...(d.type === "expense" ? { categoryId: d.refId } : d.type === "withdrawal" ? {} : { sourceId: d.refId }),
        };
        try {
            const res = editing._id ? await api.patch(`/recurring/${editing._id}`, body) : await api.post("/recurring", body);
            const created = res.data.data.created;
            toast.success(created ? L.recurringCreated.replace("{n}", created) : L.saved);
            setEditing(null);
            await load();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const onDelete = async (item) => {
        if (!(await confirmAction(L, `${L.confirmDelete} ${L.recurringDeleteHelp}`))) return;
        try {
            await api.delete(`/recurring/${item._id}`);
            toast.success(L.deletedMsg);
            await load();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const label = (item) => {
        if (item.type === "expense") return categoryById[item.categoryId]?.name || "-";
        if (item.type === "withdrawal") return L.withdrawal;
        return sourceById[item.sourceId]?.name || "-";
    };

    if (!items) return <span className="loading loading-spinner text-primary"></span>;

    return (
        <div className="space-y-3">
            <p className="text-sm opacity-80">{L.recurringHelp}</p>
            <button type="button" className="btn btn-primary btn-sm gap-1" onClick={() => openForm(null)}>
                <FaPlus></FaPlus> {L.addRecurring}
            </button>

            <div className="md:overflow-x-auto">
                <table className="xl-table xl-cards md:min-w-[640px]">
                    <thead>
                        <tr>
                            <th>{L.type}</th>
                            <th>{L.category} / {L.source}</th>
                            <th>{L.description}</th>
                            <th>{L.amount}</th>
                            <th>{L.dayOfMonth}</th>
                            <th>
                                {L.startMonth} - {L.endMonth}
                            </th>
                            <th className="w-24">{L.actions}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.length === 0 && (
                            <tr>
                                <td colSpan={7} className="text-center py-5 opacity-60">
                                    {L.recurringNone}
                                </td>
                            </tr>
                        )}
                        {items.map((item) => (
                            <tr key={item._id} className={item.isActive ? "" : "opacity-50"}>
                                <td data-label={L.type}>{L[TYPES.find((t) => t.type === item.type).label]}</td>
                                <td data-label={`${L.category} / ${L.source}`}>{label(item)}</td>
                                <td data-label={L.description} className="card-full">{item.description}</td>
                                <td data-label={L.amount} className="xl-num">{fmt(item.amount)}</td>
                                <td data-label={L.dayOfMonth} className="md:text-center">
                                    {item.dayOfMonth} {!item.isActive && <span className="badge badge-ghost badge-sm">{L.paused}</span>}
                                </td>
                                <td data-label={`${L.startMonth} - ${L.endMonth}`} className="card-full whitespace-nowrap">
                                    {item.startMonth} - {item.endMonth || "∞"}
                                </td>
                                <td className="card-full">
                                    <div className="flex gap-1 justify-end md:justify-center">
                                        <button type="button" className="btn btn-ghost btn-xs" title={L.edit} onClick={() => openForm(item)}>
                                            <FaEdit></FaEdit>
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-xs text-error" title={L.delete} onClick={() => onDelete(item)}>
                                            <FaTrash></FaTrash>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal open={!!editing} title={editing?._id ? L.editRecurring : L.addRecurring} onClose={() => setEditing(null)}>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                    <label className="form-control">
                        <span className="label-text mb-1">{L.ruleType}</span>
                        <select
                            className="select select-bordered select-sm"
                            {...register("type", { onChange: () => setValue("refId", "") })}
                        >
                            {TYPES.map((t) => (
                                <option key={t.type} value={t.type}>
                                    {L[t.label]}
                                </option>
                            ))}
                        </select>
                    </label>
                    {type !== "withdrawal" && (
                        <label className="form-control">
                            <span className="label-text mb-1">{type === "expense" ? L.category : L.source}</span>
                            <select className="select select-bordered select-sm" {...register("refId")}>
                                <option value="">{type === "expense" ? L.selectCategory : L.selectSource}</option>
                                {options.map((o) => (
                                    <option key={o._id} value={o._id}>
                                        {o.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    <label className="form-control">
                        <span className="label-text mb-1">{L.description}</span>
                        <input className="input input-bordered input-sm" {...register("description")} />
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="form-control">
                            <span className="label-text mb-1">{L.amount}</span>
                            <input type="number" step="any" className={`input input-bordered input-sm ${formState.errors.amount ? "input-error" : ""}`} {...register("amount", { required: true, validate: (v) => Number(v) !== 0 })} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.dayOfMonth}</span>
                            <input type="number" min="1" max="31" className="input input-bordered input-sm" {...register("dayOfMonth", { required: true, min: 1, max: 31 })} />
                        </label>
                    </div>
                    <p className="text-xs opacity-60 -mt-2">{L.dayOfMonthHelp}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="form-control">
                            <span className="label-text mb-1">{L.startMonth}</span>
                            <input type="month" className="input input-bordered input-sm" {...register("startMonth", { required: true })} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.endMonth}</span>
                            <input type="month" className="input input-bordered input-sm" {...register("endMonth")} />
                        </label>
                    </div>
                    <label className="label cursor-pointer justify-start gap-3">
                        <input type="checkbox" className="checkbox checkbox-sm" {...register("isActive")} />
                        <span className="label-text">{L.active}</span>
                    </label>
                    <div className="modal-action">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
                            {L.cancel}
                        </button>
                        <button type="submit" className="btn btn-primary btn-sm" disabled={formState.isSubmitting}>
                            {L.save}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default RecurringManager;
