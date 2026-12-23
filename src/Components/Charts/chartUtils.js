import { useEffect, useState } from "react";
import useSite from "../../Hooks/useSite";

const QUERY = "(max-width: 639px)";

// true on a phone-sized screen
export const useIsNarrow = () => {
    const [narrow, setNarrow] = useState(() => window.matchMedia(QUERY).matches);
    useEffect(() => {
        const media = window.matchMedia(QUERY);
        const update = () => setNarrow(media.matches);
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);
    return narrow;
};

// Short axis numbers (1.2M, 50K) so they are never cut off
export const useAxisFmt = () => {
    const { settings } = useSite();
    const format = new Intl.NumberFormat(settings?.ui?.digits === "bn" ? "bn-BD" : "en-US", { notation: "compact", maximumFractionDigits: 1 });
    return (n) => format.format(Number(n) || 0);
};
