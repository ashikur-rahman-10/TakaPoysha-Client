import React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "./ChartTip";
import CategoryBarChart from "./CategoryBarChart";
import useSite from "../../Hooks/useSite";
import { monthShort } from "../../utils/dates";
import { budgetState } from "../../utils/budget";
import { useAxisFmt, useIsNarrow } from "./chartUtils";

// Charts for multi-month data (Year report and Dashboard).
// Colors come from "currentColor" (theme aware). Income is green and Expense is red.
export const INCOME_COLOR = "#3FB871";
export const EXPENSE_COLOR = "#E15759";
const AXIS = { fill: "currentColor", fontSize: 11 };
const GRID = { stroke: "currentColor", strokeOpacity: 0.12 };

const Frame = ({ height = 260, children }) => (
    <div className="text-base-content" style={{ width: "100%", height }}>
        <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
);

const useMonthData = (months) => {
    const { lang } = useSite();
    return months.map((m) => ({ ...m, name: monthShort(m.monthKey, lang) }));
};

export const IncomeExpenseChart = ({ months, chartType = "bar" }) => {
    const { L, fmt } = useSite();
    const data = useMonthData(months);
    const axisFmt = useAxisFmt();
    const common = { data, margin: { top: 4, right: 12, left: 0, bottom: 4 } };

    return (
        <Frame>
            {chartType === "line" ? (
                <LineChart {...common}>
                    <CartesianGrid {...GRID} vertical={false}></CartesianGrid>
                    <XAxis dataKey="name" tick={AXIS} stroke="currentColor"></XAxis>
                    <YAxis tick={AXIS} stroke="currentColor" tickFormatter={axisFmt} width={44}></YAxis>
                    <Tooltip content={<ChartTip fmt={fmt}></ChartTip>}></Tooltip>
                    <Legend wrapperStyle={{ fontSize: 12 }}></Legend>
                    <Line type="monotone" dataKey="income" name={L.income} stroke={INCOME_COLOR} strokeWidth={2} dot={false}></Line>
                    <Line type="monotone" dataKey="expense" name={L.expense} stroke={EXPENSE_COLOR} strokeWidth={2} dot={false}></Line>
                </LineChart>
            ) : (
                <BarChart {...common}>
                    <CartesianGrid {...GRID} vertical={false}></CartesianGrid>
                    <XAxis dataKey="name" tick={AXIS} stroke="currentColor"></XAxis>
                    <YAxis tick={AXIS} stroke="currentColor" tickFormatter={axisFmt} width={44}></YAxis>
                    <Tooltip content={<ChartTip fmt={fmt}></ChartTip>} cursor={{ fill: "currentColor", fillOpacity: 0.08 }}></Tooltip>
                    <Legend wrapperStyle={{ fontSize: 12 }}></Legend>
                    <Bar dataKey="income" name={L.income} fill={INCOME_COLOR} radius={[3, 3, 0, 0]}></Bar>
                    <Bar dataKey="expense" name={L.expense} fill={EXPENSE_COLOR} radius={[3, 3, 0, 0]}></Bar>
                </BarChart>
            )}
        </Frame>
    );
};

export const BalanceChart = ({ months }) => {
    const { L, fmt } = useSite();
    const data = useMonthData(months);
    const axisFmt = useAxisFmt();

    return (
        <Frame>
            <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid {...GRID} vertical={false}></CartesianGrid>
                <XAxis dataKey="name" tick={AXIS} stroke="currentColor"></XAxis>
                <YAxis tick={AXIS} stroke="currentColor" tickFormatter={axisFmt} width={44}></YAxis>
                <Tooltip content={<ChartTip fmt={fmt}></ChartTip>}></Tooltip>
                <Legend wrapperStyle={{ fontSize: 12 }}></Legend>
                <Line type="monotone" dataKey="totalMoney" name={L.totalShort} stroke="#3FB871" strokeWidth={2.5} dot={{ r: 3 }}></Line>
                <Line type="monotone" dataKey="bankClosing" name={L.bankShort} stroke="#B58AE0" strokeWidth={2} dot={false}></Line>
                <Line type="monotone" dataKey="walletClosing" name={L.walletShort} stroke="#5B9BD5" strokeWidth={2} dot={false}></Line>
            </LineChart>
        </Frame>
    );
};

// One focus category (e.g. Transport) per month. category = one item of data.focus (it has category.months)
export const FocusChart = ({ months, category }) => {
    const { L, fmt } = useSite();
    const data = useMonthData(months).map((m, i) => ({ ...m, focus: category.months[i] }));
    const axisFmt = useAxisFmt();

    return (
        <Frame>
            <BarChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid {...GRID} vertical={false}></CartesianGrid>
                <XAxis dataKey="name" tick={AXIS} stroke="currentColor"></XAxis>
                <YAxis tick={AXIS} stroke="currentColor" tickFormatter={axisFmt} width={44}></YAxis>
                <Tooltip content={<ChartTip fmt={fmt}></ChartTip>} cursor={{ fill: "currentColor", fillOpacity: 0.08 }}></Tooltip>
                <Bar dataKey="focus" name={category.name || L.focusShort} fill={category.color || "#FFC000"} radius={[3, 3, 0, 0]}></Bar>
            </BarChart>
        </Frame>
    );
};

export const CategoryPie = ({ categories }) => {
    const { L, fmt } = useSite();
    const narrow = useIsNarrow();
    const data = categories.filter((c) => c.total > 0).map((c) => ({ id: c.id, name: c.name, value: c.total, color: c.color }));
    if (data.length === 0) return <div className="py-10 text-center opacity-60">{L.noData}</div>;

    return (
        <Frame height={narrow ? 250 + Math.ceil(data.length / 2) * 22 : 280}>
            <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={narrow ? 40 : 45} outerRadius={narrow ? 75 : 85} paddingAngle={1} stroke="none">
                    {data.map((d) => (
                        <Cell key={d.id} fill={d.color}></Cell>
                    ))}
                </Pie>
                <Tooltip content={<ChartTip fmt={fmt}></ChartTip>}></Tooltip>
                <Legend wrapperStyle={{ fontSize: 11 }}></Legend>
            </PieChart>
        </Frame>
    );
};

export const TopCategories = ({ categories, count = 5 }) => {
    const top = [...categories]
        .filter((c) => c.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, count)
        .map((c) => ({ id: c.id, name: c.name, color: c.color, amount: c.total }));
    return <CategoryBarChart categories={top}></CategoryBarChart>;
};

// One stacked bar per month; each color is one category / source
const StackChart = ({ rows, months }) => {
    const { L, fmt } = useSite();
    const axisFmt = useAxisFmt();
    const data = useMonthData(months).map((m, i) => {
        const point = { name: m.name };
        rows.forEach((r) => {
            point[r.id] = r.months[i];
        });
        return point;
    });
    if (rows.length === 0) return <div className="py-10 text-center opacity-60">{L.noData}</div>;

    return (
        <Frame height={300}>
            <BarChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid {...GRID} vertical={false}></CartesianGrid>
                <XAxis dataKey="name" tick={AXIS} stroke="currentColor"></XAxis>
                <YAxis tick={AXIS} stroke="currentColor" tickFormatter={axisFmt} width={44}></YAxis>
                <Tooltip content={<ChartTip fmt={fmt}></ChartTip>} cursor={{ fill: "currentColor", fillOpacity: 0.08 }}></Tooltip>
                <Legend wrapperStyle={{ fontSize: 11 }}></Legend>
                {rows.map((r) => (
                    <Bar key={r.id} dataKey={r.id} name={r.name} stackId="a" fill={r.color}></Bar>
                ))}
            </BarChart>
        </Frame>
    );
};

export const CategoryStackChart = ({ categories, months }) => <StackChart rows={categories.filter((c) => c.total > 0)} months={months}></StackChart>;

export const SourceStackChart = ({ sources, months }) => <StackChart rows={sources.filter((s) => s.total > 0)} months={months}></StackChart>;

// Budget vs actual per category. The budget is monthly, so for several months it is multiplied by the number of months.
export const BudgetChart = ({ categories, months }) => {
    const { L, fmt, settings } = useSite();
    const alertPercent = settings?.budgetAlertPercent || 80;
    const axisFmt = useAxisFmt();
    const narrow = useIsNarrow();
    const data = categories
        .filter((c) => c.budget > 0)
        .map((c) => ({ id: c.id, name: c.name, budget: c.budget * months, actual: c.total }))
        .sort((a, b) => b.actual / b.budget - a.actual / a.budget);
    if (data.length === 0) return <div className="py-10 text-center opacity-60">{L.budgetNone}</div>;
    const color = (d) => ({ ok: "#3FB871", near: "#E8A838", over: EXPENSE_COLOR })[budgetState(d.actual, d.budget, alertPercent)];

    return (
        <div>
            <div className="text-base-content" style={{ width: "100%", height: Math.max(220, data.length * 44 + 60) }}>
                <ResponsiveContainer>
                    <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                        <CartesianGrid {...GRID} horizontal={false}></CartesianGrid>
                        <XAxis type="number" tick={AXIS} stroke="currentColor" tickFormatter={axisFmt}></XAxis>
                        <YAxis type="category" dataKey="name" width={narrow ? 84 : 110} tick={AXIS} stroke="currentColor"></YAxis>
                        <Tooltip content={<ChartTip fmt={fmt}></ChartTip>} cursor={{ fill: "currentColor", fillOpacity: 0.08 }}></Tooltip>
                        <Legend wrapperStyle={{ fontSize: 12 }}></Legend>
                        <Bar dataKey="budget" name={L.budgetLimit} fill="currentColor" fillOpacity={0.25} radius={[0, 3, 3, 0]}></Bar>
                        <Bar dataKey="actual" name={L.budgetUsed} radius={[0, 3, 3, 0]}>
                            {data.map((d) => (
                                <Cell key={d.id} fill={color(d)}></Cell>
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
            {months > 1 && <div className="text-xs opacity-60 px-2 pb-1">{L.rangeBudgetNote}</div>}
        </div>
    );
};
