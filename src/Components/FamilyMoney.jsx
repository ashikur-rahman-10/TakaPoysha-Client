import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import useSite from "../Hooks/useSite";
import { monthLong } from "../utils/dates";

// [["2026-12", { entries, give, spend, return }], ...] newest month first (entries arrive newest first)
const byMonth = (entries) => {
    const months = {};
    entries.forEach((e) => {
        const month = (months[e.dateKey.slice(0, 7)] ||= { entries: [], give: 0, spend: 0, return: 0 });
        month.entries.push(e);
        month[e.kind] = Math.round((month[e.kind] + e.amount) * 100) / 100;
    });
    return Object.entries(months).sort(([a], [b]) => b.localeCompare(a));
};

// Money given to / received from family: all-time totals, then every entry month by month
const FamilyMoney = ({ refresh }) => {
    const { L, lang, fmt, fmtDate, categoryById, nameOf } = useSite();
    const [members, setMembers] = useState([]);

    useEffect(() => {
        api.get("/family")
            .then((res) => setMembers(res.data.data.members || []))
            .catch(() => {});
    }, [refresh]);

    const boxes = members.flatMap((m) => [
        { key: `${m.id}-mine`, title: `${L.familyMineWithThem}: ${m.name}`, money: m.mine, first: L.familyGivenTotal, giveName: L.familyGave, returnName: L.familyReceived },
        { key: `${m.id}-theirs`, title: `${L.familyTheirsWithMe}: ${m.name}`, money: m.theirs, first: L.familyReceivedTotal, giveName: L.familyReceived, returnName: L.familyReturned },
    ]);
    const shown = boxes.filter((b) => b.money && b.money.given > 0);
    if (!shown.length) return null;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {shown.map(({ key, title, money, first, giveName, returnName }) => (
                <section key={key} className="bg-base-100 border border-base-300 rounded-box overflow-hidden min-w-0">
                    <div className="flex justify-between gap-3 bg-primary text-primary-content px-3 py-1 font-semibold">
                        <span className="break-words min-w-0">{title}</span>
                        <Link to="/family" className="underline shrink-0">
                            {L.family}
                        </Link>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2">
                        {[
                            [first, money.given],
                            [L.familySpentTotal, money.spent],
                            [L.familyReturnedTotal, money.returned],
                            [L.familyLeft, money.left],
                        ].map(([label, value]) => (
                            <div key={label} className="border border-base-300 rounded-lg px-3 py-2 min-w-0">
                                <div className="text-xs opacity-70">{label}</div>
                                <div className="text-lg font-bold break-words">{fmt(value)}</div>
                            </div>
                        ))}
                    </div>
                    <div className="border-t border-base-300 max-h-64 overflow-y-auto print:max-h-none print:overflow-visible">
                        {byMonth(money.entries).map(([monthKey, month], i) => (
                            <details key={monthKey} open={i === 0} className="border-b border-base-300 last:border-b-0">
                                <summary className="cursor-pointer select-none bg-base-200 px-3 py-1.5 text-sm">
                                    <span className="font-semibold">{monthLong(monthKey, lang)}</span>
                                    <span className="block text-xs opacity-70">
                                        {first}: {fmt(month.give)} · {L.familySpentTotal}: {fmt(month.spend)} · {L.familyReturnedTotal}: {fmt(month.return)}
                                    </span>
                                </summary>
                                <ul className="divide-y divide-base-300">
                                    {month.entries.map((e) => {
                                        const name =
                                            e.kind === "spend" ? (categoryById[e.categoryId] && nameOf(categoryById[e.categoryId])) || L.familySpentTotal : e.kind === "give" ? giveName : returnName;
                                        return (
                                            <li key={e.id} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                                                <div className="flex-1 min-w-0">
                                                    <div className="break-words">{name}</div>
                                                    <div className="text-xs opacity-70 break-words">
                                                        {fmtDate(e.dateKey)} {e.description}
                                                    </div>
                                                </div>
                                                <div className={`font-semibold tabular-nums ${e.kind === "spend" ? "text-error" : ""}`}>{fmt(e.amount)}</div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </details>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
};

export default FamilyMoney;
