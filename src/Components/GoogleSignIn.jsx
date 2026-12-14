import React from "react";
import { FcGoogle } from "react-icons/fc";
import useAuth from "../Hooks/useAuth";
import useSite from "../Hooks/useSite";

const GoogleSignIn = () => {
    const { loginWithGoogle } = useAuth();
    const { L } = useSite();

    return (
        <button type="button" className="btn btn-outline w-full gap-2" onClick={loginWithGoogle}>
            <FcGoogle className="text-xl"></FcGoogle>
            {L.continueGoogle}
        </button>
    );
};

export default GoogleSignIn;
