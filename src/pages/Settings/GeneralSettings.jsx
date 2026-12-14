import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { getErrorMessage } from "../../services/api";
import useSite from "../../Hooks/useSite";

const GeneralSettings = () => {
    const { L, settings, updateSettings, lang, setLang, theme, setTheme } = useSite();
    const { register, handleSubmit, reset, watch, formState } = useForm();

    useEffect(() => {
        if (!settings) return;
        reset({
            symbol: settings.currency.symbol,
            decimals: settings.currency.decimals,
            openingAmount: settings.openingBalance.amount,
            openingBank: settings.openingBank?.amount || 0,
            openingDate: settings.openingBalance.date,
            digits: settings.ui.digits,
            perRowDate: settings.entryForm.perRowDate,
            keepDate: settings.entryForm.keepDate,
            multiWallet: settings.features.multiWallet,
            loanTracker: settings.features.loanTracker,
            budget: settings.features.budget,
            budgetAlertPercent: settings.budgetAlertPercent || 80,
            extraTags: !!settings.extraFields?.tags,
            extraPayment: !!settings.extraFields?.paymentMethod,
            paymentMethods: (settings.paymentMethods || []).join(", "),
        });
    }, [settings, reset]);

    const onSubmit = async (d) => {
        try {
            await updateSettings({
                currency: { symbol: d.symbol, decimals: Number(d.decimals) || 0 },
                openingBalance: { amount: Number(d.openingAmount) || 0, date: d.openingDate },
                openingBank: { amount: Number(d.openingBank) || 0 },
                ui: { digits: d.digits },
                entryForm: { perRowDate: d.perRowDate, keepDate: d.keepDate },
                features: { multiWallet: d.multiWallet, loanTracker: d.loanTracker, budget: d.budget },
                budgetAlertPercent: Math.min(Math.max(Number(d.budgetAlertPercent) || 80, 1), 100),
                extraFields: { tags: d.extraTags, paymentMethod: d.extraPayment },
                paymentMethods: d.paymentMethods.split(",").map((m) => m.trim()).filter(Boolean),
            });
            toast.success(L.saved);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const section = "font-semibold text-primary border-b border-base-300 pb-1 mb-3";

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
            <section>
                <h3 className={section}>
                    {L.language} / {L.theme}
                </h3>
                <div className="flex flex-wrap gap-6">
                    <div className="join">
                        <button type="button" className={`btn btn-sm join-item ${lang === "en" ? "btn-primary" : ""}`} onClick={() => setLang("en")}>
                            {L.english}
                        </button>
                        <button type="button" className={`btn btn-sm join-item ${lang === "bn" ? "btn-primary" : ""}`} onClick={() => setLang("bn")}>
                            {L.bangla}
                        </button>
                    </div>
                    <div className="join">
                        <button type="button" className={`btn btn-sm join-item ${theme === "light" ? "btn-primary" : ""}`} onClick={() => setTheme("light")}>
                            {L.light}
                        </button>
                        <button type="button" className={`btn btn-sm join-item ${theme === "dark" ? "btn-primary" : ""}`} onClick={() => setTheme("dark")}>
                            {L.dark}
                        </button>
                    </div>
                </div>
            </section>

            <section>
                <h3 className={section}>{L.general}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="form-control">
                        <span className="label-text mb-1">{L.currencySymbol}</span>
                        <input className="input input-bordered input-sm" {...register("symbol")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.decimals}</span>
                        <input type="number" min="0" max="4" className="input input-bordered input-sm" {...register("decimals")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.openingWallet}</span>
                        <input type="number" step="any" className="input input-bordered input-sm" {...register("openingAmount")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.openingBankLabel}</span>
                        <input type="number" step="any" className="input input-bordered input-sm" {...register("openingBank")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.openingDate}</span>
                        <input type="date" className="input input-bordered input-sm" {...register("openingDate")} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.numberDigits}</span>
                        <select className="select select-bordered select-sm" {...register("digits")}>
                            <option value="en">{L.digitsEn}</option>
                            <option value="bn">{L.digitsBn}</option>
                        </select>
                    </label>
                </div>
            </section>

            <section>
                <h3 className={section}>{L.entryForm}</h3>
                <label className="label cursor-pointer justify-start gap-3">
                    <input type="checkbox" className="checkbox checkbox-sm" {...register("perRowDate")} />
                    <span className="label-text">{L.perRowDate}</span>
                </label>
                <label className="label cursor-pointer justify-start gap-3">
                    <input type="checkbox" className="checkbox checkbox-sm" {...register("keepDate")} />
                    <span className="label-text">{L.keepDate}</span>
                </label>
            </section>

            <section>
                <h3 className={section}>{L.extraFields}</h3>
                <label className="label cursor-pointer justify-start gap-3">
                    <input type="checkbox" className="checkbox checkbox-sm" {...register("extraTags")} />
                    <span className="label-text">
                        {L.tagsField} <span className="opacity-60">({L.tagsHelp})</span>
                    </span>
                </label>
                <label className="label cursor-pointer justify-start gap-3">
                    <input type="checkbox" className="checkbox checkbox-sm" {...register("extraPayment")} />
                    <span className="label-text">{L.paymentMethodField}</span>
                </label>
                <label className="form-control mt-2">
                    <span className="label-text mb-1">{L.paymentMethodsList}</span>
                    <input className="input input-bordered input-sm" {...register("paymentMethods")} />
                </label>
            </section>

            <section>
                <h3 className={section}>{L.features}</h3>
                <label className="label cursor-pointer justify-start gap-3">
                    <input type="checkbox" className="checkbox checkbox-sm" {...register("budget")} />
                    <span className="label-text">{L.budget}</span>
                </label>
                {watch("budget") && (
                    <label className="form-control ml-9 mb-2 max-w-xs">
                        <span className="label-text mb-1">{L.budgetAlertPercent}</span>
                        <input type="number" min="1" max="100" className="input input-bordered input-sm" {...register("budgetAlertPercent")} />
                    </label>
                )}
                <label className="label cursor-pointer justify-start gap-3 opacity-60">
                    <input type="checkbox" className="checkbox checkbox-sm" disabled {...register("multiWallet")} />
                    <span className="label-text">
                        {L.multiWallet} <span>{L.comingSoon}</span>
                    </span>
                </label>
            </section>

            <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={formState.isSubmitting}>
                {L.save}
            </button>
        </form>
    );
};

export default GeneralSettings;
