import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { getErrorMessage } from "../../services/api";
import useAuth from "../../Hooks/useAuth";
import useSite from "../../Hooks/useSite";

const section = "font-semibold text-primary border-b border-base-300 pb-1 mb-3";

// Firebase error code -> text (login errors already have translations in L.authErrors)
const authMessage = (L, err) => {
    if (err?.code === "auth/wrong-password" || err?.code === "auth/invalid-credential" || err?.code === "auth/invalid-login-credentials") return L.wrongPassword;
    if (err?.code === "auth/requires-recent-login") return L.needRecentLogin;
    if (err?.code && L.authErrors[err.code]) return L.authErrors[err.code];
    return getErrorMessage(err);
};

// Settings > Account: profile name, password (email login only), delete account
const AccountSettings = () => {
    const { L } = useSite();
    const { user, fbUser, providers, updateName, changePassword, deleteAccount } = useAuth();
    const hasPassword = providers.includes("password");
    const [confirmText, setConfirmText] = useState("");
    const [deleting, setDeleting] = useState(false);

    const profile = useForm({ defaultValues: { name: "" } });
    const password = useForm({ defaultValues: { current: "", next: "", confirm: "" } });

    useEffect(() => {
        profile.reset({ name: user?.displayName || fbUser?.displayName || "" });
    }, [user, fbUser]); // eslint-disable-line react-hooks/exhaustive-deps

    const onProfile = async (d) => {
        try {
            await updateName(d.name.trim());
            toast.success(L.saved);
        } catch (err) {
            toast.error(authMessage(L, err));
        }
    };

    const onPassword = async (d) => {
        try {
            await changePassword(d.current, d.next);
            toast.success(L.passwordChanged);
            password.reset();
        } catch (err) {
            toast.error(authMessage(L, err));
        }
    };

    const onDelete = async () => {
        setDeleting(true);
        try {
            await deleteAccount();
            toast.success(L.accountDeleted);
        } catch (err) {
            toast.error(authMessage(L, err));
            setDeleting(false);
        }
    };

    const providerText = providers.map((p) => (p === "google.com" ? "Google" : p === "password" ? "Email / Password" : p)).join(", ");

    return (
        <div className="space-y-8 max-w-xl">
            <section>
                <h3 className={section}>{L.profile}</h3>
                <form onSubmit={profile.handleSubmit(onProfile)} className="space-y-3">
                    <div className="text-sm break-words">
                        <span className="opacity-70">{L.email}:</span> <b>{user?.email}</b>
                        <br />
                        <span className="opacity-70">{L.signedInWith}:</span> {providerText}
                    </div>
                    <label className="form-control">
                        <span className="label-text mb-1">{L.displayName}</span>
                        <input className="input input-bordered input-sm" maxLength={80} {...profile.register("name", { required: true })} />
                    </label>
                    <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={profile.formState.isSubmitting}>
                        {L.save}
                    </button>
                </form>
            </section>

            <section>
                <h3 className={section}>{L.changePassword}</h3>
                {hasPassword ? (
                    <form onSubmit={password.handleSubmit(onPassword)} className="space-y-3">
                        <label className="form-control">
                            <span className="label-text mb-1">{L.currentPassword}</span>
                            <input type="password" autoComplete="current-password" className="input input-bordered input-sm" {...password.register("current", { required: L.required })} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.newPassword}</span>
                            <input
                                type="password"
                                autoComplete="new-password"
                                className={`input input-bordered input-sm ${password.formState.errors.next ? "input-error" : ""}`}
                                {...password.register("next", { required: L.required, minLength: { value: 8, message: L.min8 } })}
                            />
                            {password.formState.errors.next && <span className="text-error text-xs mt-1">{password.formState.errors.next.message}</span>}
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-1">{L.confirmPassword}</span>
                            <input
                                type="password"
                                autoComplete="new-password"
                                className={`input input-bordered input-sm ${password.formState.errors.confirm ? "input-error" : ""}`}
                                {...password.register("confirm", { validate: (v) => v === password.getValues("next") || L.passwordMismatch })}
                            />
                            {password.formState.errors.confirm && <span className="text-error text-xs mt-1">{password.formState.errors.confirm.message}</span>}
                        </label>
                        <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={password.formState.isSubmitting}>
                            {L.changePassword}
                        </button>
                    </form>
                ) : (
                    <p className="text-sm opacity-80">{L.passwordGoogle}</p>
                )}
            </section>

            <section>
                <h3 className="font-semibold text-error border-b border-error/40 pb-1 mb-3">{L.deleteAccountTitle}</h3>
                <p className="text-sm opacity-80 mb-2">{L.deleteAccountHelp}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <input className="input input-bordered input-sm w-full sm:w-auto" placeholder={L.typeDeleteConfirm} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
                    <button type="button" className="btn btn-error btn-sm" disabled={confirmText !== "DELETE" || deleting} onClick={onDelete}>
                        {deleting ? <span className="loading loading-spinner loading-xs"></span> : L.deleteAccountBtn}
                    </button>
                </div>
            </section>
        </div>
    );
};

export default AccountSettings;
