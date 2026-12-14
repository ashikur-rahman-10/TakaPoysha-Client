import * as XLSX from "xlsx";

// Reads the old Excel file (one sheet per month, 3 columns per day, Withdrawal list below)
// and turns it into plain entries. Nothing is saved here; the Data settings page shows a
// preview first and only then sends it to the server.

const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

// Description -> category key. First matching rule wins. (Same rules used for the first migration.)
const CATEGORY_RULES = [
    ["transport", "^(tr+an[a-z]*port[a-z]*|trans?[a-z]*|metro( card)?|mrt( pass)?|ticket|auto|r[i]?[ck]+h?[s]?[h]?aw[s]?|rikshaw|rikhshaw|rickshaw|ambulance)\\b"],
    ["rent", "basa ?vara"],
    ["internet", "net bill|wifi|^sim$|recharge"],
    ["medical", "medicine|oushudh|^dr\\.?( fee)?$|dr\\.? ?fee|doctor|\\busg\\b|saline|^test$|surgery|neonatal|^dr\\b|calcium|vitamin|vt capsul|losectil|oxygen|^tika|asphia|cough|hearing aid|medicines|^report$|^ace plus$"],
    ["charity", "^dan\\b|^mosjid|^doya|^salami$|^bokshish|^hijra|^huzur"],
    ["pet", "^pikur"],
    ["family", "^happy\\b|happy shopping|babur|fidder|breast pump|micro tape|rexin|^clips$|moshari|^dhudh$|^pad$|^ammu$"],
    ["eating", "nasta|fuska|chips|ice ?-?cream|dinner|lunch|launch|biri?y?ani|kacchi|tehari|juice|^ch?aa?$|^caa|^cha\\b|tea\\b|co+ff+ee|singara|jhal ?muri|chotpoti|kabab|^roll$|^fry$|burger|momos|cake|pastry|pizza|sandwich|borhani|^puri$|velpuri|ghurni|ghunni|chocolate|biscuit|buffet|iftar|halim|khabar|nachos|chapati|corn soup|^dab\\b|pop ?corn|^mojo$|^bun$|bundiya|jilapi|mithai|^misty$|rosh malai|^rosh$|akher rosh|maggi|noodles|drinks|kotkoti|chanachur|bbq|sp[iy]+cy|chiken (balls|\\+)|farewell|^shero$|malaichop|^pasta$|porota|paratha|^muja$|^speed|^bread$|^kola\\.? \\+ bread|^frutika$"],
    ["grocery", "chal|\\bdal\\b|\\btel\\b|\\balu\\b|piyaz|peyaz|begun|tomato|tometo|morich|dhonia|dhundul|dhundol|lebu|^ada$|rosun|mula|ful kopi|kopi|shak|\\bsak\\b|^pata|\\bmach\\b|^dim$|murgi|chicken|dudh|bazar|sobji|korolla|korola|potol|kumra|^lau$|gajor|^mug|mosur|soyabin|moyda|atta|ghee|lobon|chini|cini|motorshuti|motor suti|badam|boroi|dheros|dherosh|kakrol|mukhi|sojer|^pula$|^vusi|khejur|gura|^moja$|^piri$|palong|kacha|sukna|bombai|^nil$|shutki|tal sas|^dhan$|vaji|roast moshla|moshla|masala|^lal shak|^pani$|^corn$|^milk|tanduri|^sandel|yeast|baking|tupi|^pudina|^halud|holud|vendi|^dhone|^fol$|^anaros|^brokly|^vutta|^muri$|^doi$|^sosa$|apple|^aam$|^kola|peyara|licchi|lichu|^jaam|tormuj|tormuz|dragon|^ghee|^cun$|^cum$|^pepe$|^koyel$|^shapla$|^ruti$|bon ruti|^sauce$|haser dim|corn flower|donia pata|^crostep"],
    ["household", "shirt|sharee|saree|^jama|^juta|lungi|under garments|dress|phone cover|brush|paste|powder|saban|soap|tissue|tissu|^vim|glue|facewash|churi|chula|korai|patil|dhakna|fry pan|hot bag|mixer|socket|tape|^light|^file|kouta|^mat$|balti|^suta|coil|cement|^veet|^chata|genji|jhuri|^dala$|chul kata|cul kata|tooth|enclosure|moneybag|instrument|savan|wheel|borka|nail|cut|carosine|kerosene|shampoo|cream|juta kali|lighter|bolt|sixers|^sandel|^corolla|^parcel|^bati$|^cable|^mehedi$"],
].map(([key, pattern]) => [key, new RegExp(pattern)]);

// Category key -> the default names (English, Bangla) so we can find the user's own category
export const CATEGORY_NAMES = {
    transport: ["Transport", "যাতায়াত"],
    rent: ["Rent", "বাসা ভাড়া"],
    internet: ["Internet & Mobile", "ইন্টারনেট ও মোবাইল"],
    grocery: ["Grocery", "বাজার"],
    eating: ["Eating Out & Snacks", "বাইরে খাওয়া ও নাস্তা"],
    medical: ["Medical", "চিকিৎসা"],
    family: ["Family & Baby", "পরিবার ও শিশু"],
    household: ["Household & Personal", "ঘর ও ব্যক্তিগত"],
    charity: ["Charity & Gifts", "দান ও উপহার"],
    pet: ["Pet", "পোষা প্রাণী"],
    other: ["Other", "অন্যান্য"],
};

// Default names (new and old versions, English and Bangla) of the sources the importer looks for
export const SOURCE_NAMES = {
    salary: ["Salary", "বেতন"],
    bonus: ["Bonus", "বোনাস"],
    incentive: ["Incentive", "ইনসেনটিভ", "Incentive/Bonus", "ইনসেনটিভ/বোনাস"],
    family: ["Family support", "পরিবার থেকে প্রাপ্ত", "Family", "পরিবার"],
    savings: ["Savings withdrawal", "সঞ্চয় থেকে", "Savings", "সঞ্চয়"],
    loan: ["Loan received", "ঋণ হিসেবে প্রাপ্ত", "Loan", "ঋণ"],
    otherIn: ["Other cash in", "অন্যান্য ক্যাশ ইন", "Other", "অন্যান্য"],
};

export const categoryKeyOf = (description) => {
    const d = (description || "").trim().toLowerCase();
    for (const [key, re] of CATEGORY_RULES) {
        if (re.test(d)) return key;
    }
    return "other";
};

// Label of the old "Withdrawal" list -> kind of money:
//   salary        = taken out of the bank (a withdrawal, not income)
//   bonus / incentive = income
//   everything else   = other cash in (family, savings, loan, ...)
export const sourceKeyOf = (label) => {
    const t = (label || "").trim().toLowerCase();
    if (t === "salary" || t === "salay") return "salary";
    if (t.startsWith("incen")) return "incentive";
    if (t.startsWith("bonus") || t.startsWith("bonous")) return "bonus";
    if (t === "abbu") return "family";
    if (t === "savings") return "savings";
    if (t === "lend") return "loan";
    return "otherIn";
};

// Sources the importer creates when the account has nothing suitable for a kind of money
export const NEW_SOURCE_DEFAULTS = {
    salary: { names: { en: "Salary", bn: "বেতন" }, kind: "income", group: "earned", receivedIn: "bank", color: "#00803C" },
    bonus: { names: { en: "Bonus", bn: "বোনাস" }, kind: "income", group: "earned", receivedIn: "bank", color: "#4CAF50" },
    incentive: { names: { en: "Incentive", bn: "ইনসেনটিভ" }, kind: "income", group: "earned", receivedIn: "bank", color: "#8BC34A" },
    family: { names: { en: "Family support", bn: "পরিবার থেকে প্রাপ্ত" }, kind: "inflow", group: "family", receivedIn: "wallet", color: "#2E75B6" },
    savings: { names: { en: "Savings withdrawal", bn: "সঞ্চয় থেকে" }, kind: "inflow", group: "savings", receivedIn: "wallet", color: "#BF8F00" },
    loan: { names: { en: "Loan received", bn: "ঋণ হিসেবে প্রাপ্ত" }, kind: "inflow", group: "loan", receivedIn: "wallet", color: "#C00000" },
    otherIn: { names: { en: "Other cash in", bn: "অন্যান্য ক্যাশ ইন" }, kind: "inflow", group: "other", receivedIn: "wallet", color: "#7F7F7F" },
};

// Which of the user's sources should a label of the old file use? Tries the default names first,
// then falls back to a source of the same kind of money, so old accounts and renamed sources still work.
export const resolveSourceId = (key, sources, byKey) => {
    if (byKey[key]) return byKey[key];
    const active = sources.filter((s) => s.isActive);
    const first = (fn) => active.find(fn)?._id || "";
    const income = (s) => s.kind === "income";
    const inflow = (s) => s.kind === "inflow";
    if (key === "salary") return first((s) => income(s) && s.group === "earned") || first(income);
    if (key === "bonus" || key === "incentive") {
        return byKey.incentive || byKey.bonus || first((s) => income(s) && s.group === "earned" && s._id !== byKey.salary) || first((s) => income(s) && s._id !== byKey.salary);
    }
    if (["family", "savings", "loan"].includes(key)) return first((s) => inflow(s) && s.group === key) || first((s) => inflow(s) && s.group === "other") || first(inflow);
    return first((s) => inflow(s) && s.group === "other") || first(inflow);
};

// Finds the user's item whose name matches one of the default names
export const findByNames = (items, names) => {
    const wanted = names.map((n) => n.toLowerCase());
    return items.find((i) => wanted.includes(String(i.name).trim().toLowerCase()));
};

const pad = (n) => String(n).padStart(2, "0");
const text = (v) => (v === null || v === undefined ? "" : String(v).replace(/\s+/g, " ").trim());
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const round = (n) => Math.round(n * 100) / 100;

const dateKeyOf = (v) => {
    if (v instanceof Date) return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
    if (isNum(v)) {
        const d = XLSX.SSF.parse_date_code(v);
        if (d) return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
    }
    return "";
};

const parseMonthSheet = (rows, year, monthNo) => {
    const monthKey = `${year}-${pad(monthNo)}`;
    const expenses = [];
    const incomes = [];
    const warnings = [];
    let prevLabel = null;
    let salary = null; // the monthly salary written in the "Salary" box of the old sheet

    // 1) Daily blocks: date in row 1, then label (col A) and amount (col C) of every block of 3 columns
    for (let day = 0; day < 31; day += 1) {
        const c0 = day * 3;
        const dateKey = dateKeyOf(rows[0]?.[c0]);
        if (!dateKey || !dateKey.startsWith(monthKey)) continue;
        for (let r = 1; r <= 10; r += 1) {
            const label = text(rows[r]?.[c0]);
            const amount = rows[r]?.[c0 + 2];
            if (!isNum(amount) || amount === 0) continue; // empty or 0 is not an entry
            expenses.push({ dateKey, description: label || "(no label)", amount, noLabel: !label });
        }
    }

    // 1b) "Salary 19640" box: the word Salary with a number right next to it
    for (let r = 10; r < 17 && salary === null; r += 1) {
        const row = rows[r] || [];
        for (let c = 0; c < row.length - 1; c += 1) {
            if (["salary", "salay"].includes(text(row[c]).toLowerCase()) && isNum(row[c + 1])) {
                salary = row[c + 1];
                break;
            }
        }
    }

    // 2) Withdrawal list (money that came into the wallet): find the header row that has "Sourse"
    let headerRow = -1;
    for (let r = 10; r < 22 && headerRow < 0; r += 1) {
        if ((rows[r] || []).some((c) => ["sourse", "source"].includes(text(c).toLowerCase()))) headerRow = r;
    }
    if (headerRow >= 0) {
        const head = (rows[headerRow] || []).map((c) => text(c).toLowerCase());
        const dateCol = head.indexOf("date");
        const amtCol = head.findIndex((h) => h.startsWith("balance withdrawal") || h.startsWith("withdrawal"));
        const srcCol = head.findIndex((h) => h === "sourse" || h === "source");
        let lastDate = "";
        let firstRow = true;
        for (let r = headerRow + 1; r <= headerRow + 13; r += 1) {
            const row = rows[r] || [];
            const dk = dateKeyOf(row[dateCol]);
            if (dk) lastDate = dk;
            const amount = row[amtCol];
            const sourceLabel = text(row[srcCol]);
            if (!isNum(amount) || amount === 0) {
                if (firstRow && sourceLabel) firstRow = false;
                continue;
            }
            if (firstRow && /prev|privous/i.test(sourceLabel)) {
                prevLabel = amount; // opening balance written by hand in the old sheet
                firstRow = false;
                continue;
            }
            firstRow = false;
            if (!dk) warnings.push(`${sourceLabel || "-"} ${amount}`);
            incomes.push({ dateKey: dk || lastDate || `${monthKey}-01`, sourceLabel, amount, noDate: !dk });
        }
    }

    const expenseTotal = round(expenses.reduce((s, e) => s + e.amount, 0));
    const incomeTotal = round(incomes.reduce((s, e) => s + e.amount, 0));
    return { monthKey, expenses, incomes, prevLabel, salary, expenseTotal, incomeTotal, warnings };
};

export const parseExcel = (buffer) => {
    const wb = XLSX.read(buffer, { type: "array" });
    const months = [];
    wb.SheetNames.forEach((name) => {
        const m = name.toLowerCase().match(/(january|february|march|april|may|june|july|august|september|october|november|december)\D*(\d{4})/);
        if (!m) return;
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null });
        const parsed = parseMonthSheet(rows, Number(m[2]), MONTH_NAMES.indexOf(m[1]) + 1);
        if (parsed.expenses.length || parsed.incomes.length) months.push(parsed);
    });
    months.sort((a, b) => a.monthKey.localeCompare(b.monthKey));

    // Carry-over check: the old sheet wrote "Previous month" by hand. If it differs from the
    // closing balance of the month before, the difference is kept as that month's adjustment.
    let prevClosing = null;
    months.forEach((mo) => {
        const opening = mo.prevLabel !== null ? mo.prevLabel : prevClosing !== null ? prevClosing : 0;
        mo.opening = opening;
        mo.adjustment = prevClosing !== null && mo.prevLabel !== null ? round(mo.prevLabel - prevClosing) : 0;
        mo.closing = round(opening + mo.incomeTotal - mo.expenseTotal);
        prevClosing = mo.closing;
    });
    return months;
};
