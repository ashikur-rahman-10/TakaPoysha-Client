import React, { useEffect, useState } from "react";
import useSite from "../Hooks/useSite";

// Spinner + message. After a few seconds it explains that the (free) server may be waking up,
// so nobody wonders whether the login is stuck.
const WaitScreen = ({ title, overlay = false, slowAfter = 6000 }) => {
    const { L } = useSite();
    const [slow, setSlow] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setSlow(true), slowAfter);
        return () => clearTimeout(t);
    }, [slowAfter]);

    const box = (
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 text-center px-6 max-w-xs">
            <span className="loading loading-spinner loading-lg text-primary"></span>
            <p className="font-semibold">{title}</p>
            <p className="text-xs opacity-70">{L.pleaseWait}</p>
            {slow && <p className="text-xs opacity-70 bg-base-200 rounded-lg px-3 py-2">{L.serverSlow}</p>}
        </div>
    );

    if (!overlay) return <div className="min-h-screen flex items-center justify-center bg-base-200">{box}</div>;
    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-base-100/90 backdrop-blur-sm">{box}</div>;
};

export default WaitScreen;
