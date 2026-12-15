import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useLocation, useNavigate } from "react-router-dom";
import GoogleSignIn from "../../Components/GoogleSignIn";
import { isNative } from "../../utils/platform";
import BrandLogo from "../../Components/BrandLogo";
import ThemeToggle from "../../Components/ThemeToggle";
import LanguageToggle from "../../Components/LanguageToggle";
import useAuth from "../../Hooks/useAuth";
import useSite from "../../Hooks/useSite";
import WaitScreen from "../../Components/WaitScreen";

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { fbUser, user, busy, syncing, syncBackend, logout, authError, setAuthError, loginEmail, registerEmail, resetPassword } = useAuth();
    const { L } = useSite();
    const [mode, setMode] = useState("login");
    const { register, handleSubmit, getValues, formState } = useForm();
    const { errors, isSubmitting } = formState;

    useEffect(() => {
        if (fbUser && user) {
            navigate(location.state?.from || "/", { replace: true });
        }
    }, [fbUser, user, navigate, location.state]);

    const onSubmit = async (data) => {
        if (mode === "login") await loginEmail(data.email, data.password);
        else await registerEmail(data.name, data.email, data.password);
    };

    const onForgot = async () => {
        const email = getValues("email");
        if (!email) {
            setAuthError("app/email-required");
            return;
        }
        const ok = await resetPassword(email);
        if (ok) toast.success(L.resetSent);
    };

    const switchMode = () => {
        setAuthError("");
        setMode(mode === "login" ? "register" : "login");
    };

    // Firebase error codes are translated; backend messages (e.g. server down) are shown as they are
    const errorText = authError ? (authError.includes("/") || authError === "default" ? L.authErrors[authError] || L.authErrors.default : authError) : "";

    // Show a full-screen wait message from the click until we are inside the app:
    // 1) Firebase is checking the password / Google, 2) our server is answering (can be slow when it was idle)
    const working = busy === "login" || busy === "register" || syncing || (fbUser && user);
    const waitTitle = busy === "register" ? L.creatingAccount : busy === "login" ? L.signingIn : L.connectingServer;
    // Firebase accepted the login but our server did not answer: let the person retry without typing again
    const serverFailed = fbUser && !user && !syncing && !busy && authError;

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-base-200 to-base-300 flex items-center justify-center flex-col py-12 px-4 relative">
            {working && <WaitScreen overlay title={waitTitle}></WaitScreen>}
            <div className="absolute top-3 right-3 flex items-center gap-2">
                <LanguageToggle></LanguageToggle>
                <ThemeToggle></ThemeToggle>
            </div>
            <div className="w-full max-w-sm">
                <div className="p-6 md:p-8 bg-base-100 rounded-2xl shadow-2xl space-y-4 border border-base-300">
                    <div className="flex justify-center">
                        <BrandLogo variant="stacked" height={120}></BrandLogo>
                    </div>
                    <p className="text-center text-sm opacity-70">{L.loginSub}</p>
                    {errorText && (
                        <div role="alert" className="alert alert-error text-sm py-2">
                            {errorText}
                        </div>
                    )}
                    {serverFailed && (
                        <div className="flex gap-2 justify-center">
                            <button type="button" className="btn btn-sm btn-primary" onClick={syncBackend}>
                                {L.retryConnect}
                            </button>
                            <button type="button" className="btn btn-sm btn-ghost" onClick={logout}>
                                {L.signOutShort}
                            </button>
                        </div>
                    )}
                    {!isNative() && <GoogleSignIn></GoogleSignIn>}
                    {!isNative() && <div className="divider text-xs my-1">{L.orWithEmail}</div>}

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                        {mode === "register" && (
                            <label className="form-control">
                                <span className="label-text mb-1">{L.fullName}</span>
                                <input className={`input input-bordered input-sm ${errors.name ? "input-error" : ""}`} {...register("name", { required: L.required })} />
                            </label>
                        )}
                        <label className="form-control">
                            <span className="label-text mb-1">{L.email}</span>
                            <input
                                type="email"
                                className={`input input-bordered input-sm ${errors.email ? "input-error" : ""}`}
                                {...register("email", { required: L.required })}
                            />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.password}</span>
                            <input
                                type="password"
                                className={`input input-bordered input-sm ${errors.password ? "input-error" : ""}`}
                                {...register("password", { required: L.required, minLength: { value: 8, message: L.min8 } })}
                            />
                            {errors.password && <span className="text-error text-xs mt-1">{errors.password.message}</span>}
                        </label>
                        {mode === "register" && (
                            <label className="form-control">
                                <span className="label-text mb-1">{L.confirmPassword}</span>
                                <input
                                    type="password"
                                    className={`input input-bordered input-sm ${errors.confirm ? "input-error" : ""}`}
                                    {...register("confirm", { validate: (v) => v === getValues("password") || L.passwordMismatch })}
                                />
                                {errors.confirm && <span className="text-error text-xs mt-1">{errors.confirm.message}</span>}
                            </label>
                        )}
                        <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>
                            {isSubmitting ? <span className="loading loading-spinner loading-sm"></span> : mode === "login" ? L.login : L.register}
                        </button>
                    </form>

                    {mode === "login" && (
                        <button type="button" className="link link-hover text-xs block mx-auto" onClick={onForgot}>
                            {L.forgotPassword}
                        </button>
                    )}
                    <button type="button" className="link link-primary text-sm block mx-auto" onClick={switchMode}>
                        {mode === "login" ? L.noAccount : L.haveAccount}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
