import React from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "./ChartTip";
import useSite from "../../Hooks/useSite";
import { useAxisFmt, useIsNarrow } from "./chartUtils";

// Horizontal bars, one color per category (same colors as the tables)
const CategoryBarChart = ({ categories }) => {
    const { L, fmt } = useSite();
    const axisFmt = useAxisFmt();
    const narrow = useIsNarrow();
    const data = categories.filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);

    if (data.length === 0) return <div className="py-10 text-center opacity-60">{L.noData}</div>;

    return (
        <div className="text-base-content" style={{ width: "100%", height: Math.max(220, data.length * 32 + 40) }}>
            <ResponsiveContainer>
                <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                    <CartesianGrid stroke="currentColor" strokeOpacity={0.12} horizontal={false}></CartesianGrid>
                    <XAxis type="number" tick={{ fill: "currentColor", fontSize: 11 }} stroke="currentColor" tickFormatter={axisFmt}></XAxis>
                    <YAxis type="category" dataKey="name" width={narrow ? 90 : 120} tick={{ fill: "currentColor", fontSize: 11 }} stroke="currentColor"></YAxis>
                    <Tooltip content={<ChartTip fmt={fmt}></ChartTip>} cursor={{ fill: "currentColor", fillOpacity: 0.08 }}></Tooltip>
                    <Bar dataKey="amount" name={L.amount} radius={[0, 3, 3, 0]}>
                        {data.map((c) => (
                            <Cell key={c.id} fill={c.color}></Cell>
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default CategoryBarChart;
