import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaFileExcel, FaFilePdf } from "react-icons/fa";
import toast from "react-hot-toast";
import EditEntryModal from "../../Components/EditEntryModal";
import Panel from "../../Components/Panel";
import PrintHeader from "../../Components/PrintHeader";
import CategoryBarChart from "../../Components/Charts/CategoryBarChart";
import DayBarChart from "../../Components/Charts/DayBarChart";
import EntryTables from "./EntryTables";
import SummaryPanel from "./SummaryPanel";
import CashCountPanel from "./CashCountPanel";
import BudgetPanel from "../../Components/BudgetPanel";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import useMediaQuery from "../../Hooks/useMediaQuery";
import { exportMonthExcel } from "../../utils/exportExcel";
import { localizeMonth } from "../../utils/localize";
import printAsPdf from "../../utils/print";

const shiftMonth = (monthKey, delta) => {
    const [y, m] = monthKey.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const MonthReport = () => {
    const { L, lang, today, categoryById, sourceById, settings } = useSite();
    const [monthKey, setMonthKey] = useState(today.slice(0, 7));
    const [raw, setRaw] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(null);
    const wide = useMediaQuery("(min-width: 1280px)");

    // silent = reload after a small edit without dimming the whole page
    const load = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await api.get("/reports/month", { params: { month: monthKey } });
            setRaw(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [monthKey]);

    // direct cell edit in the tables: change one field of one entry
    const patchEntry = async (id, patch) => {
        try {
            await api.patch(`/entries/${id}`, patch);
            toast.success(L.saved);
            await load(true);
            return true;
        } catch (err) {
            toast.error(getErrorMessage(err));
            return false;
        }
    };

    useEffect(() => {
        load();
    }, [load]);

    // category / source names follow the selected language
    const report = useMemo(() => localizeMonth(raw, lang), [raw, lang]);

    const saveMonth = async (partial) => {
        try {
            await api.put(`/months/${monthKey}`, partial);
            toast.success(L.saved);
            load();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const [y, m] = monthKey.split("-").map(Number);
    const title = new Date(y, m - 1, 1).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { month: "long", year: "numeric" });

    // wide screen: the charts sit under the income tables; smaller screens: at the bottom of the page
    const charts = report && (
        <>
            <Panel title={L.categoryBreakdown} bodyClass="p-2">
                <CategoryBarChart categories={report.categories}></CategoryBarChart>
            </Panel>
            <Panel title={L.dayWise} bodyClass="p-2">
                <DayBarChart daily={report.daily}></DayBarChart>
            </Panel>
        </>
    );

    return (
        <div className="month-report space-y-3">
            <div className="flex flex-wrap items-center gap-2 print:hidden">
                <h1 className="text-xl font-semibold text-primary mr-2">{L.monthReport}</h1>
                <button type="button" className="btn btn-outline btn-sm btn-square" onClick={() => setMonthKey(shiftMonth(monthKey, -1))}>
                    <FaChevronLeft></FaChevronLeft>
                </button>
                <input
                    type="month"
                    className="input input-bordered input-sm"
                    value={monthKey}
                    onChange={(e) => e.target.value && setMonthKey(e.target.value)}
                    title={title}
                />
                <button type="button" className="btn btn-outline btn-sm btn-square" onClick={() => setMonthKey(shiftMonth(monthKey, 1))}>
                    <FaChevronRight></FaChevronRight>
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMonthKey(today.slice(0, 7))}>
                    {L.thisMonth}
                </button>
                <span className="ml-auto font-semibold">{title}</span>
                <button type="button" className="btn btn-outline btn-sm gap-1" disabled={!report} onClick={() => exportMonthExcel(report, { L, categoryById, sourceById })}>
                    <FaFileExcel></FaFileExcel> {L.exportExcel}
                </button>
                <button type="button" className="btn btn-outline btn-sm gap-1" disabled={!report} onClick={printAsPdf}>
                    <FaFilePdf></FaFilePdf> {L.exportPdf}
                </button>
            </div>
            <PrintHeader title={`${L.monthReport} - ${title}`}></PrintHeader>

            {loading && !report && (
                <div className="flex justify-center py-20">
                    <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
            )}

            {report && (
                <div className={loading ? "opacity-60 pointer-events-none" : ""}>
                    <div className="grid gap-3 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] xl:grid-rows-[auto_1fr] min-[1800px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_340px] min-[1800px]:grid-rows-none xl:items-start">
                        <div className="min-w-0 min-[1800px]:relative min-[1800px]:self-stretch">
                            <EntryTables fill type="expense" rows={report.expenses} total={report.expense} onEdit={setEditing} onPatch={patchEntry}></EntryTables>
                        </div>
                        <div className="space-y-3 min-w-0">
                            <EntryTables type="income" rows={report.incomes} total={report.income.total} onEdit={setEditing} onPatch={patchEntry}></EntryTables>
                            <EntryTables type="withdrawal" rows={report.withdrawalList} total={report.withdrawals.total} onEdit={setEditing} onPatch={patchEntry}></EntryTables>
                            <EntryTables type="inflow" rows={report.inflowList} total={report.inflow.total} onEdit={setEditing} onPatch={patchEntry}></EntryTables>
                            {report.loanList.length > 0 && <EntryTables type="loan" rows={report.loanList} total={0} onEdit={setEditing} onPatch={patchEntry}></EntryTables>}
                            {wide && charts}
                        </div>
                        <div className="space-y-3 min-w-0 order-first xl:order-last xl:col-start-2 xl:row-start-1 xl:row-span-2 min-[1800px]:col-start-3 min-[1800px]:row-span-1">
                            <SummaryPanel report={report} onSave={saveMonth} afterWallet={<CashCountPanel part="count" report={report} onSave={saveMonth}></CashCountPanel>}></SummaryPanel>
                            <CashCountPanel part="checks" report={report} onSave={saveMonth}></CashCountPanel>
                        </div>
                    </div>

                    {settings?.features?.budget && (
                        <div className="mt-3">
                            <BudgetPanel categories={report.categories}></BudgetPanel>
                        </div>
                    )}

                    {!wide && <div className="grid gap-3 grid-cols-1 lg:grid-cols-2 mt-3">{charts}</div>}
                </div>
            )}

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

export default MonthReport;
