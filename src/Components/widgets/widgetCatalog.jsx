import React from "react";
import MonthlyOverviewTable from "../report/MonthlyOverviewTable";
import { CategoryMatrix } from "../report/MatrixTables";
import FamilyMoney from "../FamilyMoney";
import {
    BalanceChart,
    CategoryPie,
    CategoryStackChart,
    BudgetChart,
    FocusChart,
    IncomeExpenseChart,
    SourceStackChart,
    TopCategories,
} from "../Charts/RangeCharts";

// Every widget the dashboard can show.
//   kind "kpi"   small number cards (a row of cards)        value(data) / text(data, L), tone, statement
//   kind "chart" charts (2 per row on a desktop)            render({ data, config, category })
//   kind "table" tables (full width)                        render({ data })
//   each: "focus" -> one card / chart for every focus category (Transport, ...)
//   statement     -> the month-wise statement that opens when the card is clicked
const inflowKpi = (type, group) => ({
    type,
    kind: "kpi",
    title: (L) => `${L.otherCashIn}: ${L.groups[group]}`,
    value: (data) => data.totals.inflowByGroup[group],
    statement: "inflow",
    group,
});

export const WIDGETS = [
    { type: "kpiIncome", kind: "kpi", title: (L) => L.wIncome, value: (d) => d.totals.income, tone: "success", statement: "income" },
    { type: "kpiExpense", kind: "kpi", title: (L) => L.totalExpense, value: (d) => d.totals.expense, tone: "error", statement: "expense" },
    // what stayed in the bank: Income - Bank withdrawals
    { type: "kpiSaved", kind: "kpi", title: (L) => L.wSaved, value: (d) => d.totals.saved, tone: (d) => (d.totals.saved < 0 ? "error" : "success"), statement: "saved" },
    // Income - Expense (a deficit means you spent more than you earned)
    { type: "kpiNet", kind: "kpi", title: (L) => L.wSurplus, value: (d) => d.totals.net, tone: (d) => (d.totals.net < 0 ? "error" : "success"), statement: "surplus" },
    { type: "kpiTotalMoney", kind: "kpi", title: (L) => L.wTotalMoney, value: (d) => d.closing.total, statement: "totalMoney" },
    { type: "kpiBank", kind: "kpi", title: (L) => L.wBank, value: (d) => d.closing.bank, tone: (d) => (d.closing.bank < 0 ? "error" : undefined), statement: "bank" },
    { type: "kpiBalance", kind: "kpi", title: (L) => L.wWallet, value: (d) => d.closing.wallet, statement: "wallet" },
    { type: "kpiWithdrawals", kind: "kpi", title: (L) => L.wWithdrawals, value: (d) => d.totals.withdrawals, statement: "withdrawal" },
    { type: "kpiInflow", kind: "kpi", title: (L) => L.wInflow, value: (d) => d.totals.inflow, statement: "inflow" },
    { type: "kpiReceivable", kind: "kpi", title: (L) => L.wReceivable, value: (d) => d.closing.receivable, tone: "success", statement: "loan" },
    { type: "kpiPayable", kind: "kpi", title: (L) => L.wPayable, value: (d) => d.closing.payable, tone: "error", statement: "loan" },
    { type: "kpiNetWorth", kind: "kpi", title: (L) => L.wNetWorth, value: (d) => d.closing.netWorth, statement: "totalMoney" },
    { type: "kpiFocus", kind: "kpi", each: "focus", title: (L) => L.wFocus, value: (d) => d.totals.focus, tone: "warning", statement: "focus" },
    { type: "kpiAvgMonthly", kind: "kpi", title: (L) => L.wAvgMonthly, value: (d) => d.totals.avgMonthlyExpense, statement: "avgMonthly" },
    {
        type: "kpiSavingsRate",
        kind: "kpi",
        title: (L) => L.savingsRate,
        text: (d) => `${(d.totals.savingsRate * 100).toFixed(1)}%`,
        tone: (d) => (d.totals.savingsRate < 0 ? "error" : "success"),
        statement: "saved",
    },
    inflowKpi("kpiFamily", "family"),
    inflowKpi("kpiSavings", "savings"),
    inflowKpi("kpiLoan", "loan"),
    {
        type: "checks",
        kind: "kpi",
        title: (L) => L.iChecks,
        text: (data, L) => (data.months.every((m) => m.checksOk) ? L.allMonthsOk : L.needsCheck),
        tone: (data) => (data.months.every((m) => m.checksOk) ? "success" : "error"),
        statement: "checks",
    },

    {
        type: "chartIncomeExpense",
        kind: "chart",
        w: 2,
        title: (L) => L.cIncomeExpense,
        options: ["chartType"],
        render: ({ data, config }) => <IncomeExpenseChart months={data.months} chartType={config.chartType}></IncomeExpenseChart>,
    },
    { type: "chartBalance", kind: "chart", w: 2, title: (L) => L.cBalance, render: ({ data }) => <BalanceChart months={data.months}></BalanceChart> },
    {
        type: "chartFocus",
        kind: "chart",
        w: 2,
        each: "focus",
        title: (L) => L.cFocus,
        titleFor: (category, L) => `${category.name} - ${L.perMonth}`,
        render: ({ data, category }) => <FocusChart months={data.months} category={category}></FocusChart>,
    },
    { type: "chartBudget", kind: "chart", w: 2, title: (L) => L.cBudget, render: ({ data }) => <BudgetChart categories={data.categories} months={data.months.length}></BudgetChart> },
    { type: "chartCategoryShare", kind: "chart", w: 2, title: (L) => L.cCategoryShare, render: ({ data }) => <CategoryPie categories={data.categories}></CategoryPie> },
    { type: "chartTop5", kind: "chart", w: 2, title: (L) => L.cTop5, render: ({ data }) => <TopCategories categories={data.categories}></TopCategories> },
    {
        type: "chartCategoryMonth",
        kind: "chart",
        w: 4,
        title: (L) => L.cCategoryMonth,
        render: ({ data }) => <CategoryStackChart categories={data.categories} months={data.months}></CategoryStackChart>,
    },
    {
        type: "chartSource",
        kind: "chart",
        w: 2,
        title: (L) => L.cSource,
        render: ({ data }) => <SourceStackChart sources={data.sources.filter((s) => s.kind === "income")} months={data.months}></SourceStackChart>,
    },

    { type: "tableMonthly", kind: "table", w: 4, title: (L) => L.tMonthly, render: ({ data }) => <MonthlyOverviewTable data={data}></MonthlyOverviewTable> },
    { type: "tableCategory", kind: "table", w: 4, title: (L) => L.tCategory, render: ({ data }) => <CategoryMatrix data={data}></CategoryMatrix> },
    // family money: last by default, can be moved among the tables, removed and added again
    { type: "familyMoney", kind: "table", w: 4, autoAdd: true, bare: true, title: (L) => L.familyWidget, render: ({ data }) => <FamilyMoney refresh={data}></FamilyMoney> },
];

export const widgetByType = Object.fromEntries(WIDGETS.map((w) => [w.type, w]));

let counter = 0;
export const makeWidget = (type, w) => ({ id: `${type}-${Date.now()}-${(counter += 1)}`, type, w: w || widgetByType[type].w || 1, config: {} });

// Default dashboard: cards first, then charts (2 per row), then the tables
const DEFAULT_TYPES = [
    "kpiIncome",
    "kpiExpense",
    "kpiSaved",
    "kpiNet",
    "kpiTotalMoney",
    "kpiBalance",
    "kpiWithdrawals",
    "kpiInflow",
    "kpiReceivable",
    "kpiPayable",
    "kpiFocus",
    "kpiAvgMonthly",
    "kpiSavingsRate",
    "checks",
    "chartIncomeExpense",
    "chartBalance",
    "chartFocus",
    "chartCategoryShare",
    "tableMonthly",
    "tableCategory",
    "familyMoney",
];
const MINIMAL_TYPES = ["kpiIncome", "kpiExpense", "kpiSaved", "kpiTotalMoney", "chartIncomeExpense", "chartCategoryShare", "familyMoney"];

// Widgets marked autoAdd also appear in layouts saved before they existed. So that removing one stays removed,
// the saved layout keeps a hidden marker for it.
export const fromSaved = (saved) => {
    const list = saved.filter((w) => widgetByType[w.type] && !w.config?.hidden);
    const missing = WIDGETS.filter((d) => d.autoAdd && !saved.some((w) => w.type === d.type)).map((d) => makeWidget(d.type));
    return list.length ? [...list, ...missing] : [];
};
export const toSaved = (list) => [
    ...list,
    ...(list.length ? WIDGETS.filter((d) => d.autoAdd && !list.some((w) => w.type === d.type)).map((d) => ({ ...makeWidget(d.type), config: { hidden: true } })) : []),
];
export const defaultLayout = () => DEFAULT_TYPES.map((t) => makeWidget(t));
export const minimalLayout = () => MINIMAL_TYPES.map((t) => makeWidget(t));
