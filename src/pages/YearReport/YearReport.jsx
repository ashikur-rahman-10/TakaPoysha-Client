import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaFileExcel, FaFilePdf } from "react-icons/fa";
import toast from "react-hot-toast";
import Panel from "../../Components/Panel";
import PrintHeader from "../../Components/PrintHeader";
import MonthlyOverviewTable from "../../Components/report/MonthlyOverviewTable";
import { CategoryMatrix, SourceMatrix } from "../../Components/report/MatrixTables";
import { BalanceChart, CategoryPie, CategoryStackChart, FocusChart, IncomeExpenseChart, SourceStackChart } from "../../Components/Charts/RangeCharts";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import { exportRangeExcel } from "../../utils/exportExcel";
import printAsPdf from "../../utils/print";
import { monthShort } from "../../utils/dates";
import { localizeRange } from "../../utils/localize";

const YearReport = () => {
    const { L, lang, today } = useSite();
    const [year, setYear] = useState(Number(today.slice(0, 4)));
    const [raw, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get("/reports/year", { params: { year } });
            setData(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [year]);

    useEffect(() => {
        load();
    }, [load]);

    const data = useMemo(() => localizeRange(raw, lang), [raw, lang]);

    const onExcel = () => exportRangeExcel(data, { L, monthLabel: (k) => monthShort(k, lang) });

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 print:hidden">
                <h1 className="text-xl font-semibold text-primary mr-2 w-full sm:w-auto">{L.yearReport}</h1>
                <button type="button" className="btn btn-outline btn-sm btn-square" onClick={() => setYear(year - 1)}>
                    <FaChevronLeft></FaChevronLeft>
                </button>
                <input
                    type="number"
                    className="input input-bordered input-sm flex-1 sm:flex-none sm:w-24 min-w-0"
                    value={year}
                    onChange={(e) => Number(e.target.value) > 1999 && setYear(Number(e.target.value))}
                />
                <button type="button" className="btn btn-outline btn-sm btn-square" onClick={() => setYear(year + 1)}>
                    <FaChevronRight></FaChevronRight>
                </button>
                <div className="flex gap-2 w-full sm:w-auto sm:ml-auto">
                    <button type="button" className="btn btn-outline btn-sm gap-1 flex-1 sm:flex-none" disabled={!data} onClick={onExcel}>
                        <FaFileExcel></FaFileExcel> {L.exportExcel}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm gap-1 flex-1 sm:flex-none" disabled={!data} onClick={printAsPdf}>
                        <FaFilePdf></FaFilePdf> {L.exportPdf}
                    </button>
                </div>
            </div>
            <PrintHeader title={`${L.yearReport} ${year}`}></PrintHeader>

            {loading && !data && (
                <div className="flex justify-center py-20">
                    <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
            )}

            {data && (
                <div className={`space-y-3 ${loading ? "opacity-60 pointer-events-none" : ""}`}>
                    <Panel title={L.monthlyOverview}>
                        <MonthlyOverviewTable data={data}></MonthlyOverviewTable>
                    </Panel>

                    <div className="grid gap-3 grid-cols-1 lg:grid-cols-2">
                        <Panel title={L.cIncomeExpense} bodyClass="p-2">
                            <IncomeExpenseChart months={data.months}></IncomeExpenseChart>
                        </Panel>
                        <Panel title={L.cBalance} bodyClass="p-2">
                            <BalanceChart months={data.months}></BalanceChart>
                        </Panel>
                        <Panel title={L.cCategoryShare} bodyClass="p-2">
                            <CategoryPie categories={data.categories}></CategoryPie>
                        </Panel>
                        {data.focus.length === 0 && (
                            <Panel title={L.cFocus} bodyClass="p-3">
                                <span className="text-sm opacity-70">{L.noFocus}</span>
                            </Panel>
                        )}
                        {data.focus.map((f) => (
                            <Panel key={f.id} title={`${f.name} - ${L.perMonth}`} bodyClass="p-2">
                                <FocusChart months={data.months} category={f}></FocusChart>
                            </Panel>
                        ))}
                    </div>

                    <Panel title={L.categoryByMonth}>
                        <CategoryMatrix data={data}></CategoryMatrix>
                    </Panel>
                    <Panel title={L.cCategoryMonth} bodyClass="p-2">
                        <CategoryStackChart categories={data.categories} months={data.months}></CategoryStackChart>
                    </Panel>
                    <Panel title={L.incomeBySource}>
                        <SourceMatrix data={data} kind="income"></SourceMatrix>
                    </Panel>
                    <Panel title={L.cSource} bodyClass="p-2">
                        <SourceStackChart sources={data.sources.filter((s) => s.kind === "income")} months={data.months}></SourceStackChart>
                    </Panel>
                    <Panel title={L.inflowBySource}>
                        <SourceMatrix data={data} kind="inflow"></SourceMatrix>
                    </Panel>
                </div>
            )}
        </div>
    );
};

export default YearReport;
