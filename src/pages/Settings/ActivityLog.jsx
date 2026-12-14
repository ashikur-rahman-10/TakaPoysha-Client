import React, { useEffect, useState } from "react";
import api, { getErrorMessage } from "../../services/api";
import toast from "react-hot-toast";
import useSite from "../../Hooks/useSite";
import { useHistoryText } from "../../Components/EntryHistory";

// Latest changes of all entries: who changed what and when (kept for one year)
const ActivityLog = () => {
    const { L, lang } = useSite();
    const { lines, label } = useHistoryText();
    const [items, setItems] = useState(null);

    useEffect(() => {
        api.get("/history", { params: { limit: 150 } })
            .then((res) => setItems(res.data.data))
            .catch((err) => {
                toast.error(getErrorMessage(err));
                setItems([]);
            });
    }, []);

    if (!items) return <span className="loading loading-spinner text-primary"></span>;

    return (
        <div className="space-y-3">
            <p className="text-sm opacity-80">{L.activityHelp}</p>
            {items.length === 0 && <div className="opacity-60">{L.historyNone}</div>}
            <ul className="space-y-2">
                {items.map((h) => (
                    <li key={h._id} className="border-l-2 border-primary/50 pl-3 text-sm">
                        <div className="font-semibold">
                            {label(h)}{" "}
                            <span className="font-normal opacity-60">
                                · {new Date(h.at).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}
                            </span>
                        </div>
                        {h.summary && <div className="opacity-80">{h.summary}</div>}
                        {lines(h).map((t, i) => (
                            <div key={i} className="opacity-80">
                                {t}
                            </div>
                        ))}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default ActivityLog;
