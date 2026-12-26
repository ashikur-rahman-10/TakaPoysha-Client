import React, { useCallback, useEffect, useState } from "react";
import { FaEdit, FaRedo, FaTrash, FaTrashRestore } from "react-icons/fa";
import toast from "react-hot-toast";
import EditEntryModal from "../../Components/EditEntryModal";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import { monthRange } from "../../utils/dates";

const PAGE_SIZE = 50;
const TYPE_BADGE = { expense: "badge-error", income: "badge-success", withdrawal: "badge-info", deposit: "badge-accent", transfer: "badge-secondary", inflow: "badge-warning", lend: "badge-neutral", repay_in: "badge-neutral", borrow: "badge-neutral", repay_out: "badge-neutral" };
const TYPE_LABEL = { expense: "expense", income: "income", withdrawal: "withdrawal", deposit: "deposit", transfer: "transfer", inflow: "otherCashIn", lend: "loanGiven", repay_in: "loanBack", borrow: "loanTaken", repay_out: "loanRepaid" };

const EntriesPage = () => {
    const { L, today, categories, sources, activeCategories, categoryById, sourceById, fmt, fmtDate, settings, placeName, accountById, multiWallet } = useSite();
    const showTags = !!settings?.extraFields?.tags;
    const showPayment = !!settings?.extraFields?.paymentMethod;
    const paymentMethods = settings?.paymentMethods || [];
    const [filters, setFilters] = useState({ ...monthRange(today), type: "", refId: "", q: "", tag: "", paymentMethod: "", deleted: false });
    const [selected, setSelected] = useState(() => new Set());
    const [bulk, setBulk] = useState({ action: "setCategory", value: "" });
    const [applying, setApplying] = useState(false);
    const [page, setPage] = useState(1);
    const [data, setData] = useState({ items: [], total: 0, totals: { expense: 0, income: 0, withdrawal: 0, deposit: 0, inflow: 0 } });
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, limit: PAGE_SIZE, from: filters.from, to: filters.to };
            if (filters.type) params.type = filters.type;
            if (filters.refId) {
                // the same dropdown holds categories (expense) and sources (income / other cash in)
                if (categoryById[filters.refId]) params.categoryId = filters.refId;
                else params.sourceId = filters.refId;
            }
            if (filters.q) params.q = filters.q;
            if (filters.tag) params.tag = filters.tag.trim().replace(/^#/, "");
            if (filters.paymentMethod) params.paymentMethod = filters.paymentMethod;
            if (filters.deleted) params.deleted = "1";
            const res = await api.get("/entries", { params });
            setData(res.data.data);
            setSelected(new Set()); // a new list: the old selection no longer applies
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [filters, page, categoryById]);

    useEffect(() => {
        load();
    }, [load]);

    const setFilter = (key, value) => {
        setPage(1);
        setFilters((f) => ({ ...f, [key]: value }));
    };

    // the category / source list depends on the type, so a new type clears the old pick
    const setType = (value) => {
        setPage(1);
        setFilters((f) => ({ ...f, type: value, refId: "" }));
    };

    const refGroups = {
        expense: [{ label: L.category, items: categories }],
        income: [{ label: L.source, items: sources.filter((x) => x.kind === "income") }],
        inflow: [{ label: L.source, items: sources.filter((x) => x.kind === "inflow") }],
    };
    const refOptions = filters.type === "" ? [{ label: L.category, items: categories }, { label: L.source, items: sources }] : refGroups[filters.type] || [];
    const refLabel = filters.type === "income" || filters.type === "inflow" ? L.source : filters.type === "" ? `${L.category} / ${L.source}` : L.category;

    const onDelete = async (entry) => {
        if (!window.confirm(L.confirmDelete)) return;
        try {
            await api.delete(`/entries/${entry._id}`);
            toast.success(L.deletedMsg);
            load();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const onRestore = async (entry) => {
        try {
            await api.post(`/entries/${entry._id}/restore`);
            toast.success(L.restored);
            load();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const toggle = (id) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    const allOnPage = data.items.length > 0 && data.items.every((e) => selected.has(e._id));
    const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(data.items.map((e) => e._id)));

    const actionKind = filters.deleted ? "restore" : bulk.action;
    const needsValue = ["setDate", "setCategory", "addTag", "setPayment"].includes(actionKind);

    const applyBulk = async () => {
        const ids = [...selected];
        if (ids.length === 0) return;
        if (actionKind === "delete" && !window.confirm(L.bulkConfirmDelete.replace("{n}", ids.length))) return;
        if (needsValue && !bulk.value) return toast.error(L.bulkAction);
        setApplying(true);
        try {
            const res = await api.post("/entries/bulk-update", { ids, action: actionKind, value: bulk.value });
            toast.success(L.bulkDone.replace("{n}", res.data.data.changed));
            setBulk((b) => ({ ...b, value: "" }));
            await load();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setApplying(false);
        }
    };

    const pages = Math.max(Math.ceil(data.total / PAGE_SIZE), 1);

    return (
        <div className="space-y-3">
            <div className="bg-base-100 border border-base-300 rounded-box p-3 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-end md:gap-3">
                <label className="form-control min-w-0">
                    <span className="label-text mb-1">{L.from}</span>
                    <input type="date" className="input input-bordered input-sm w-full min-w-0" value={filters.from} onChange={(e) => setFilter("from", e.target.value)} />
                </label>
                <label className="form-control min-w-0">
                    <span className="label-text mb-1">{L.to}</span>
                    <input type="date" className="input input-bordered input-sm w-full min-w-0" value={filters.to} onChange={(e) => setFilter("to", e.target.value)} />
                </label>
                <label className="form-control min-w-0">
                    <span className="label-text mb-1">{L.type}</span>
                    <select className="select select-bordered select-sm w-full min-w-0" value={filters.type} onChange={(e) => setType(e.target.value)}>
                        <option value="">{L.all}</option>
                        <option value="expense">{L.expense}</option>
                        <option value="income">{L.income}</option>
                        <option value="withdrawal">{L.withdrawal}</option>
                        <option value="deposit">{L.deposit}</option>
                        {multiWallet && <option value="transfer">{L.transfer}</option>}
                        <option value="inflow">{L.otherCashIn}</option>
                        <option value="loan">{L.loan}</option>
                    </select>
                </label>
                <label className="form-control min-w-0">
                    <span className="label-text mb-1">{refLabel}</span>
                    <select className="select select-bordered select-sm w-full min-w-0" value={filters.refId} disabled={refOptions.length === 0} onChange={(e) => setFilter("refId", e.target.value)}>
                        <option value="">{L.all}</option>
                        {refOptions.map((g) =>
                            filters.type === "" ? (
                                <optgroup key={g.label} label={g.label}>
                                    {g.items.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </optgroup>
                            ) : (
                                g.items.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name}
                                    </option>
                                ))
                            )
                        )}
                    </select>
                </label>
                <label className="form-control min-w-0">
                    <span className="label-text mb-1">{L.search}</span>
                    <input className="input input-bordered input-sm w-full min-w-0" value={filters.q} onChange={(e) => setFilter("q", e.target.value)} />
                </label>
                {showTags && (
                    <label className="form-control min-w-0">
                        <span className="label-text mb-1">{L.filterTag}</span>
                        <input className="input input-bordered input-sm w-full md:w-32" value={filters.tag} onChange={(e) => setFilter("tag", e.target.value)} />
                    </label>
                )}
                {showPayment && (
                    <label className="form-control min-w-0">
                        <span className="label-text mb-1">{L.filterPayment}</span>
                        <select className="select select-bordered select-sm w-full min-w-0" value={filters.paymentMethod} onChange={(e) => setFilter("paymentMethod", e.target.value)}>
                            <option value="">{L.all}</option>
                            {paymentMethods.map((m) => (
                                <option key={m} value={m}>
                                    {m}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="label cursor-pointer gap-2">
                    <span className="label-text">{L.showTrash}</span>
                    <input type="checkbox" className="checkbox checkbox-sm" checked={filters.deleted} onChange={(e) => setFilter("deleted", e.target.checked)} />
                </label>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm px-1 md:flex md:flex-wrap">
                <span>
                    {L.entriesTotal}: <b>{fmt(data.total)}</b>
                </span>
                <span>
                    {L.income}: <b className="text-success">{fmt(data.totals.income)}</b>
                </span>
                <span>
                    {L.expense}: <b className="text-error">{fmt(data.totals.expense)}</b>
                </span>
                <span>
                    {L.withdrawal}: <b>{fmt(data.totals.withdrawal)}</b>
                </span>
                <span>
                    {L.deposit}: <b>{fmt(data.totals.deposit)}</b>
                </span>
                <span>
                    {L.otherCashIn}: <b>{fmt(data.totals.inflow)}</b>
                </span>
            </div>

            {selected.size > 0 && (
                <div className="sticky top-14 z-10 bg-base-100 border border-primary/50 rounded-box p-2 flex flex-wrap items-center gap-2 shadow">
                    <span className="font-semibold">{L.selectedCount.replace("{n}", selected.size)}</span>
                    {!filters.deleted && (
                        <select className="select select-bordered select-sm" aria-label={L.bulkAction} value={bulk.action} onChange={(e) => setBulk({ action: e.target.value, value: "" })}>
                            <option value="setCategory">{L.bulkSetCategory}</option>
                            <option value="setDate">{L.bulkSetDate}</option>
                            {showTags && <option value="addTag">{L.bulkAddTag}</option>}
                            {showPayment && <option value="setPayment">{L.bulkSetPayment}</option>}
                            <option value="delete">{L.bulkDelete}</option>
                        </select>
                    )}
                    {filters.deleted && <span>{L.bulkRestore}</span>}
                    {actionKind === "setCategory" && (
                        <>
                            <select className="select select-bordered select-sm" value={bulk.value} onChange={(e) => setBulk({ ...bulk, value: e.target.value })}>
                                <option value="">{L.selectCategory}</option>
                                {activeCategories.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            <span className="text-xs opacity-60">{L.bulkCategoryNote}</span>
                        </>
                    )}
                    {actionKind === "setDate" && <input type="date" className="input input-bordered input-sm" value={bulk.value} onChange={(e) => setBulk({ ...bulk, value: e.target.value })} />}
                    {actionKind === "addTag" && <input className="input input-bordered input-sm w-32" placeholder={L.tag} value={bulk.value} onChange={(e) => setBulk({ ...bulk, value: e.target.value })} />}
                    {actionKind === "setPayment" && (
                        <select className="select select-bordered select-sm" value={bulk.value} onChange={(e) => setBulk({ ...bulk, value: e.target.value })}>
                            <option value="">{L.selectPayment}</option>
                            {paymentMethods.map((m) => (
                                <option key={m} value={m}>
                                    {m}
                                </option>
                            ))}
                        </select>
                    )}
                    <button type="button" className={`btn btn-sm ${actionKind === "delete" ? "btn-error" : "btn-primary"}`} disabled={applying} onClick={applyBulk}>
                        {applying ? <span className="loading loading-spinner loading-xs"></span> : L.bulkApply}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={() => setSelected(new Set())}>
                        {L.clearSelection}
                    </button>
                </div>
            )}

            <label className="flex md:hidden items-center gap-2 px-1 text-sm">
                <input type="checkbox" className="checkbox checkbox-sm" checked={allOnPage} onChange={toggleAll} />
                {L.selectAllPage}
            </label>

            <div className="md:overflow-x-auto md:bg-base-100 md:border md:border-base-300 md:rounded-box">
                <table className="xl-table xl-cards md:min-w-[640px]">
                    <thead>
                        <tr>
                            <th className="w-8">
                                <input type="checkbox" className="checkbox checkbox-xs" aria-label={L.selectAllPage} title={L.selectAllPage} checked={allOnPage} onChange={toggleAll} />
                            </th>
                            <th>{L.date}</th>
                            <th>{L.type}</th>
                            <th>
                                {L.category} / {L.source}
                            </th>
                            <th>{L.description}</th>
                            {showTags && <th>{L.tagsField}</th>}
                            {showPayment && <th>{L.paymentMethodField}</th>}
                            <th>{L.amount}</th>
                            <th className="w-24">{L.actions}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={7 + (showTags ? 1 : 0) + (showPayment ? 1 : 0)} className="text-center py-6">
                                    <span className="loading loading-spinner text-primary"></span>
                                </td>
                            </tr>
                        )}
                        {!loading && data.items.length === 0 && (
                            <tr>
                                <td colSpan={7 + (showTags ? 1 : 0) + (showPayment ? 1 : 0)} className="text-center py-6 opacity-60">
                                    {L.noData}
                                </td>
                            </tr>
                        )}
                        {!loading &&
                            data.items.map((e) => {
                                const isLoanRow = !!e.person;
                                const ref = e.type === "expense" ? categoryById[e.categoryId] : e.type === "withdrawal" || e.type === "deposit" || e.type === "transfer" || isLoanRow ? null : sourceById[e.sourceId];
                                return (
                                    <tr key={e._id} className={selected.has(e._id) ? "!bg-primary/10" : "max-md:!bg-base-100"}>
                                        <td className="card-corner text-center">
                                            <input type="checkbox" className="checkbox checkbox-sm md:checkbox-xs" aria-label={L.selectedCount.replace("{n}", 1)} checked={selected.has(e._id)} onChange={() => toggle(e._id)} />
                                        </td>
                                        <td data-label={L.date} className="whitespace-nowrap">{fmtDate(e.dateKey)}</td>
                                        <td data-label={L.type} className="md:text-center">
                                            <span className={`badge badge-sm ${TYPE_BADGE[e.type]}`}>{TYPE_LABEL[e.type] ? L[TYPE_LABEL[e.type]] : e.type}</span>
                                        </td>
                                        <td data-label={`${L.category} / ${L.source}`} className="card-full" style={{ backgroundColor: ref ? `${ref.color}33` : undefined }}>{e.type === "transfer" ? `${placeName(e.fromAccount)} → ${placeName(e.toAccount)}` : isLoanRow ? e.person : ref?.name || "-"}
                                            {e.accountId && accountById[e.accountId] && <span className="badge badge-ghost badge-xs ml-1">{accountById[e.accountId].name}</span>}
                                            {e.fromBank && <span className="badge badge-ghost badge-xs ml-1">{L.bank}</span>}
                                        </td>
                                        <td data-label={L.description} className={e.description ? "card-full" : "hidden md:table-cell"}>
                                            {e.recurringId && <FaRedo className="inline mr-1 opacity-50 text-[10px]" title={L.autoBadge}></FaRedo>}
                                            {e.description}
                                        </td>
                                        {showTags && <td data-label={L.tagsField} className={`text-xs ${e.tags?.length ? "" : "max-md:!hidden"}`}>{(e.tags || []).map((t) => `#${t}`).join(" ")}</td>}
                                        {showPayment && <td data-label={L.paymentMethodField} className={`text-xs ${e.paymentMethod ? "" : "max-md:!hidden"}`}>{e.paymentMethod}</td>}
                                        <td data-label={L.amount} className="xl-num max-md:text-base max-md:font-bold">{fmt(e.amount)}</td>
                                        <td className="card-full">
                                            <div className="flex gap-1 justify-end md:justify-center">
                                                {filters.deleted ? (
                                                    <button type="button" className="btn btn-ghost btn-xs" title={L.restore} onClick={() => onRestore(e)}>
                                                        <FaTrashRestore></FaTrashRestore>
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button type="button" className="btn btn-ghost btn-xs" title={L.edit} onClick={() => setEditing(e)}>
                                                            <FaEdit></FaEdit>
                                                        </button>
                                                        <button type="button" className="btn btn-ghost btn-xs text-error" title={L.delete} onClick={() => onDelete(e)}>
                                                            <FaTrash></FaTrash>
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-center gap-2">
                <button type="button" className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    {L.prev}
                </button>
                <span>
                    {L.page} {fmt(page)} / {fmt(pages)}
                </span>
                <button type="button" className="btn btn-sm btn-outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                    {L.next}
                </button>
            </div>

            <EditEntryModal
                entry={editing}
                onClose={() => setEditing(null)}
                onSaved={() => {
                    setEditing(null);
                    load();
                }}
            ></EditEntryModal>
        </div>
    );
};

export default EntriesPage;
