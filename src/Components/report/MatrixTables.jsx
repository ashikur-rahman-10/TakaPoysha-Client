import React from "react";
import useSite from "../../Hooks/useSite";
import { monthShort } from "../../utils/dates";

// Rows x months grid with a total column (used for categories and income sources)
const Matrix = ({ title, rows, extraRow, months, keys, totalRow, showShare, grandTotal }) => {
    const { L, lang, fmt } = useSite();

    return (
        <div className="overflow-x-auto">
            <table className="xl-table xl-sticky min-w-[900px]">
                <thead>
                    <tr>
                        <th className="text-left">{title}</th>
                        {keys.map((k) => (
                            <th key={k}>{monthShort(k, lang)}</th>
                        ))}
                        <th>{L.total}</th>
                        {showShare && <th>{L.sharePct}</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className={r.isActive === false ? "opacity-60" : ""}>
                            <td style={{ backgroundImage: `linear-gradient(${r.color}33, ${r.color}33)` }}>{r.name}</td>
                            {r.months.map((v, i) => (
                                <td key={i} className="xl-num">
                                    {v ? fmt(v) : "-"}
                                </td>
                            ))}
                            <td className="xl-num font-semibold">{fmt(r.total)}</td>
                            {showShare && <td className="xl-num">{grandTotal ? ((r.total / grandTotal) * 100).toFixed(1) : "0.0"}%</td>}
                        </tr>
                    ))}
                    {extraRow && extraRow.total !== 0 && (
                        <tr className="bg-error/20">
                            <td>{extraRow.name}</td>
                            {extraRow.months.map((v, i) => (
                                <td key={i} className="xl-num">
                                    {v ? fmt(v) : "-"}
                                </td>
                            ))}
                            <td className="xl-num font-semibold">{fmt(extraRow.total)}</td>
                            {showShare && <td></td>}
                        </tr>
                    )}
                </tbody>
                <tfoot>
                    <tr className="font-semibold bg-base-200">
                        <td>{L.total}</td>
                        {months.map((m, i) => (
                            <td key={i} className="xl-num">
                                {fmt(totalRow(m))}
                            </td>
                        ))}
                        <td className="xl-num">{fmt(grandTotal)}</td>
                        {showShare && <td className="xl-num">{grandTotal ? "100.0%" : "0.0%"}</td>}
                    </tr>
                </tfoot>
            </table>
        </div>
    );
};

export const CategoryMatrix = ({ data }) => {
    const { L } = useSite();
    return (
        <Matrix
            title={L.category}
            rows={data.categories}
            extraRow={{ name: L.uncategorized, months: data.uncategorized.months, total: data.uncategorized.total }}
            months={data.months}
            keys={data.keys}
            totalRow={(m) => m.expense}
            showShare
            grandTotal={data.totals.expense}
        ></Matrix>
    );
};

// kind = "income" (salary, bonus ...) or "inflow" (other cash in)
export const SourceMatrix = ({ data, kind = "income" }) => {
    const { L } = useSite();
    const rows = data.sources.filter((s) => s.kind === kind);
    return (
        <Matrix
            title={L.source}
            rows={rows}
            months={data.months}
            keys={data.keys}
            totalRow={(m) => (kind === "income" ? m.income : m.inflow)}
            showShare
            grandTotal={kind === "income" ? data.totals.income : data.totals.inflow}
        ></Matrix>
    );
};
