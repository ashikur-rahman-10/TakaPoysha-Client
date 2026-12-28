import React, { useState } from "react";
import { FaDownload, FaTrash, FaUpload } from "react-icons/fa";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import { saveFile } from "../../utils/saveFile";

const section = "font-semibold text-primary border-b border-base-300 pb-1 mb-3";

// Download a JSON backup, restore from a backup, delete all entries
const DataSettings = () => {
    const { L, reloadCatalog, reloadSettings, fmt } = useSite();
    const [confirmText, setConfirmText] = useState("");
    const [backupFile, setBackupFile] = useState(null); // { name, data } chosen for restore
    const [restoreMode, setRestoreMode] = useState("merge");
    const [withSettings, setWithSettings] = useState(true);
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); // local date
    const [period, setPeriod] = useState("full"); // full | month | year | dates
    const [month, setMonth] = useState(today.slice(0, 7));
    const [year, setYear] = useState(today.slice(0, 4));
    const [fromDate, setFromDate] = useState(`${today.slice(0, 8)}01`);
    const [toDate, setToDate] = useState(today);
    const [downloading, setDownloading] = useState(false);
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

    // { from, to, label } of the chosen period, {} for a full backup, null when the choice is incomplete
    const chosen = () => {
        if (period === "full") return {};
        if (period === "month") {
            if (!/^\d{4}-\d{2}$/.test(month)) return null;
            const [y, m] = month.split("-").map(Number);
            return { from: `${month}-01`, to: `${month}-${new Date(y, m, 0).getDate()}`, label: month };
        }
        if (period === "year") return /^\d{4}$/.test(year) ? { from: `${year}-01-01`, to: `${year}-12-31`, label: year } : null;
        return fromDate && toDate && fromDate <= toDate ? { from: fromDate, to: toDate, label: `${fromDate}_to_${toDate}` } : null;
    };

    const downloadBackup = async () => {
        const range = chosen();
        if (!range) return toast.error(L.backupBadPeriod);
        setDownloading(true);
        try {
            const res = await api.get("/export/all", { params: range.from ? { from: range.from, to: range.to } : {} });
            // an older server ignores the dates and sends everything: do not call that a period backup
            if (range.from && !res.data.data.range) return toast.error(L.backupNeedsUpdate);
            const blob = new Blob([JSON.stringify(res.data.data)], { type: "application/json" });
            await saveFile(`takapoysha-backup-${range.label ? `${range.label}` : `full-${today}`}.json`, blob);
            if (range.from) return;
            const stamp = new Date().toISOString();
            setLastBackup(stamp);
            try {
                localStorage.setItem("lastBackup", stamp);
            } catch (err) {
                /* storage blocked: only the reminder is lost */
            }
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setDownloading(false);
        }
    };

    const onPickBackup = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // so the same file can be chosen again
        if (!file) return;
        setRestoreResult(null);
        setRestoreText("");
        try {
            const data = JSON.parse(await file.text());
            if (data?.app !== "TakaPoysha" || !Array.isArray(data.entries) || !Array.isArray(data.categories)) throw new Error("not a backup");
            if (new Blob([JSON.stringify(data)]).size > 4.4 * 1024 * 1024) return toast.error(L.backupTooBig); // what is really uploaded
            setRestoreMode("merge");
            setBackupFile({ name: file.name, data });
        } catch (err) {
            setBackupFile(null);
            toast.error(L.badBackupFile);
        }
    };

    const runRestore = async () => {
        setRestoring(true);
        try {
            const res = await api.post("/restore", { mode: restoreMode, settings: withSettings, backup: backupFile.data });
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
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    return (
        <div className="space-y-8 max-w-4xl">
            <section>
                <h3 className={section}>{L.backupTitle}</h3>
                <p className="text-sm opacity-80 mb-3">{L.backupHelp}</p>
                <div className="flex flex-wrap items-end gap-2 mb-3">
                    <select className="select select-bordered select-sm w-full sm:w-auto" value={period} onChange={(e) => setPeriod(e.target.value)}>
                        <option value="full">{L.backupFull}</option>
                        <option value="year">{L.backupByYear}</option>
                        <option value="month">{L.backupByMonth}</option>
                        <option value="dates">{L.backupByDates}</option>
                    </select>
                    {period === "month" && <input type="month" className="input input-bordered input-sm w-full sm:w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />}
                    {period === "year" && <input type="number" min="2000" max="2100" className="input input-bordered input-sm w-full sm:w-28" value={year} onChange={(e) => setYear(e.target.value)} />}
                    {period === "dates" && (
                        <>
                            <input type="date" className="input input-bordered input-sm w-full sm:w-auto" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                            <input type="date" className="input input-bordered input-sm w-full sm:w-auto" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                        </>
                    )}
                </div>
                <button type="button" className="btn btn-outline btn-sm gap-1" onClick={downloadBackup} disabled={downloading}>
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
                            <div className="font-semibold">{info.range ? L.backupPeriod.replace("{from}", info.range.from).replace("{to}", info.range.to) : L.backupFull}</div>
                        </div>
                        <label className="label cursor-pointer justify-start gap-3">
                            <input type="radio" name="restoreMode" className="radio radio-sm" checked={restoreMode === "merge"} onChange={() => setRestoreMode("merge")} />
                            <span className="label-text">{L.restoreMerge}</span>
                        </label>
                        <label className="label cursor-pointer justify-start gap-3">
                            <input type="radio" name="restoreMode" className="radio radio-sm" checked={restoreMode !== "merge"} onChange={() => setRestoreMode(info.range ? "replacePeriod" : "replace")} />
                            <span className="label-text">{info.range ? L.restoreReplacePeriod : L.restoreReplace}</span>
                        </label>
                        {restoreMode !== "replace" && (
                            <label className="label cursor-pointer justify-start gap-3">
                                <input type="checkbox" className="checkbox checkbox-sm" checked={withSettings} onChange={(e) => setWithSettings(e.target.checked)} />
                                <span className="label-text">{L.restoreSettings}</span>
                            </label>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                            {restoreMode !== "merge" && (
                                <input className="input input-bordered input-sm w-full sm:w-auto" placeholder={L.restoreConfirmType} value={restoreText} onChange={(e) => setRestoreText(e.target.value)} />
                            )}
                            <button
                                type="button"
                                className={`btn btn-sm gap-1 ${restoreMode !== "merge" ? "btn-error" : "btn-primary"}`}
                                disabled={restoring || (restoreMode !== "merge" && restoreText !== "RESTORE")}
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
                    <input className="input input-bordered input-sm w-full sm:w-auto" placeholder={L.deleteAllType} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
                    <button type="button" className="btn btn-error btn-sm gap-1" disabled={confirmText !== "DELETE"} onClick={deleteAll}>
                        <FaTrash></FaTrash> {L.deleteAllBtn}
                    </button>
                </div>
            </section>
        </div>
    );
};

export default DataSettings;
