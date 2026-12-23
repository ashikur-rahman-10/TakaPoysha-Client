import React, { useState } from "react";
import CatalogManager from "../../Components/CatalogManager";
import GeneralSettings from "./GeneralSettings";
import DataSettings from "./DataSettings";
import AccountSettings from "./AccountSettings";
import ActivityLog from "./ActivityLog";
import RecurringManager from "../../Components/RecurringManager";
import AccountsManager from "../../Components/AccountsManager";
import useSite from "../../Hooks/useSite";

const Settings = () => {
    const { L, multiWallet } = useSite();
    const [tab, setTab] = useState("general");

    const tabs = [
        { key: "general", label: L.general },
        { key: "categories", label: L.categories },
        { key: "sources", label: L.incomeSources },
        { key: "cashin", label: L.cashInSources },
        ...(multiWallet ? [{ key: "accounts", label: L.accountsTab }] : []),
        { key: "recurring", label: L.recurring },
        { key: "data", label: L.data },
        { key: "activity", label: L.activity },
        { key: "account", label: L.account },
    ];

    return (
        <div className="max-w-5xl mx-auto space-y-3">
            <div role="tablist" className="tabs tabs-wrap tabs-boxed bg-base-100 grid grid-cols-3 gap-1 w-full sm:flex sm:flex-wrap sm:w-fit max-w-full">
                {tabs.map((t) => (
                    <button key={t.key} type="button" role="tab" className={`tab h-auto min-h-9 leading-tight py-1 sm:whitespace-nowrap ${tab === t.key ? "tab-active" : ""}`} onClick={() => setTab(t.key)}>
                        {t.label}
                    </button>
                ))}
            </div>
            <div className="bg-base-100 border border-base-300 rounded-box p-3 sm:p-4 min-w-0 overflow-x-auto">
                {tab === "general" && <GeneralSettings></GeneralSettings>}
                {tab === "categories" && <CatalogManager kind="category"></CatalogManager>}
                {tab === "sources" && <CatalogManager kind="source" sourceKind="income"></CatalogManager>}
                {tab === "cashin" && <CatalogManager kind="source" sourceKind="inflow"></CatalogManager>}
                {tab === "accounts" && multiWallet && <AccountsManager></AccountsManager>}
                {tab === "recurring" && <RecurringManager></RecurringManager>}
                {tab === "data" && <DataSettings></DataSettings>}
                {tab === "activity" && <ActivityLog></ActivityLog>}
                {tab === "account" && <AccountSettings></AccountSettings>}
            </div>
        </div>
    );
};

export default Settings;
