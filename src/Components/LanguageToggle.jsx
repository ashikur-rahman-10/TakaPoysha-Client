import React from "react";
import useSite from "../Hooks/useSite";

const LanguageToggle = () => {
    const { lang, setLang } = useSite();

    return (
        <div className="join">
            <button type="button" className={`btn btn-xs join-item ${lang === "en" ? "btn-primary" : "btn-ghost"}`} onClick={() => setLang("en")}>
                EN
            </button>
            <button type="button" className={`btn btn-xs join-item ${lang === "bn" ? "btn-primary" : "btn-ghost"}`} onClick={() => setLang("bn")}>
                বাং
            </button>
        </div>
    );
};

export default LanguageToggle;
