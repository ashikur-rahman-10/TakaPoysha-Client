import React from "react";
import horizontal from "../assets/logo/logo-horizontal.png";
import horizontalDark from "../assets/logo/logo-horizontal-dark.png";
import stacked from "../assets/logo/logo-stacked.png";
import stackedDark from "../assets/logo/logo-stacked-dark.png";
import text from "../assets/logo/logo-text.png";
import textDark from "../assets/logo/logo-text-dark.png";
import icon from "../assets/logo/logo-icon.png";
import coin from "../assets/logo/logo-coin.png";

// [light theme image, dark theme image]. The dark versions have a light "Taka" so it stays readable.
const LOGOS = {
    horizontal: [horizontal, horizontalDark], // coin + name side by side (sidebar, top bar)
    stacked: [stacked, stackedDark], // coin above the name (login page)
    text: [text, textDark], // name only
    icon: [icon, null], // rounded-square app icon
    coin: [coin, null], // coin only
};

// Shows the right logo for the current theme (the switch is done in CSS, so there is no flash).
const BrandLogo = ({ variant = "horizontal", height = 36, className = "" }) => {
    const [light, dark] = LOGOS[variant] || LOGOS.horizontal;

    return (
        <span className={`inline-flex items-center ${className}`}>
            <img src={light} alt="TakaPoysha" style={{ height }} className={`w-auto select-none ${dark ? "logo-light" : ""}`} draggable="false" />
            {dark && <img src={dark} alt="TakaPoysha" style={{ height }} className="logo-dark w-auto select-none" draggable="false" />}
        </span>
    );
};

export const LogoMark = ({ size = 40, className = "" }) => <img src={icon} width={size} height={size} alt="TakaPoysha" className={className} draggable="false" />;

export default BrandLogo;
