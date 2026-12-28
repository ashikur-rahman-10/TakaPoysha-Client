import { useEffect, useState } from "react";

// Pixels the on-screen keyboard covers at the bottom of the page. Android resizes the page itself
// (interactive-widget in index.html), so this is 0 there; iPhone only shrinks the visual viewport.
const useKeyboardOffset = () => {
    const [offset, setOffset] = useState(0);
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return undefined;
        const update = () => setOffset(vv.scale > 1.01 ? 0 : Math.max(Math.round(window.innerHeight - vv.height - vv.offsetTop), 0));
        update();
        vv.addEventListener("resize", update);
        vv.addEventListener("scroll", update);
        return () => {
            vv.removeEventListener("resize", update);
            vv.removeEventListener("scroll", update);
        };
    }, []);
    return offset;
};

export default useKeyboardOffset;
