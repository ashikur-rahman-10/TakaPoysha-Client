import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { FaBars, FaCalendarAlt, FaChartPie, FaCog, FaInfoCircle, FaHandHoldingUsd, FaListUl, FaPlusCircle, FaSignOutAlt, FaTable, FaUsers } from "react-icons/fa";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import useAuth from "../Hooks/useAuth";
import useSite from "../Hooks/useSite";

const Layout = () => {
    const { user, fbUser, logout } = useAuth();
    const { L, ready } = useSite();
    const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);

    useEffect(() => {
        const up = () => setOnline(true);
        const down = () => setOnline(false);
        window.addEventListener("online", up);
        window.addEventListener("offline", down);
        return () => {
            window.removeEventListener("online", up);
            window.removeEventListener("offline", down);
        };
    }, []);

    const links = [
        { to: "/", label: L.dashboard, icon: <FaChartPie></FaChartPie>, end: true },
        { to: "/add", label: L.addEntry, icon: <FaPlusCircle></FaPlusCircle> },
        { to: "/report/month", label: L.monthReport, icon: <FaTable></FaTable> },
        { to: "/report/year", label: L.yearReport, icon: <FaCalendarAlt></FaCalendarAlt> },
        { to: "/loans", label: L.loans, icon: <FaHandHoldingUsd></FaHandHoldingUsd> },
        { to: "/family", label: L.family, icon: <FaUsers></FaUsers> },
        { to: "/entries", label: L.entries, icon: <FaListUl></FaListUl> },
        { to: "/settings", label: L.settings, icon: <FaCog></FaCog> },
        { to: "/about", label: L.about, icon: <FaInfoCircle></FaInfoCircle> },
    ];

    const closeDrawer = () => {
        const el = document.getElementById("main-drawer");
        if (el) el.checked = false;
    };

    const initial = (user?.displayName || user?.email || "?").charAt(0).toUpperCase();

    return (
        <div className="drawer lg:drawer-open">
            <input id="main-drawer" type="checkbox" className="drawer-toggle" />
            <div className="drawer-content flex flex-col min-h-dvh min-w-0 bg-base-200">
                <div className="navbar bg-base-100 border-b border-base-300 min-h-12 px-3 sticky top-0 z-20 gap-2 print:hidden">
                    <label htmlFor="main-drawer" className="btn btn-ghost btn-sm lg:hidden">
                        <FaBars></FaBars>
                    </label>
                    <div className="flex-1 px-1 lg:hidden">
                        <Link to="/" aria-label={L.dashboard} className="inline-flex">
                            <BrandLogo variant="horizontal" height={30}></BrandLogo>
                        </Link>
                    </div>
                    <div className="flex-1 hidden lg:block"></div>
                    <LanguageToggle></LanguageToggle>
                    <ThemeToggle></ThemeToggle>
                    <div className="dropdown dropdown-end">
                        <div tabIndex={0} role="button" className="avatar placeholder cursor-pointer">
                            <div className="bg-primary text-primary-content w-8 rounded-full">
                                {fbUser?.photoURL ? <img src={fbUser.photoURL} alt="" referrerPolicy="no-referrer" /> : <span>{initial}</span>}
                            </div>
                        </div>
                        <ul tabIndex={0} className="dropdown-content menu bg-base-100 border border-base-300 rounded-box z-30 w-56 p-2 shadow mt-2">
                            <li className="menu-title normal-case break-all">{user?.email}</li>
                            <li>
                                <button type="button" onClick={logout}>
                                    <FaSignOutAlt></FaSignOutAlt> {L.logout}
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
                {!online && (
                    <div role="status" className="bg-warning text-warning-content text-center text-xs px-3 py-1 print:hidden">
                        {L.offlineBanner}
                    </div>
                )}
                <main className="p-3 md:p-4 flex-1 min-w-0 max-w-full">
                    {ready ? (
                        <Outlet></Outlet>
                    ) : (
                        <div className="flex justify-center py-20">
                            <span className="loading loading-spinner loading-lg text-primary"></span>
                        </div>
                    )}
                </main>
            </div>
            <div className="drawer-side z-30 print:hidden">
                <label htmlFor="main-drawer" aria-label="close sidebar" className="drawer-overlay"></label>
                <ul className="menu bg-base-100 w-64 lg:w-56 min-h-full border-r border-base-300 p-2 gap-1">
                    <li className="px-2 py-3">
                        <Link to="/" onClick={closeDrawer} aria-label={L.dashboard} className="!p-0 hover:!bg-transparent">
                            <BrandLogo variant="horizontal" height={38}></BrandLogo>
                        </Link>
                    </li>
                    {links.map((link) => (
                        <li key={link.to}>
                            <NavLink to={link.to} end={link.end} onClick={closeDrawer} className={({ isActive }) => (isActive ? "active" : "")}>
                                {link.icon} {link.label}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default Layout;
