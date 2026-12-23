import React from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartTip from "./ChartTip";
import useSite from "../../Hooks/useSite";
import { useAxisFmt } from "./chartUtils";

// Expense per day. Total in red, focus category (e.g. Transport) in gold.
const DayBarChart = ({ daily }) => {
    const { L, fmt } = useSite();
    const axisFmt = useAxisFmt();

    return (
        <div className="text-base-content" style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
                <BarChart data={daily} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid stroke="currentColor" strokeOpacity={0.12} vertical={false}></CartesianGrid>
                    <XAxis dataKey="day" tick={{ fill: "currentColor", fontSize: 11 }} stroke="currentColor" interval="preserveStartEnd" minTickGap={4}></XAxis>
                    <YAxis tick={{ fill: "currentColor", fontSize: 11 }} stroke="currentColor" tickFormatter={axisFmt} width={40}></YAxis>
                    <Tooltip content={<ChartTip fmt={fmt}></ChartTip>} cursor={{ fill: "currentColor", fillOpacity: 0.08 }}></Tooltip>
                    <Legend wrapperStyle={{ fontSize: 12 }}></Legend>
                    <Bar dataKey="total" name={L.totalExpense} fill="#D64545" radius={[3, 3, 0, 0]}></Bar>
                    <Bar dataKey="focus" name={L.focusShort} fill="#FFC000" radius={[3, 3, 0, 0]}></Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default DayBarChart;
