// "2026-11-25" in the given timezone (default Asia/Dhaka)
export const todayKey = (timeZone = "Asia/Dhaka") =>
    new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

// First and last day of the month that contains dateKey
export const monthRange = (dateKey) => {
    const [y, m] = dateKey.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    const mm = String(m).padStart(2, "0");
    return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, "0")}` };
};

export const formatDate = (dateKey, lang = "en") => {
    if (!dateKey) return "";
    const d = new Date(`${dateKey}T00:00:00`);
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "2-digit", month: "short", year: "2-digit" });
};

// "Jan" / "জানু" for a month key like "2026-01"
export const monthShort = (monthKey, lang = "en") => {
    const [y, m] = monthKey.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { month: "short" });
};

export const shiftMonth = (monthKey, delta) => {
    const [y, m] = monthKey.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// "January 2026" / "জানুয়ারি ২০২৬"
export const monthLong = (monthKey, lang = "en") => {
    const [y, m] = monthKey.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { month: "long", year: "numeric" });
};
