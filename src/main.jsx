import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import AuthProvider from "./Providers/AuthProvider";
import SiteProvider from "./Providers/SiteProvider";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <SiteProvider>
                    <App></App>
                    <Toaster position="top-right"></Toaster>
                </SiteProvider>
            </AuthProvider>
        </BrowserRouter>
    </React.StrictMode>
);

// Offline shell: the app opens without internet (data still needs internet). Production only.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
}
