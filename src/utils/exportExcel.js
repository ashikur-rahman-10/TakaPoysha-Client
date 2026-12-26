import * as XLSX from "xlsx";
import { saveFile } from "./saveFile";

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const saveWorkbook = (wb, filename) => saveFile(filename, new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })], { type: XLSX_MIME }));

const addSheet = (wb, name, rows, cols) => {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = cols.map((w) => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
};

// Month report -> Expenses, Income, Withdrawals, Other cash in and Summary sheets
// (numbers stay numbers, so Excel can add them up)
export const exportMonthExcel = (report, { L, categoryById, sourceById }) => {
    const wb = XLSX.utils.book_new();

    const list = (rows, refName, refLabel, noteLabel) => {
        const out = [[L.date, ...(refLabel ? [refLabel] : []), noteLabel, L.amount]];
        rows.forEach((e) => out.push([e.dateKey, ...(refLabel ? [refName(e)] : []), e.description, e.amount]));
        return out;
    };
    const expenseRows = list(report.expenses, (e) => categoryById[e.categoryId]?.name || "", L.category, L.description);
    expenseRows.push([], [L.total, "", "", report.expense]);
    addSheet(wb, L.expensesTable, expenseRows, [12, 24, 32, 12]);

    const incomeRows = list(report.incomes, (e) => sourceById[e.sourceId]?.name || "", L.source, L.note);
    incomeRows.push([], [L.total, "", "", report.income.total]);
    addSheet(wb, L.incomeTable, incomeRows, [12, 24, 32, 12]);

    const wdRows = list(report.withdrawalList, null, null, L.note);
    wdRows.push([], [L.total, "", report.withdrawals.total]);
    addSheet(wb, L.withdrawals, wdRows, [12, 32, 12]);

    const inRows = list(report.inflowList, (e) => sourceById[e.sourceId]?.name || "", L.source, L.note);
    inRows.push([], [L.total, "", "", report.inflow.total]);
    addSheet(wb, L.otherCashIn, inRows, [12, 24, 32, 12]);

    const loanRows = [[L.date, L.type, L.person, L.note, L.amount]];
    report.loanList.forEach((e) => loanRows.push([e.dateKey, L[{ lend: "loanGiven", repay_in: "loanBack", borrow: "loanTaken", repay_out: "loanRepaid" }[e.type]], e.person, e.description, e.amount]));
    addSheet(wb, L.loans, loanRows, [12, 20, 24, 28, 12]);

    const { bank, wallet } = report;
    const s = [[L.monthSummary, report.monthKey], [], [L.incomeSection, ""]];
    report.income.bySource.filter((x) => x.amount).forEach((x) => s.push([x.name, x.amount]));
    s.push([L.totalIncome, report.income.total], [], [L.bankSection, ""]);
    s.push([L.bankOpening, bank.opening], [L.bankIncomeIn, bank.income], [L.bankWithdrawn, bank.withdrawals], [L.bankExpense, bank.expense || 0], [L.bankLeft, bank.closing], [], [L.walletSection, ""]);
    s.push([L.walletOpening, wallet.opening], [L.walletWithdrawn, wallet.withdrawals], [L.walletOtherIn, wallet.inflow]);
    report.inflow.bySource.filter((x) => x.amount).forEach((x) => s.push([`   ${x.name}`, x.amount]));
    s.push([L.walletIncomeIn, wallet.income], [L.walletLoanIn, wallet.loanIn], [L.walletLoanOut, wallet.loanOut], [L.adjustment, wallet.adjustment], [L.walletExpense, wallet.expense], [L.walletClosing, wallet.closing], []);
    s.push([L.owedToMe, report.loans.receivable], [L.iOwe, report.loans.payable], []);
    s.push([L.totalExpense, report.expense], [L.savedLabel, report.saved], [L.savingsRate, report.savingsRate], [L.surplusLabel, report.net], [L.totalMoney, report.totalMoney], [L.avgDaily, report.avgDaily], []);
    report.focus.forEach((f) => s.push([`${f.name} - ${L.focusSummary}`, ""], [L.total, f.total], [L.entriesCount, f.count], [L.avgPerEntry, f.avg], [L.shareOfExpense, f.pct]));
    s.push([], [L.categoryBreakdown, L.amount, "%"]);
    report.categories.forEach((c) => s.push([c.name, c.amount, c.pct]));
    s.push([L.uncategorized, report.uncategorized.amount, report.uncategorized.pct], [L.total, report.expense, report.expense ? 1 : 0]);
    s.push([], [L.cashCount, ""], [L.counted, report.cashCount.counted], [L.expected, report.cashCount.expected], [L.difference, report.cashCount.difference]);
    addSheet(wb, L.monthSummary, s, [40, 16, 10]);

    saveWorkbook(wb, `TakaPoysha_${report.monthKey}.xlsx`);
};

// Range / year report -> Monthly overview, Category x Month, Income by source, Other cash in by source
export const exportRangeExcel = (data, { L, monthLabel }) => {
    const wb = XLSX.utils.book_new();
    const head = data.keys.map(monthLabel);
    const t = data.totals;

    const overview = [[L.monthCol, L.income, L.expense, L.surplusShort, L.savedShort, L.withdrawShort, L.inflowShort, L.loansNetShort, L.adjustmentShort, L.bankShort, L.walletShort, L.totalShort, L.owedToMe, L.iOwe, L.wFocus, L.avgDayShort]];
    data.months.forEach((m) => overview.push([monthLabel(m.monthKey), m.income, m.expense, m.net, m.saved, m.withdrawals, m.inflow, m.loanIn - m.loanOut, m.adjustment, m.bankClosing, m.walletClosing, m.totalMoney, m.receivable, m.payable, m.focus, m.avgDaily]));
    overview.push([L.total, t.income, t.expense, t.net, t.saved, t.withdrawals, t.inflow, data.months.reduce((x, m) => x + m.loanIn - m.loanOut, 0), t.adjustment, data.closing.bank, data.closing.wallet, data.closing.total, data.closing.receivable, data.closing.payable, t.focus, ""]);
    addSheet(wb, L.monthlyOverview, overview, [12, 12, 12, 14, 14, 12, 12, 14, 12, 12, 12, 12, 12, 12, 14, 10]);

    const cat = [[L.category, ...head, L.total, L.sharePct]];
    data.categories.forEach((c) => cat.push([c.name, ...c.months, c.total, c.pct]));
    cat.push([L.uncategorized, ...data.uncategorized.months, data.uncategorized.total, ""]);
    cat.push([L.total, ...data.months.map((m) => m.expense), t.expense, ""]);
    addSheet(wb, L.categoryByMonth, cat, [26, ...head.map(() => 10), 12, 10]);

    const sourceSheet = (kind, title, totalOf, grand) => {
        const rows = [[L.source, ...head, L.total]];
        data.sources.filter((s) => s.kind === kind).forEach((s) => rows.push([s.name, ...s.months, s.total]));
        rows.push([L.total, ...data.months.map(totalOf), grand]);
        addSheet(wb, title, rows, [26, ...head.map(() => 10), 12]);
    };
    sourceSheet("income", L.incomeBySource, (m) => m.income, t.income);
    sourceSheet("inflow", L.inflowBySource, (m) => m.inflow, t.inflow);

    saveWorkbook(wb, `TakaPoysha_${data.fromMonth}_${data.toMonth}.xlsx`);
};
