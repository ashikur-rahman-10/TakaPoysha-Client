// Categories and income sources keep both an English and a Bangla name (item.names.en / item.names.bn).
// These helpers show the one that matches the selected language, and fall back to the other one.
export const pickName = (item, lang) => (item && item.names && item.names[lang]) || (item && item.name) || "";

export const localizeList = (list, lang) => (list || []).map((i) => ({ ...i, name: pickName(i, lang) }));

export const localizeRange = (data, lang) =>
    data && {
        ...data,
        categories: localizeList(data.categories, lang),
        sources: localizeList(data.sources, lang),
        focus: localizeList(data.focus, lang),
    };

export const localizeMonth = (report, lang) =>
    report && {
        ...report,
        categories: localizeList(report.categories, lang),
        focus: localizeList(report.focus, lang),
        income: { ...report.income, bySource: localizeList(report.income.bySource, lang) },
        inflow: { ...report.inflow, bySource: localizeList(report.inflow.bySource, lang) },
    };
