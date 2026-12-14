// Category budget helpers. A category has a monthly budget (0 = no limit).
//   ok    -> under the warning level
//   near  -> reached the warning level (default 80%)
//   over  -> spent more than the budget
export const budgetState = (spent, budget, alertPercent = 80) => {
    if (!budget || budget <= 0) return "none";
    if (spent > budget) return "over";
    if (spent >= (budget * alertPercent) / 100) return "near";
    return "ok";
};

export const budgetMessage = (L, fmt, c, alertPercent) => {
    const state = budgetState(c.amount, c.budget, alertPercent);
    if (state === "over") return L.budgetExceeded.replace("{name}", c.name).replace("{over}", fmt(c.amount - c.budget)).replace("{spent}", fmt(c.amount)).replace("{budget}", fmt(c.budget));
    if (state === "near") return L.budgetNear.replace("{name}", c.name).replace("{pct}", fmt(Math.round((c.amount / c.budget) * 100))).replace("{spent}", fmt(c.amount)).replace("{budget}", fmt(c.budget));
    return "";
};
