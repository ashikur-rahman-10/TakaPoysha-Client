import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { FaArrowDown, FaArrowUp, FaCompressArrowsAlt, FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";
import Modal from "./Modal";
import api, { getErrorMessage } from "../services/api";
import useSite from "../Hooks/useSite";
import { pickName } from "../utils/localize";
import { confirmAction } from "../utils/confirm";

// One manager for Expense Categories and for the two kinds of sources.
//   kind="category"                      expense categories
//   kind="source" sourceKind="income"    salary, bonus, incentive, other income
//   kind="source" sourceKind="inflow"    other cash in (family support, loan, savings)
// Every item has an English and a Bangla name, so the lists follow the language switch.
const GROUP_OPTIONS = { income: ["earned", "other"], inflow: ["family", "savings", "loan", "other"] };

const CatalogManager = ({ kind, sourceKind = "income" }) => {
    const { L, lang, rawCategories, rawSources, reloadCatalog } = useSite();
    const isCategory = kind === "category";
    const endpoint = isCategory ? "/categories" : "/income-sources";
    const items = isCategory ? rawCategories : rawSources.filter((s) => (s.kind || "income") === sourceKind);

    const [editing, setEditing] = useState(null); // item object, or {} for a new one
    const [showArchived, setShowArchived] = useState(false);
    const [mergeFrom, setMergeFrom] = useState(null); // item that will be merged away
    const [mergeTo, setMergeTo] = useState("");
    const [merging, setMerging] = useState(false);
    const { register, handleSubmit, reset, formState } = useForm();

    const visible = items.filter((i) => showArchived || i.isActive);

    const title = editing?._id
        ? isCategory
            ? L.editCategory
            : sourceKind === "income"
              ? L.editSource
              : L.editCashInSource
        : isCategory
          ? L.addCategory
          : sourceKind === "income"
            ? L.addSource
            : L.addCashInSource;

    const openForm = (item) => {
        const base = isCategory
            ? { nameEn: "", nameBn: "", color: "#7F7F7F", isFocus: false, monthlyBudget: 0, isActive: true }
            : { nameEn: "", nameBn: "", color: "#7F7F7F", group: GROUP_OPTIONS[sourceKind][0], receivedIn: sourceKind === "income" ? "bank" : "wallet", isActive: true };
        reset({
            ...base,
            ...(item || {}),
            nameEn: item?.names?.en || (item && !item.names?.bn ? item.name : "") || "",
            nameBn: item?.names?.bn || "",
        });
        setEditing(item || {});
    };

    const onSubmit = async (data) => {
        if (!data.nameEn.trim() && !data.nameBn.trim()) {
            toast.error(L.nameHelp);
            return;
        }
        try {
            const body = { names: { en: data.nameEn, bn: data.nameBn }, color: data.color, isActive: data.isActive };
            if (isCategory) {
                body.isFocus = !!data.isFocus;
                body.monthlyBudget = Number(data.monthlyBudget) || 0;
            } else {
                body.kind = sourceKind;
                body.group = data.group;
                body.receivedIn = data.receivedIn === "bank" ? "bank" : "wallet";
            }
            if (editing._id) await api.patch(`${endpoint}/${editing._id}`, body);
            else await api.post(endpoint, body);
            toast.success(L.saved);
            setEditing(null);
            await reloadCatalog();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const onDelete = async (item) => {
        if (!(await confirmAction(L, L.confirmDelete))) return;
        try {
            const res = await api.delete(`${endpoint}/${item._id}`);
            toast.success(res.data.data.archived ? L.archivedMsg : L.deletedMsg);
            await reloadCatalog();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const mergeTargets = mergeFrom ? items.filter((i) => i._id !== mergeFrom._id) : [];
    const itemName = (i) => i.names?.[lang] || i.names?.en || i.names?.bn || i.name;

    const onMerge = async () => {
        if (!mergeTo) return;
        setMerging(true);
        try {
            const res = await api.post(`${endpoint}/merge`, { fromId: mergeFrom._id, toId: mergeTo });
            toast.success(L.mergeDone.replace("{n}", res.data.data.moved));
            setMergeFrom(null);
            setMergeTo("");
            await reloadCatalog();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setMerging(false);
        }
    };

    const move = async (index, dir) => {
        const target = index + dir;
        if (target < 0 || target >= visible.length) return;
        // swap inside the full list (archived items stay where they are), so no two items get the same position
        const ids = items.map((i) => i._id);
        const a = ids.indexOf(visible[index]._id);
        const b = ids.indexOf(visible[target]._id);
        [ids[a], ids[b]] = [ids[b], ids[a]];
        try {
            await api.put(`${endpoint}/reorder`, { ids });
            await reloadCatalog();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const addLabel = isCategory ? L.addCategory : sourceKind === "income" ? L.addSource : L.addCashInSource;

    return (
        <div className="space-y-3">
            {!isCategory && sourceKind === "inflow" && <p className="text-sm opacity-80">{L.otherCashInHelp}</p>}
            <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-primary btn-sm gap-1" onClick={() => openForm(null)}>
                    <FaPlus></FaPlus> {addLabel}
                </button>
                <label className="label cursor-pointer gap-2 ml-auto">
                    <span className="label-text">{L.showArchived}</span>
                    <input type="checkbox" className="checkbox checkbox-sm" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
                </label>
            </div>

            <div className="md:overflow-x-auto">
                <table className="xl-table xl-cards">
                    <thead>
                        <tr>
                            <th className="w-10">#</th>
                            <th className="w-12">{L.color}</th>
                            <th>{L.nameEn}</th>
                            <th>{L.nameBn}</th>
                            {isCategory ? (
                                <>
                                    <th>{L.focusCategory}</th>
                                    <th>{L.monthlyBudget}</th>
                                </>
                            ) : (
                                <>
                                    <th>{L.group}</th>
                                    <th>{L.receivedIn}</th>
                                </>
                            )}
                            <th>{L.active}</th>
                            <th className="w-48">{L.actions}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visible.map((item, index) => (
                            <tr key={item._id} className={item.isActive ? "" : "opacity-50"}>
                                <td className="max-md:!hidden text-center">{index + 1}</td>
                                <td className="card-full">
                                    <span className="block h-4 w-full rounded-sm" style={{ backgroundColor: item.color }}></span>
                                </td>
                                <td data-label={L.nameEn} style={{ backgroundColor: `${item.color}33` }}>{item.names?.en || (lang === "en" ? pickName(item, "en") : "") || item.name}</td>
                                <td data-label={L.nameBn} style={{ backgroundColor: `${item.color}33` }}>{item.names?.bn || ""}</td>
                                {isCategory ? (
                                    <>
                                        <td data-label={L.focusCategory} className="md:text-center">{item.isFocus ? L.yes : ""}</td>
                                        <td data-label={L.monthlyBudget} className="xl-num">{item.monthlyBudget || ""}</td>
                                    </>
                                ) : (
                                    <>
                                        <td data-label={L.group}>{L.groups[item.group]}</td>
                                        <td data-label={L.receivedIn}>{item.receivedIn === "wallet" ? L.inWallet : L.inBank}</td>
                                    </>
                                )}
                                <td data-label={L.active} className="md:text-center">{item.isActive ? L.yes : L.archived}</td>
                                <td className="card-full">
                                    <div className="flex gap-1 justify-end md:justify-center">
                                        <button type="button" className="btn btn-ghost btn-xs" title={L.moveUp} onClick={() => move(index, -1)}>
                                            <FaArrowUp></FaArrowUp>
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-xs" title={L.moveDown} onClick={() => move(index, 1)}>
                                            <FaArrowDown></FaArrowDown>
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-xs" title={L.edit} onClick={() => openForm(item)}>
                                            <FaEdit></FaEdit>
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-xs" title={L.mergeTitle} onClick={() => { setMergeTo(""); setMergeFrom(item); }}>
                                            <FaCompressArrowsAlt></FaCompressArrowsAlt>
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

            <Modal open={!!mergeFrom} title={L.mergeTitle} onClose={() => setMergeFrom(null)}>
                {mergeFrom && (
                    <div className="space-y-3">
                        {mergeTargets.length === 0 ? (
                            <p className="text-sm">{L.mergeNoTarget}</p>
                        ) : (
                            <>
                                <p className="text-sm">{L.mergeHelp.split("{name}").join(itemName(mergeFrom))}</p>
                                <label className="form-control">
                                    <span className="label-text mb-1">{L.mergeInto}</span>
                                    <select className="select select-bordered select-sm" value={mergeTo} onChange={(e) => setMergeTo(e.target.value)}>
                                        <option value="">{isCategory ? L.selectCategory : L.selectSource}</option>
                                        {mergeTargets.map((i) => (
                                            <option key={i._id} value={i._id}>
                                                {itemName(i)}
                                                {i.isActive ? "" : ` (${L.archived})`}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </>
                        )}
                        <div className="modal-action">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMergeFrom(null)}>
                                {L.cancel}
                            </button>
                            <button type="button" className="btn btn-error btn-sm" disabled={!mergeTo || merging} onClick={onMerge}>
                                {merging ? <span className="loading loading-spinner loading-xs"></span> : L.mergeBtn}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal open={!!editing} title={title} onClose={() => setEditing(null)}>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                    <p className="text-xs opacity-70">{L.nameHelp}</p>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.nameEn}</span>
                        <input className="input input-bordered input-sm" {...register("nameEn")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.nameBn}</span>
                        <input className="input input-bordered input-sm" {...register("nameBn")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.color}</span>
                        <input type="color" className="h-9 w-20 rounded cursor-pointer bg-base-100" {...register("color")} />
                    </label>
                    {isCategory ? (
                        <>
                            <label className="label cursor-pointer justify-start gap-3">
                                <input type="checkbox" className="checkbox checkbox-sm" {...register("isFocus")} />
                                <span className="label-text">{L.focusCategory}</span>
                            </label>
                            <label className="form-control">
                                <span className="label-text mb-1">{L.monthlyBudget}</span>
                                <input type="number" min="0" className="input input-bordered input-sm" {...register("monthlyBudget")} />
                            </label>
                        </>
                    ) : (
                        <>
                            <label className="form-control">
                                <span className="label-text mb-1">{L.group}</span>
                                <select className="select select-bordered select-sm" {...register("group")}>
                                    {GROUP_OPTIONS[sourceKind].map((g) => (
                                        <option key={g} value={g}>
                                            {L.groups[g]}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {(
                                <label className="form-control">
                                    <span className="label-text mb-1">{L.receivedIn}</span>
                                    <select className="select select-bordered select-sm" {...register("receivedIn")}>
                                        <option value="bank">{L.inBank}</option>
                                        <option value="wallet">{L.inWallet}</option>
                                    </select>
                                </label>
                            )}
                        </>
                    )}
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

export default CatalogManager;
