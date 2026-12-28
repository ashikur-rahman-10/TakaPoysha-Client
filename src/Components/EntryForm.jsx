import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { FaPlus, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";
import useKeyboardOffset from "../Hooks/useKeyboardOffset";
import api, { getErrorMessage } from "../services/api";
import useAuth from "../Hooks/useAuth";
import useSite from "../Hooks/useSite";
import { budgetMessage } from "../utils/budget";
import { localizeList } from "../utils/localize";

const emptyRow = { refId: "", person: "", description: "", amount: "", dateKey: "", tags: "", paymentMethod: "" };
const LOAN_TYPES = ["lend", "repay_in", "borrow", "repay_out"];

// ---- draft: what you typed stays on this device until it is saved (page closed, refresh, no internet)
const draftKey = (uid, type) => `draft:${uid || "x"}:${type}`;
const isEmptyRow = (r) => !r || (!r.refId && !r.person?.trim() && !r.description?.trim() && (r.amount === "" || r.amount === undefined) && !r.tags?.trim() && !r.paymentMethod);
const readDraft = (key) => {
    try {
        const rows = JSON.parse(localStorage.getItem(key) || "null");
        if (!Array.isArray(rows) || rows.length === 0 || rows.length > 200 || rows.every(isEmptyRow)) return null;
        return rows.map((r) => ({ ...emptyRow, ...r }));
    } catch (err) {
        return null;
    }
};
const writeDraft = (key, rows) => {
    try {
        if (!rows || rows.every(isEmptyRow)) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(rows));
    } catch (err) {
        /* storage full or blocked: the form still works, only the draft is lost */
    }
};

// Dynamic row form: 1 row by default, add / remove rows, save everything in one request.
const EntryForm = ({ type, dateKey, onSaved }) => {
    const { L, lang, activeCategories, incomeSources, inflowSources, settings, fmt, activeAccounts, multiWallet } = useSite();
    const [accountId, setAccountId] = useState(""); // extra account used by these rows ("" = main Wallet / Bank)
    const { fbUser } = useAuth();
    const [familyMoney, setFamilyMoney] = useState([]); // members whose money I hold: an expense can be paid with it
    const loadFamily = useCallback(() => {
        if (type !== "expense") return;
        api.get("/family")
            .then((res) => {
                const holding = (res.data.data?.members || []).filter((m) => m.theirMoneyWithMe > 0);
                setFamilyMoney(holding);
                // holding family money: it is the default, so the spend reaches them without an extra step
                if (holding.length) setAccountId((current) => (current === "" ? `family:${holding[0].id}` : current));
            })
            .catch(() => {}); // the form works without it
    }, [type]);
    useEffect(() => {
        loadFamily();
    }, [loadFamily]);
    const key = draftKey(fbUser?.uid, type);
    const showTags = !!settings?.extraFields?.tags;
    const showPayment = !!settings?.extraFields?.paymentMethod;
    const paymentMethods = settings?.paymentMethods || [];
    const [initialDraft] = useState(() => readDraft(key));
    const [draftNote, setDraftNote] = useState(!!initialDraft);
    // expense -> category, income -> income source, inflow (other cash in) -> cash-in source, withdrawal -> nothing to pick
    const isExpense = type === "expense";
    const isLoan = LOAN_TYPES.includes(type);
    const hasRef = type !== "withdrawal" && type !== "deposit" && !isLoan;
    const options = isExpense ? activeCategories : type === "income" ? incomeSources : type === "inflow" ? inflowSources : [];
    const refField = isExpense ? "categoryId" : "sourceId";
    const refPlaceholder = isExpense ? L.selectCategory : type === "income" ? L.selectIncomeSource : L.selectCashInSource;

    const { control, register, handleSubmit, setValue, setFocus, getValues, setError, clearErrors, reset, formState } = useForm({
        defaultValues: { rows: initialDraft || [emptyRow] },
    });
    const { fields, append, remove } = useFieldArray({ control, name: "rows" });
    const rows = useWatch({ control, name: "rows" });
    const [suggestions, setSuggestions] = useState([]);
    const [people, setPeople] = useState([]); // names used in earlier loans
    const [saving, setSaving] = useState(false);
    const keyboard = useKeyboardOffset();

    const total = (rows || []).reduce((sum, r) => sum + (Number(r?.amount) || 0), 0);

    // save the draft shortly after every change, and at once when the tab is hidden / closed
    useEffect(() => {
        const t = setTimeout(() => writeDraft(key, rows), 400);
        return () => clearTimeout(t);
    }, [rows, key]);
    useEffect(() => {
        const flush = () => writeDraft(key, getValues("rows"));
        const onHide = () => document.visibilityState === "hidden" && flush();
        document.addEventListener("visibilitychange", onHide);
        window.addEventListener("pagehide", flush);
        return () => {
            document.removeEventListener("visibilitychange", onHide);
            window.removeEventListener("pagehide", flush);
        };
    }, [key, getValues]);

    const discardDraft = () => {
        reset({ rows: [emptyRow] });
        writeDraft(key, null);
        setDraftNote(false);
    };

    // After saving expenses: warn when a category used most of its monthly budget
    const warnBudget = async (saved) => {
        if (!isExpense || !settings?.features?.budget) return;
        const alertPercent = settings.budgetAlertPercent || 80;
        const touched = new Set(saved.map((r) => String(r.refId)));
        const months = [...new Set([dateKey, ...saved.map((r) => r.dateKey)].filter(Boolean).map((d) => d.slice(0, 7)))];
        for (const month of months) {
            try {
                const res = await api.get("/reports/month", { params: { month } });
                localizeList(res.data.data.categories, lang)
                    .filter((c) => touched.has(String(c.id)))
                    .forEach((c) => {
                        const msg = budgetMessage(L, fmt, c, alertPercent);
                        if (msg) toast(msg, { icon: "⚠️", duration: 7000 });
                    });
            } catch (err) {
                /* the warning is optional */
            }
        }
    };

    // Previously used descriptions, used for autocomplete and for auto-picking the category
    useEffect(() => {
        api.get(`/entries/suggestions?type=${type}`)
            .then((res) => setSuggestions(res.data.data))
            .catch(() => {});
    }, [type]);

    useEffect(() => {
        if (!isLoan) return;
        api.get("/loans")
            .then((res) => setPeople(res.data.data.people.map((p) => p.person)))
            .catch(() => {});
    }, [isLoan]);

    const suggestionMap = useMemo(() => {
        const map = {};
        suggestions.forEach((s) => {
            if (!map[s.description.toLowerCase()]) map[s.description.toLowerCase()] = s.refId;
        });
        return map;
    }, [suggestions]);

    const addRow = () => {
        append(emptyRow);
        setTimeout(() => setFocus(`rows.${fields.length}.refId`), 0);
    };

    const onDescriptionBlur = (index) => {
        const desc = (getValues(`rows.${index}.description`) || "").trim().toLowerCase();
        const current = getValues(`rows.${index}.refId`);
        const suggested = suggestionMap[desc];
        if (!current && suggested && options.some((o) => o._id === suggested)) {
            setValue(`rows.${index}.refId`, suggested);
        }
    };

    const onAmountKeyDown = (e, index) => {
        if (e.key === "Enter" && index === fields.length - 1) {
            e.preventDefault();
            addRow();
        }
    };

    const onSubmit = async (data) => {
        clearErrors();
        const filled = data.rows.map((r, index) => ({ ...r, index })).filter((r) => r.refId || r.person?.trim() || r.description?.trim() || r.amount !== "");
        if (filled.length === 0) {
            toast.error(L.addAtLeastOne);
            return;
        }

        let hasError = false;
        filled.forEach((r) => {
            const amount = Number(r.amount);
            if (isLoan && !r.person?.trim()) {
                setError(`rows.${r.index}.person`, { type: "required" });
                hasError = true;
            }
            if (hasRef && !r.refId) {
                setError(`rows.${r.index}.refId`, { type: "required" });
                hasError = true;
            }
            if (r.amount === "" || Number.isNaN(amount) || amount === 0) {
                setError(`rows.${r.index}.amount`, { type: "required" });
                hasError = true;
            }
        });
        if (hasError) {
            toast.error(L.fixRows);
            return;
        }

        setSaving(true);
        try {
            const payload = {
                type,
                dateKey,
                rows: filled.map((r) => ({
                    ...(accountId.startsWith("family:") ? (isExpense ? { familyLinkId: accountId.slice(7) } : {}) : accountId === "bank" ? (isExpense ? { fromBank: true } : {}) : accountId && multiWallet ? { accountId } : {}),
                    ...(hasRef ? { [refField]: r.refId } : {}),
                    ...(isLoan ? { person: r.person.trim() } : {}),
                    description: (r.description || "").trim(),
                    amount: Number(r.amount),
                    ...(showTags ? { tags: r.tags || "" } : {}),
                    ...(showPayment ? { paymentMethod: r.paymentMethod || "" } : {}),
                    ...(r.dateKey ? { dateKey: r.dateKey } : {}),
                })),
            };
            const res = await api.post("/entries/bulk", payload);
            toast.success(L.rowsSaved.replace("{n}", res.data.data.count));
            reset({ rows: [emptyRow] });
            writeDraft(key, null);
            if (accountId.startsWith("family:")) setAccountId("");
            loadFamily();
            setDraftNote(false);
            if (onSaved) onSaved();
            warnBudget(filled);
        } catch (err) {
            // no response = the request never reached the server (offline): the draft stays
            toast.error(err?.response ? getErrorMessage(err) : L.offlineSaveFailed);
        } finally {
            setSaving(false);
        }
    };

    const perRowDate = !!settings?.entryForm?.perRowDate;
    const listId = `desc-list-${type}`;

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            {draftNote && (
                <div className="alert py-2 text-sm bg-base-200 border border-base-300">
                    <span>{L.draftRestored}</span>
                    <button type="button" className="btn btn-ghost btn-xs" onClick={discardDraft}>
                        {L.draftDiscard}
                    </button>
                </div>
            )}
            {(isExpense || (multiWallet && activeAccounts.length > 0 && type !== "withdrawal" && type !== "deposit")) && (
                <label className="form-control max-w-xs">
                    <span className="label-text mb-1">{isExpense ? L.paidFrom : L.paidFromAccount}</span>
                    <select className="select select-bordered select-sm" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                        <option value="">{isExpense ? L.wallet : L.mainWalletBank}</option>
                        {isExpense && <option value="bank">{L.bank}</option>}
                        {isExpense &&
                            familyMoney.map((m) => (
                                <option key={m.id} value={`family:${m.id}`}>
                                    {L.familyMoneyOf.replace("{name}", m.name)} ({fmt(m.theirMoneyWithMe)})
                                </option>
                            ))}
                        {multiWallet &&
                            activeAccounts.map((a) => (
                                <option key={a._id} value={a._id}>
                                    {a.name}
                                </option>
                            ))}
                    </select>
                    {isExpense && familyMoney.length > 0 && (
                        <span className={`text-xs mt-1 ${accountId.startsWith("family:") ? "opacity-70" : "text-warning font-semibold"}`}>
                            {accountId.startsWith("family:") ? L.familyShared : L.familyNotShared}
                        </span>
                    )}
                </label>
            )}
            <datalist id="people-list">
                {people.map((p) => (
                    <option key={p} value={p}></option>
                ))}
            </datalist>
            <datalist id={listId}>
                {suggestions.slice(0, 100).map((s, i) => (
                    <option key={i} value={s.description}></option>
                ))}
            </datalist>

            <div className="md:overflow-x-auto">
                <table className="xl-table xl-cards md:min-w-[560px]">
                    <thead>
                        <tr>
                            <th className="w-10">#</th>
                            {perRowDate && <th className="w-36">{L.rowDate}</th>}
                            {hasRef && <th className="w-56">{isExpense ? L.category : L.source}</th>}
                            {isLoan && <th className="w-56">{L.person}</th>}
                            <th>{isExpense ? L.description : L.note}</th>
                            {showTags && <th className="w-36">{L.tagsField}</th>}
                            {showPayment && <th className="w-32">{L.paymentMethodField}</th>}
                            <th className="w-32">{L.amount}</th>
                            <th className="w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {fields.map((field, index) => {
                            const errs = formState.errors.rows?.[index];
                            return (
                                <tr key={field.id}>
                                    <td className="card-full text-center font-semibold opacity-70">
                                        <span className="md:hidden">#</span>
                                        {index + 1}
                                    </td>
                                    {perRowDate && (
                                        <td data-label={L.rowDate} className="card-full">
                                            <input type="date" className="xl-input" {...register(`rows.${index}.dateKey`)} />
                                        </td>
                                    )}
                                    {hasRef && (
                                        <td data-label={isExpense ? L.category : L.source} className={`card-full ${errs?.refId ? "bg-error/20" : ""}`}>
                                            <select className="xl-input" {...register(`rows.${index}.refId`)}>
                                                <option value="">{refPlaceholder}</option>
                                                {options.map((o) => (
                                                    <option key={o._id} value={o._id}>
                                                        {o.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                    )}
                                    {isLoan && (
                                        <td data-label={L.person} className={`card-full ${errs?.person ? "bg-error/20" : ""}`}>
                                            <input className="xl-input" list="people-list" autoComplete="off" {...register(`rows.${index}.person`)} />
                                        </td>
                                    )}
                                    <td data-label={isExpense ? L.description : L.note} className="card-full">
                                        <input
                                            className="xl-input"
                                            list={listId}
                                            autoComplete="off"
                                            {...register(`rows.${index}.description`, { onBlur: () => onDescriptionBlur(index) })}
                                        />
                                    </td>
                                    {showTags && (
                                        <td data-label={L.tagsField} className={showPayment ? "" : "card-full"}>
                                            <input className="xl-input" placeholder={L.tagsPlaceholder} title={L.tagsHelp} autoComplete="off" {...register(`rows.${index}.tags`)} />
                                        </td>
                                    )}
                                    {showPayment && (
                                        <td data-label={L.paymentMethodField} className={showTags ? "" : "card-full"}>
                                            <select className="xl-input" {...register(`rows.${index}.paymentMethod`)}>
                                                <option value="">-</option>
                                                {paymentMethods.map((m) => (
                                                    <option key={m} value={m}>
                                                        {m}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                    )}
                                    <td data-label={L.amount} className={`card-full ${errs?.amount ? "bg-error/20" : ""}`}>
                                        <input
                                            type="number"
                                            step="any"
                                            inputMode="decimal"
                                            className="xl-input xl-num"
                                            {...register(`rows.${index}.amount`)}
                                            onKeyDown={(e) => onAmountKeyDown(e, index)}
                                        />
                                    </td>
                                    <td className="card-corner text-center">
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-xs text-error"
                                            title={L.removeRow}
                                            disabled={fields.length === 1}
                                            onClick={() => remove(index)}
                                        >
                                            <FaTrash></FaTrash>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colSpan={2 + (perRowDate ? 1 : 0) + (hasRef || isLoan ? 1 : 0) + (showTags ? 1 : 0) + (showPayment ? 1 : 0)} className="max-md:!hidden text-right font-semibold">
                                {L.total}
                            </td>
                            <td data-label={L.total} className="card-full xl-num font-semibold">{fmt(total)}</td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* on phones the buttons stay above the keyboard while typing */}
            <div className="flex flex-wrap gap-2 items-center max-md:sticky max-md:z-10 max-md:bg-base-100 max-md:border-t max-md:border-base-300 max-md:-mx-3 max-md:px-3 max-md:py-2" style={{ bottom: keyboard }}>
                <button type="button" className="btn btn-outline btn-sm gap-1" onClick={addRow}>
                    <FaPlus></FaPlus> {L.addRow}
                </button>
                <span className="text-xs opacity-60 max-md:hidden">{L.draftSavedHint}</span>
                <button type="submit" className="btn btn-primary btn-sm ml-auto min-w-24" disabled={saving}>
                    {saving ? <span className="loading loading-spinner loading-xs"></span> : L.save}
                </button>
            </div>
            <p className="text-xs opacity-60 md:hidden">{L.draftSavedHint}</p>
        </form>
    );
};

export default EntryForm;
