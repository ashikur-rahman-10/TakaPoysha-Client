import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../Hooks/useAuth";
import useSite from "../Hooks/useSite";
import WaitScreen from "./WaitScreen";

const PrivateRoute = ({ children }) => {
    const { fbUser, user, loading } = useAuth();
    const location = useLocation();
    const { L } = useSite();

    if (loading) {
        return <WaitScreen title={L.connectingServer}></WaitScreen>;
    }

    if (!fbUser || !user) {
        return <Navigate to="/login" state={{ from: location.pathname }} replace></Navigate>;
    }

    return children;
};

export default PrivateRoute;
