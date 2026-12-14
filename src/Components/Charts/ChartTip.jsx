import React from "react";

// Tooltip that follows the theme (recharts default tooltip is always white)
const ChartTip = ({ active, payload, label, fmt, labelPrefix = "" }) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
        <div className="bg-base-100 text-base-content border border-base-300 rounded-md px-2 py-1 text-xs shadow">
            <div className="font-semibold">
                {labelPrefix}
                {label ?? payload[0].payload.name}
            </div>
            {payload.map((p) => (
                <div key={p.dataKey}>
                    {p.name}: {fmt(p.value)}
                </div>
            ))}
        </div>
    );
};

export default ChartTip;
