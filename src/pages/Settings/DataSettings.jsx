import React, { useMemo, useState } from "react";
import { FaDownload, FaFileImport, FaTrash, FaUpload } from "react-icons/fa";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import { CATEGORY_NAMES, NEW_SOURCE_DEFAULTS, SOURCE_NAMES, categoryKeyOf, findByNames, parseExcel, resolveSourceId, sourceKeyOf } from "../../utils/importExcel";

const section = "font-semibold text-primary border-b border-base-300 pb-1 mb-3";
const WITHDRAWAL = "__withdrawal";
const REPAY_IN = "__repay_in"; // someone paid back money you lent: a loan, not income

// "Lima (Net Bill)" -> person "Lima", note "Net Bill"
const splitPerson = (label) => {
    const m = (label || "").match(/^(.*?)\s*\((.*)\)\s*$/);
    return m ? { person: m[1].trim() || label, note: m[2].trim() } : { person: (label || "").trim(), note: "" };
};

// Import the old Excel file (preview first, then save), download a JSON backup, delete all entries
const DataSettings = () => {
    const { L, categories, sources, reloadCatalog, reloadSettings, fmt } = useSite();
    const [months, setMonths] = useState(null);
    const [reading, setReading] = useState(false);
    const [overrides, setOverrides] = useState({});
    const [srcChoice, setSrcChoice] = useState({});
    const [salaries, setSalaries] = useState({});
    const [applyOpening, setApplyOpening] = useState(true);
    const [applyAdjustments, setApplyAdjustments] = useState(true);
    const [importing, setImporting] = useState(false);
    const [result, setResult] = useState(null);
    const [confirmText, setConfirmText] = useState("");
    const [backupFile, setBackupFile] = useState(null); // { name, data } chosen for restore
    const [restoreMode, setRestoreMode] = useState("merge");
    const [restoreText, setRestoreText] = useState("");
    const [restoring, setRestoring] = useState(false);
    const [restoreResult, setRestoreResult] = useState(null);
    const [lastBackup, setLastBackup] = useState(() => {
        try {
            return localStorage.getItem("lastBackup") || "";
        } catch (err) {
            return "";
        }
    });

    const activeCategories = categories.filter((c) => c.isActive);
    const incomeSources = sources.filter((s) => s.isActive && s.kind === "income");
    const inflowSources = sources.filter((s) => s.isActive && s.kind === "inflow");
    const sourceById = useMemo(() => Object.fromEntries(sources.map((s) => [s._id, s])), [sources]);

    // The user's category / source that matches each default name
    const catIdByKey = useMemo(() => {
        const map = {};
        Object.keys(CATEGORY_NAMES).forEach((key) => {
            map[key] = findByNames(categories, CATEGORY_NAMES[key])?._id || "";
        });
        return map;
    }, [categories]);
    const srcIdByKey = useMemo(() => {
        const map = {};
        Object.keys(SOURCE_NAMES).forEach((key) => {
            map[key] = findByNames(sources, SOURCE_NAMES[key])?._id || "";
        });
        return map;
    }, [sources]);

    const autoCategory = (description) => catIdByKey[categoryKeyOf(description)] || catIdByKey.other || "";
    const categoryOf = (description) => overrides[description.toLowerCase()] || autoCategory(description);

    // Old "Withdrawal list" label -> what it becomes. Salary = bank withdrawal; Bonus / Incentive = income; the rest = other cash in.
    const autoSource = (label) => {
        const key = sourceKeyOf(label);
        if (key === "salary") return WITHDRAWAL;
        return resolveSourceId(key, sources, srcIdByKey);
    };
    const sourceOf = (label) => srcChoice[label] || autoSource(label);

    // descriptions that fell into "Other" (needs a look)
    const review = useMemo(() => {
        if (!months) return [];
        const map = {};
        months.forEach((mo) =>
            mo.expenses.forEach((e) => {
                if (categoryKeyOf(e.description) !== "other" && catIdByKey[categoryKeyOf(e.description)]) return;
                const k = e.description.toLowerCase();
                map[k] = map[k] || { key: k, description: e.description, count: 0, total: 0 };
                map[k].count += 1;
                map[k].total += e.amount;
            })
        );
        return Object.values(map).sort((a, b) => b.total - a.total);
    }, [months, catIdByKey]);

    const sourceLabels = useMemo(() => {
        if (!months) return [];
        return [...new Set(months.flatMap((mo) => mo.incomes.map((i) => i.sourceLabel)))];
    }, [months]);

    const onFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setReading(true);
        setResult(null);
        try {
            const parsed = parseExcel(await file.arrayBuffer());
            if (parsed.length === 0) toast.error(L.noMonthsFound);
            setMonths(parsed.length ? parsed : null);
            setOverrides({});
            setSrcChoice({});
            setSalaries(Object.fromEntries(parsed.map((mo) => [mo.monthKey, mo.salary ?? 0])));
        } catch (err) {
            toast.error(err.message);
        } finally {
            setReading(false);
            e.target.value = "";
        }
    };

    const runImport = async () => {
        // 1) every kind of money in the file needs a source. Create the missing default ones.
        const created = {}; // key -> source
        const needed = new Set();
        sourceLabels.forEach((label) => {
            const key = sourceKeyOf(label);
            if (key !== "salary" && !srcChoice[label] && !resolveSourceId(key, sources, srcIdByKey)) needed.add(key);
        });
        const salarySource = resolveSourceId("salary", sources, srcIdByKey);
        if (!salarySource && months.some((mo) => Number(salaries[mo.monthKey]) > 0)) needed.add("salary");
        try {
            for (const key of needed) {
                const res = await api.post("/income-sources", NEW_SOURCE_DEFAULTS[key]);
                created[key] = res.data.data;
            }
            if (needed.size) await reloadCatalog();
        } catch (err) {
            return toast.error(`${L.addSource}: ${getErrorMessage(err)}`);
        }
        const lookup = (id) => sourceById[id] || Object.values(created).find((c) => c._id === id);
        const choiceOf = (label) => {
            if (srcChoice[label]) return srcChoice[label];
            const key = sourceKeyOf(label);
            if (key === "salary") return WITHDRAWAL;
            return resolveSourceId(key, sources, srcIdByKey) || created[key]?._id || "";
        };

        // 2) every label must now point to a real source
        const unresolved = sourceLabels.filter((label) => ![WITHDRAWAL, REPAY_IN].includes(choiceOf(label)) && !lookup(choiceOf(label)));
        if (unresolved.length) return toast.error(`${L.selectSource}: ${unresolved.map((l) => l || L.blank).join(", ")}`);

        const entries = [];
        for (const mo of months) {
            for (const x of mo.expenses) {
                const categoryId = categoryOf(x.description);
                if (!categoryId) return toast.error(L.selectCategory);
                entries.push({ type: "expense", dateKey: x.dateKey, categoryId, description: x.noLabel ? "" : x.description, amount: x.amount });
            }

            // monthly salary -> income that lands in the bank
            const salary = Number(salaries[mo.monthKey]) || 0;
            const salaryId = salarySource || created.salary?._id;
            if (salary > 0) {
                if (!salaryId) return toast.error(L.selectIncomeSource);
                entries.push({ type: "income", dateKey: `${mo.monthKey}-01`, sourceId: salaryId, description: "", amount: salary });
            }

            // the old "Withdrawal" list: every row put money into the wallet
            for (const x of mo.incomes) {
                const choice = choiceOf(x.sourceLabel);
                if (choice === WITHDRAWAL) {
                    entries.push({ type: "withdrawal", dateKey: x.dateKey, description: "", amount: x.amount });
                    continue;
                }
                if (choice === REPAY_IN) {
                    const { person, note } = splitPerson(x.sourceLabel);
                    if (!person) return toast.error(`${L.person}: ${L.blank}`);
                    entries.push({ type: "repay_in", dateKey: x.dateKey, person, description: note, amount: x.amount });
                    continue;
                }
                const src = lookup(choice);
                if (!src) return toast.error(`${L.selectSource}: ${x.sourceLabel || L.blank}`);
                if (src.kind === "inflow") {
                    entries.push({ type: "inflow", dateKey: x.dateKey, sourceId: src._id, description: sourceKeyOf(x.sourceLabel) === "otherIn" ? x.sourceLabel : "", amount: x.amount });
                } else {
                    // income (bonus, incentive): earned in the bank, then taken out into the wallet
                    entries.push({ type: "income", dateKey: x.dateKey, sourceId: src._id, description: "", amount: x.amount });
                    if (src.receivedIn !== "wallet") entries.push({ type: "withdrawal", dateKey: x.dateKey, description: x.sourceLabel || "", amount: x.amount });
                }
            }
        }

        const valid = entries.filter((x) => Number.isFinite(Number(x.amount)) && Number(x.amount) !== 0);
        if (valid.length !== entries.length) toast(`${entries.length - valid.length} rows with amount 0 were skipped`);

        const payload = {
            entries: valid,
            months: applyAdjustments
                ? months.filter((mo) => mo.adjustment !== 0).map((mo) => ({ monthKey: mo.monthKey, adjustment: { amount: mo.adjustment, note: "Imported: carry-over difference in the old file" } }))
                : [],
            openingBalance: applyOpening ? { amount: months[0].prevLabel ?? 0, date: `${months[0].monthKey}-01` } : null,
        };

        setImporting(true);
        try {
            const res = await api.post("/import", payload);
            const check = await api.get("/reports/range", { params: { fromMonth: months[0].monthKey, toMonth: months[months.length - 1].monthKey } });
            const byKey = Object.fromEntries(check.data.data.months.map((m) => [m.monthKey, m]));
            setResult({
                ...res.data.data,
                rows: months.map((mo) => ({
                    monthKey: mo.monthKey,
                    fileExpense: mo.expenseTotal,
                    appExpense: byKey[mo.monthKey].expense,
                    fileIncome: mo.incomeTotal,
                    appIncome: byKey[mo.monthKey].walletIn,
                })),
            });
            setMonths(null);
            toast.success(L.importDone);
            await Promise.all([reloadCatalog(), reloadSettings()]);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setImporting(false);
        }
    };

    const downloadBackup = async () => {
        try {
            const res = await api.get("/export/all");
            const blob = new Blob([JSON.stringify(res.data.data, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `takapoysha-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            const stamp = new Date().toISOString();
            setLastBackup(stamp);
            try {
                localStorage.setItem("lastBackup", stamp);
            } catch (err) {
                /* storage blocked: only the reminder is lost */
            }
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const onPickBackup = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // so the same file can be chosen again
        if (!file) return;
        setRestoreResult(null);
        setRestoreText("");
        if (file.size > 4 * 1024 * 1024) return toast.error(L.backupTooBig);
        try {
            const data = JSON.parse(await file.text());
            if (data?.app !== "TakaPoysha" || !Array.isArray(data.entries) || !Array.isArray(data.categories)) throw new Error("not a backup");
            setBackupFile({ name: file.name, data });
        } catch (err) {
            setBackupFile(null);
            toast.error(L.badBackupFile);
        }
    };

    const runRestore = async () => {
        setRestoring(true);
        try {
            const res = await api.post("/restore", { mode: restoreMode, backup: backupFile.data });
            setRestoreResult(res.data.data);
            setBackupFile(null);
            setRestoreText("");
            toast.success(L.restoreDone);
            await Promise.all([reloadCatalog(), reloadSettings()]);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setRestoring(false);
        }
    };

    const backupDays = lastBackup ? Math.floor((Date.now() - new Date(lastBackup).getTime()) / 86400000) : null;
    const info = backupFile && backupFile.data;

    const deleteAll = async () => {
        try {
            await api.post("/entries/delete-all", { confirm: "DELETE" });
            toast.success(L.deletedAll);
            setConfirmText("");
            setResult(null);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const catSelect = (value, onChange) => (
        <select className="select select-bordered select-xs w-full" value={value} onChange={(e) => onChange(e.target.value)}>
            {activeCategories.map((c) => (
                <option key={c._id} value={c._id}>
                    {c.name}
                </option>
            ))}
        </select>
    );

    return (
        <div className="space-y-8 max-w-4xl">
            <section>
                <h3 className={section}>{L.importTitle}</h3>
                <p className="text-sm opacity-80 mb-2">{L.importHelp}</p>
                <p className="text-sm opacity-80 mb-3">{L.importModelHelp}</p>
                <input type="file" accept=".xlsx,.xlsm" className="file-input file-input-bordered file-input-sm w-full max-w-xs" onChange={onFile} disabled={reading || importing} />
                {reading && <span className="loading loading-spinner loading-sm ml-3"></span>}

                {months && (
                    <div className="mt-4 space-y-5">
                        <div>
                            <div className="font-semibold mb-1">
                                {L.monthsFound}: {fmt(months.length)}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="xl-table">
                                    <thead>
                                        <tr>
                                            <th>{L.monthCol}</th>
                                            <th>{L.expensesCount}</th>
                                            <th>{L.expense}</th>
                                            <th>{L.incomeRows}</th>
                                            <th>{L.walletWithdrawn}</th>
                                            <th>{L.salaryInFile}</th>
                                            <th>{L.oldOpening}</th>
                                            <th>{L.adjustmentShort}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {months.map((mo) => (
                                            <tr key={mo.monthKey}>
                                                <td className="font-semibold">{mo.monthKey}</td>
                                                <td className="xl-num">{fmt(mo.expenses.length)}</td>
                                                <td className="xl-num">{fmt(mo.expenseTotal)}</td>
                                                <td className="xl-num">{fmt(mo.incomes.length)}</td>
                                                <td className="xl-num">{fmt(mo.incomeTotal)}</td>
                                                <td className="w-32">
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        className="xl-input xl-num"
                                                        value={salaries[mo.monthKey] ?? 0}
                                                        onChange={(e) => setSalaries({ ...salaries, [mo.monthKey]: e.target.value })}
                                                    />
                                                </td>
                                                <td className="xl-num">{mo.prevLabel === null ? "-" : fmt(mo.prevLabel)}</td>
                                                <td className={`xl-num ${mo.adjustment ? "text-warning font-semibold" : ""}`}>{mo.adjustment ? fmt(mo.adjustment) : "-"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div>
                            <div className="font-semibold mb-1">{L.mapSources}</div>
                            <div className="overflow-x-auto">
                                <table className="xl-table">
                                    <thead>
                                        <tr>
                                            <th>{L.oldSource}</th>
                                            <th>{L.importAs}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sourceLabels.map((label) => (
                                            <tr key={label || "blank"}>
                                                <td>{label || L.blank}</td>
                                                <td>
                                                    <select
                                                        className={`select select-bordered select-xs w-full ${sourceOf(label) ? "" : "select-warning"}`}
                                                        value={sourceOf(label)}
                                                        onChange={(e) => setSrcChoice({ ...srcChoice, [label]: e.target.value })}
                                                    >
                                                        <option value="">{L.selectSource}</option>
                                                        <option value={WITHDRAWAL}>{L.mapWithdrawal}</option>
                                                        <option value={REPAY_IN}>{L.mapLoanBack}</option>
                                                        <optgroup label={L.incomeSection}>
                                                            {incomeSources.map((s) => (
                                                                <option key={s._id} value={s._id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                        <optgroup label={L.otherCashIn}>
                                                            {inflowSources.map((s) => (
                                                                <option key={s._id} value={s._id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    </select>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {review.length > 0 && (
                            <div>
                                <div className="font-semibold">{L.reviewDesc}</div>
                                <p className="text-xs opacity-70 mb-1">{L.reviewHelp}</p>
                                <div className="overflow-x-auto max-h-80">
                                    <table className="xl-table">
                                        <thead>
                                            <tr>
                                                <th>{L.description}</th>
                                                <th>{L.count}</th>
                                                <th>{L.amount}</th>
                                                <th className="w-56">{L.category}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {review.slice(0, 80).map((r) => (
                                                <tr key={r.key}>
                                                    <td>{r.description}</td>
                                                    <td className="xl-num">{fmt(r.count)}</td>
                                                    <td className="xl-num">{fmt(r.total)}</td>
                                                    <td>{catSelect(categoryOf(r.description), (v) => setOverrides({ ...overrides, [r.key]: v }))}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        <div className="space-y-1">
                            <label className="label cursor-pointer justify-start gap-3">
                                <input type="checkbox" className="checkbox checkbox-sm" checked={applyOpening} onChange={(e) => setApplyOpening(e.target.checked)} />
                                <span className="label-text">{L.applyOpening}</span>
                            </label>
                            <label className="label cursor-pointer justify-start gap-3">
                                <input type="checkbox" className="checkbox checkbox-sm" checked={applyAdjustments} onChange={(e) => setApplyAdjustments(e.target.checked)} />
                                <span className="label-text">{L.applyAdjustments}</span>
                            </label>
                        </div>

                        <button type="button" className="btn btn-primary btn-sm gap-1" onClick={runImport} disabled={importing}>
                            {importing ? <span className="loading loading-spinner loading-xs"></span> : <FaFileImport></FaFileImport>}
                            {importing ? L.importing : L.importNow}
                        </button>
                    </div>
                )}

                {result && (
                    <div className="mt-4 space-y-3">
                        <div className="alert alert-success text-sm py-2">
                            {L.importDone}. {L.inserted}: {fmt(result.inserted)}, {L.skippedDup}: {fmt(result.skipped)}
                        </div>
                        <div className="font-semibold">{L.verifyTitle}</div>
                        <div className="overflow-x-auto">
                            <table className="xl-table">
                                <thead>
                                    <tr>
                                        <th>{L.monthCol}</th>
                                        <th>
                                            {L.expense} ({L.fileTotal})
                                        </th>
                                        <th>
                                            {L.expense} ({L.appTotal})
                                        </th>
                                        <th>
                                            {L.walletWithdrawn} ({L.fileTotal})
                                        </th>
                                        <th>
                                            {L.walletWithdrawn} ({L.appTotal})
                                        </th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {result.rows.map((r) => {
                                        const ok = Math.abs(r.fileExpense - r.appExpense) < 0.01 && Math.abs(r.fileIncome - r.appIncome) < 0.01;
                                        return (
                                            <tr key={r.monthKey}>
                                                <td className="font-semibold">{r.monthKey}</td>
                                                <td className="xl-num">{fmt(r.fileExpense)}</td>
                                                <td className="xl-num">{fmt(r.appExpense)}</td>
                                                <td className="xl-num">{fmt(r.fileIncome)}</td>
                                                <td className="xl-num">{fmt(r.appIncome)}</td>
                                                <td className="text-center">
                                                    <span className={`badge badge-sm ${ok ? "badge-success" : "badge-error"}`}>{ok ? L.statusOk : L.statusDiff}</span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </section>

            <section>
                <h3 className={section}>{L.backupTitle}</h3>
                <p className="text-sm opacity-80 mb-3">{L.backupHelp}</p>
                <button type="button" className="btn btn-outline btn-sm gap-1" onClick={downloadBackup}>
                    <FaDownload></FaDownload> {L.downloadBackup}
                </button>
                <p className={`text-xs mt-2 ${backupDays === null || backupDays > 30 ? "text-warning" : "opacity-70"}`}>
                    {backupDays === null ? L.neverBackedUp : backupDays > 30 ? L.backupOld.replace("{days}", fmt(backupDays)) : L.lastBackup.replace("{date}", new Date(lastBackup).toLocaleDateString())}
                </p>
            </section>

            <section>
                <h3 className={section}>{L.restoreTitle}</h3>
                <p className="text-sm opacity-80 mb-3">{L.restoreHelp}</p>
                <label className="btn btn-outline btn-sm gap-1">
                    <FaUpload></FaUpload> {L.chooseBackup}
                    <input type="file" accept=".json,application/json" className="hidden" onChange={onPickBackup} />
                </label>

                {info && (
                    <div className="mt-3 space-y-3">
                        <div className="text-sm">
                            <b>{backupFile.name}</b>
                            <br />
                            {L.backupInfo
                                .replace("{date}", info.exportedAt ? new Date(info.exportedAt).toLocaleDateString() : "?")
                                .replace("{entries}", fmt(info.entries.length))
                                .replace("{categories}", fmt(info.categories.length))
                                .replace("{sources}", fmt((info.incomeSources || []).length))
                                .replace("{months}", fmt((info.monthlyRecords || []).length))}
                        </div>
                        <label className="label cursor-pointer justify-start gap-3">
                            <input type="radio" name="restoreMode" className="radio radio-sm" checked={restoreMode === "merge"} onChange={() => setRestoreMode("merge")} />
                            <span className="label-text">{L.restoreMerge}</span>
                        </label>
                        <label className="label cursor-pointer justify-start gap-3">
                            <input type="radio" name="restoreMode" className="radio radio-sm" checked={restoreMode === "replace"} onChange={() => setRestoreMode("replace")} />
                            <span className="label-text">{L.restoreReplace}</span>
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                            {restoreMode === "replace" && (
                                <input className="input input-bordered input-sm" placeholder={L.restoreConfirmType} value={restoreText} onChange={(e) => setRestoreText(e.target.value)} />
                            )}
                            <button
                                type="button"
                                className={`btn btn-sm gap-1 ${restoreMode === "replace" ? "btn-error" : "btn-primary"}`}
                                disabled={restoring || (restoreMode === "replace" && restoreText !== "RESTORE")}
                                onClick={runRestore}
                            >
                                {restoring ? <span className="loading loading-spinner loading-xs"></span> : <FaUpload></FaUpload>}
                                {restoring ? L.restoring : L.restoreBtn}
                            </button>
                        </div>
                    </div>
                )}

                {restoreResult && (
                    <div className="alert alert-success text-sm py-2 mt-3">
                        {L.restoreDone}.{" "}
                        {L.restoreResult
                            .replace("{entries}", fmt(restoreResult.entries))
                            .replace("{dup}", fmt(restoreResult.skippedDuplicates))
                            .replace("{bad}", fmt(restoreResult.skippedInvalid))
                            .replace("{cats}", fmt(restoreResult.categories))
                            .replace("{srcs}", fmt(restoreResult.incomeSources))}
                    </div>
                )}
            </section>

            <section>
                <h3 className="font-semibold text-error border-b border-error/40 pb-1 mb-3">{L.dangerZone}</h3>
                <div className="font-semibold">{L.deleteAllTitle}</div>
                <p className="text-sm opacity-80 mb-2">{L.deleteAllHelp}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <input className="input input-bordered input-sm" placeholder={L.deleteAllType} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
                    <button type="button" className="btn btn-error btn-sm gap-1" disabled={confirmText !== "DELETE"} onClick={deleteAll}>
                        <FaTrash></FaTrash> {L.deleteAllBtn}
                    </button>
                </div>
            </section>
        </div>
    );
};

export default DataSettings;
