import React from "react";
import BrandLogo from "./BrandLogo";

// Shown only when the page is printed / saved as PDF
const PrintHeader = ({ title }) => {
    return (
        <div className="hidden print:flex items-center justify-between border-b border-base-300 pb-2 mb-2">
            <BrandLogo variant="horizontal" height={32}></BrandLogo>
            <div className="font-semibold">{title}</div>
        </div>
    );
};

export default PrintHeader;
