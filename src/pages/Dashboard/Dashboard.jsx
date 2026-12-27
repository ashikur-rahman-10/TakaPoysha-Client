import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaArrowRight, FaCheck, FaCog, FaFilePdf, FaTimes, FaUndo } from "react-icons/fa";
import toast from "react-hot-toast";
import Panel from "../../Components/Panel";
import PrintHeader from "../../Components/PrintHeader";
import StatementModal from "../../Components/StatementModal";
import BudgetAlerts from "../../Components/BudgetAlerts";
import AccountBalances from "../../Components/AccountBalances";
import { WIDGETS, defaultLayout, makeWidget, minimalLayout, widgetByType, withRequired } from "../../Components/widgets/widgetCatalog";
import api, { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";
import printAsPdf from "../../utils/print";
import { shiftMonth } from "../../utils/dates";
import { localizeRange } from "../../utils/localize";

const TONE = { success: "text-success", error: "text-error", warning: "text-warning" };

const rangeFor = (preset, today, custom) => {
    const cur = today.slice(0, 7);
    if (preset === "month") return { from: cur, to: cur };
    if (preset === "last3") return { from: shiftMonth(cur, -2), to: cur };
    if (preset === "last12") return { from: shiftMonth(cur, -11), to: cur };
    if (preset === "custom") return custom;
    return { from: `${today.slice(0, 4)}-01`, to: `${today.slice(0, 4)}-12` };
};

// The dashboard has three sections: cards (2 per row on a phone, 6 on a desktop), charts (2 per row on a desktop), tables.
const Dashboard = () => {
    const { L, lang, today, fmt } = useSite();
    const [preset, setPreset] = useState(localStorage.getItem("dashRange") || "year");
    const [custom, setCustom] = useState({ from: today.slice(0, 4) + "-01", to: today.slice(0, 7) });
    const [raw, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [widgets, setWidgets] = useState(null);
    const [editing, setEditing] = useState(false);
    const [pick, setPick] = useState("");
    const [statement, setStatement] = useState(null); // { kind, title, categoryId?, group? } -> month-wise statement window

    const range = rangeFor(preset, today, custom);
    const data = useMemo(() => localizeRange(raw, lang), [raw, lang]);

    // saved layout (or the default one)
    useEffect(() => {
        api.get("/dashboard-layout")
            .then((res) => {
                // drop widgets of an older version that no longer exist
                const saved = (res.data.data?.widgets || []).filter((w) => widgetByType[w.type]);
                setWidgets(saved.length ? withRequired(saved) : defaultLayout());
            })
            .catch(() => setWidgets(defaultLayout()));
    }, []);

    const load = useCallback(async () => {
        if (!range.from || !range.to || range.from > range.to) return;
        setLoading(true);
        try {
            const res = await api.get("/reports/range", { params: { fromMonth: range.from, toMonth: range.to } });
            setData(res.data.data);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [range.from, range.to]);

    useEffect(() => {
        load();
    }, [load]);

    const changePreset = (value) => {
        setPreset(value);
        localStorage.setItem("dashRange", value);
    };

    // ---- layout editing
    const update = (index, patch) => setWidgets(widgets.map((w, i) => (i === index ? { ...w, ...patch } : w)));
    // moving swaps with the next widget of the same section (a card never jumps into the charts)
    const move = (index, dir) => {
        const kind = widgetByType[widgets[index].type]?.kind;
        let target = index + dir;
        while (target >= 0 && target < widgets.length && widgetByType[widgets[target].type]?.kind !== kind) target += dir;
        if (target < 0 || target >= widgets.length) return;
        const next = [...widgets];
        [next[index], next[target]] = [next[target], next[index]];
        setWidgets(next);
    };
    // drag and drop (desktop): a widget can be dropped before another widget of the same section. Arrows still work on touch screens.
    const [dragIndex, setDragIndex] = useState(null);
    const [overIndex, setOverIndex] = useState(null);
    const endDrag = () => {
        setDragIndex(null);
        setOverIndex(null);
    };
    const dropOn = (target) => {
        if (dragIndex === null || dragIndex === target) return endDrag();
        const next = [...widgets];
        const [moved] = next.splice(dragIndex, 1);
        next.splice(next.indexOf(widgets[target]), 0, moved);
        setWidgets(next);
        endDrag();
    };
    const dnd = (index, def) => {
        if (!editing) return {};
        return {
            draggable: true,
            onDragStart: (e) => {
                setDragIndex(index);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(index));
            },
            onDragOver: (e) => {
                if (dragIndex !== null && widgetByType[widgets[dragIndex]?.type]?.kind === def.kind) {
                    e.preventDefault();
                    if (overIndex !== index) setOverIndex(index);
                }
            },
            onDrop: (e) => {
                e.preventDefault();
                dropOn(index);
            },
            onDragEnd: endDrag,
        };
    };
    const dragClass = (index) => (dragIndex === index ? "opacity-40" : overIndex === index && dragIndex !== null ? "ring-2 ring-primary" : "");

    const remove = (index) => setWidgets(widgets.filter((_, i) => i !== index));
    const add = (type) => {
        if (!type) return;
        setWidgets([...widgets, makeWidget(type)]);
        setPick("");
    };

    const saveLayout = async (list) => {
        try {
            await api.put("/dashboard-layout", { widgets: list });
            toast.success(L.layoutSaved);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const done = async () => {
        await saveLayout(widgets);
        setEditing(false);
    };

    const reset = async () => {
        setWidgets(defaultLayout());
        await saveLayout([]);
    };

    if (!widgets) {
        return (
            <div className="flex justify-center py-20">
                <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
        );
    }

    const toolbar = (w, index, def) => (
        <div className="flex flex-wrap items-center gap-1 bg-base-200 border-b border-base-300 px-2 py-1 print:hidden">
            <button type="button" className="btn btn-ghost btn-xs" title={L.moveLeft} onClick={() => move(index, -1)}>
                <FaArrowLeft></FaArrowLeft>
            </button>
            <button type="button" className="btn btn-ghost btn-xs" title={L.moveRight} onClick={() => move(index, 1)}>
                <FaArrowRight></FaArrowRight>
            </button>
            {def.kind === "chart" && (
                <select className="select select-bordered select-xs" value={w.w >= 3 ? 4 : 2} title={L.size} onChange={(e) => update(index, { w: Number(e.target.value) })}>
                    <option value={2}>{L.sizeM}</option>
                    <option value={4}>{L.sizeFull}</option>
                </select>
            )}
            {def.options?.includes("chartType") && (
                <select
                    className="select select-bordered select-xs"
                    value={w.config?.chartType || "bar"}
                    onChange={(e) => update(index, { config: { ...w.config, chartType: e.target.value } })}
                >
                    <option value="bar">{L.chartBar}</option>
                    <option value="line">{L.chartLine}</option>
                </select>
            )}
            {!def.required && (
                <button type="button" className="btn btn-ghost btn-xs text-error ml-auto" title={L.remove} onClick={() => remove(index)}>
                    <FaTimes></FaTimes>
                </button>
            )}
        </div>
    );

    // ---- cards
    const renderCards = (w, index, def) => {
        const outline = editing ? "ring-1 ring-primary/40" : "";
        const card = ({ key, title, value, toneName, open, bar }) => (
            <div key={key} {...dnd(index, def)} className={`bg-base-100 border border-base-300 rounded-box overflow-hidden min-w-0 ${outline} ${dragClass(index)} ${editing ? "cursor-move" : ""}`}>
                {bar}
                <div
                    className={`px-3 py-2 ${!editing && open ? "cursor-pointer hover:bg-base-200 transition-colors" : ""}`}
                    title={!editing && open ? L.statementHint : undefined}
                    onClick={() => !editing && open && open()}
                >
                    <div className="text-xs leading-tight opacity-70 break-words">{title}</div>
                    <div className={`text-lg sm:text-xl md:text-2xl font-bold mt-0.5 break-words ${TONE[toneName] || ""}`}>{value}</div>
                </div>
            </div>
        );

        // focus categories: one card for each (Transport, ...)
        if (def.each === "focus") {
            if (data.focus.length === 0) {
                return card({ key: w.id, title: def.title(L), value: <span className="text-xs font-normal opacity-70 whitespace-normal">{L.noFocus}</span>, bar: editing && toolbar(w, index, def) });
            }
            return data.focus.map((f, fi) =>
                card({
                    key: `${w.id}-${f.id}`,
                    title: f.name,
                    value: fmt(f.total),
                    toneName: "warning",
                    open: () => setStatement({ kind: "focus", title: f.name, categoryId: f.id }),
                    bar: editing && fi === 0 ? toolbar(w, index, def) : null,
                })
            );
        }

        const tone = typeof def.tone === "function" ? def.tone(data) : def.tone;
        return card({
            key: w.id,
            title: def.title(L),
            value: def.text ? def.text(data, L) : fmt(def.value(data)),
            toneName: tone,
            open: def.statement ? () => setStatement({ kind: def.statement, title: def.title(L), group: def.group }) : null,
            bar: editing && toolbar(w, index, def),
        });
    };

    // ---- charts: half width = 2 per row; one chart for every focus category
    const renderCharts = (w, index, def) => {
        const config = w.config || {};
        const span = w.w >= 3 ? "lg:col-span-2" : "";
        const outline = editing ? "ring-1 ring-primary/40" : "";

        if (def.each === "focus") {
            if (data.focus.length === 0) {
                return (
                    <div key={w.id} {...dnd(index, def)} className={`${span} ${outline} ${dragClass(index)} min-w-0`}>
                        <Panel title={def.title(L)} bodyClass="p-3">
                            {editing && toolbar(w, index, def)}
                            <span className="text-sm opacity-70">{L.noFocus}</span>
                        </Panel>
                    </div>
                );
            }
            return data.focus.map((f, fi) => (
                <div key={`${w.id}-${f.id}`} className={`${span} ${outline} min-w-0`}>
                    <Panel title={def.titleFor(f, L)} bodyClass="p-2">
                        {editing && fi === 0 && toolbar(w, index, def)}
                        {def.render({ data, L, config, category: f })}
                    </Panel>
                </div>
            ));
        }

        return (
            <div key={w.id} {...dnd(index, def)} className={`${span} ${outline} ${dragClass(index)} min-w-0`}>
                <Panel title={def.title(L)} bodyClass="p-2">
                    {editing && toolbar(w, index, def)}
                    {def.render({ data, L, config })}
                </Panel>
            </div>
        );
    };

    // ---- tables: full width
    const renderTables = (w, index, def) => def.bare ? (
        // draws its own box (nothing at all when there is no data), so no panel around it
        <div key={w.id} {...dnd(index, def)} className={`${editing ? "ring-1 ring-primary/40" : ""} ${dragClass(index)} min-w-0`}>
            {editing && toolbar(w, index, def)}
            {def.render({ data, L, config: w.config || {} })}
        </div>
    ) : (
        <div key={w.id} {...dnd(index, def)} className={`${editing ? "ring-1 ring-primary/40" : ""} ${dragClass(index)} min-w-0`}>
            <Panel title={def.title(L)}>
                {editing && toolbar(w, index, def)}
                {def.render({ data, L, config: w.config || {} })}
            </Panel>
        </div>
    );

    const items = widgets.map((w, index) => ({ w, index, def: widgetByType[w.type] })).filter((x) => x.def);
    const section = (kind) => items.filter((x) => x.def.kind === kind);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 print:hidden">
                <h1 className="text-xl font-semibold text-primary mr-2">{L.dashboard}</h1>
                <select className="select select-bordered select-sm" value={preset} onChange={(e) => changePreset(e.target.value)}>
                    <option value="month">{L.rangeThisMonth}</option>
                    <option value="last3">{L.rangeLast3}</option>
                    <option value="year">{L.rangeThisYear}</option>
                    <option value="last12">{L.rangeLast12}</option>
                    <option value="custom">{L.rangeCustom}</option>
                </select>
                {preset === "custom" && (
                    <>
                        <input type="month" className="input input-bordered input-sm w-full sm:w-auto" value={custom.from} onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })} title={L.fromMonth} />
                        <input type="month" className="input input-bordered input-sm w-full sm:w-auto" value={custom.to} onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })} title={L.toMonth} />
                    </>
                )}
                <div className="flex gap-2 w-full sm:w-auto sm:ml-auto">
                    <button type="button" className="btn btn-outline btn-sm gap-1 flex-1 sm:flex-none" onClick={printAsPdf}>
                        <FaFilePdf></FaFilePdf> {L.exportPdf}
                    </button>
                    {editing ? (
                        <button type="button" className="btn btn-primary btn-sm gap-1 flex-1 sm:flex-none" onClick={done}>
                            <FaCheck></FaCheck> {L.doneEditing}
                        </button>
                    ) : (
                        <button type="button" className="btn btn-primary btn-sm gap-1 flex-1 sm:flex-none" onClick={() => setEditing(true)}>
                            <FaCog></FaCog> {L.customize}
                        </button>
                    )}
                </div>
            </div>
            <PrintHeader title={`${L.dashboard} (${range.from} - ${range.to})`}></PrintHeader>
            <BudgetAlerts></BudgetAlerts>

            {editing && (
                <div className="bg-base-100 border border-primary/40 rounded-box p-3 flex flex-wrap items-center gap-2 print:hidden">
                    <select className="select select-bordered select-sm w-full sm:w-auto" value={pick} onChange={(e) => add(e.target.value)}>
                        <option value="">{L.pickWidget}</option>
                        {WIDGETS.map((w) => (
                            <option key={w.type} value={w.type}>
                                {w.title(L)}
                            </option>
                        ))}
                    </select>
                    <span className="text-xs opacity-70 basis-full sm:basis-auto">{L.dragHint}</span>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setWidgets(minimalLayout())}>
                        {L.presetMinimal}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm gap-1" onClick={reset}>
                        <FaUndo></FaUndo> {L.resetLayout}
                    </button>
                </div>
            )}

            {!data && (
                <div className="flex justify-center py-20">
                    <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
            )}

            {data && <StatementModal statement={statement} data={data} onClose={() => setStatement(null)}></StatementModal>}

            {data && (
                <div className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
                    <AccountBalances data={data} onOpen={setStatement}></AccountBalances>
                    <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-2 md:gap-3">{section("kpi").map((x) => renderCards(x.w, x.index, x.def))}</div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">{section("chart").map((x) => renderCharts(x.w, x.index, x.def))}</div>
                    <div className="space-y-3">{section("table").map((x) => renderTables(x.w, x.index, x.def))}</div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
