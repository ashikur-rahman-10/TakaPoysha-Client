import React from "react";
import { FaMoon, FaSun } from "react-icons/fa";
import useSite from "../Hooks/useSite";

const ThemeToggle = () => {
    const { theme, toggleTheme, L } = useSite();

    return (
        <button type="button" className="btn btn-ghost btn-sm btn-circle" onClick={toggleTheme} title={theme === "dark" ? L.light : L.dark}>
            {theme === "dark" ? <FaSun></FaSun> : <FaMoon></FaMoon>}
        </button>
    );
};

export default ThemeToggle;
