import React from "react";

// Excel-like box: coloured title bar + body
const Panel = ({ title, children, className = "", bodyClass = "" }) => {
    return (
        <section className={`bg-base-100 border border-base-300 rounded-box overflow-hidden ${className}`}>
            <div className="bg-primary text-primary-content px-3 py-1 font-semibold">{title}</div>
            <div className={bodyClass}>{children}</div>
        </section>
    );
};

export default Panel;
