import React, { createContext, useCallback, useEffect, useState } from "react";
import {
    EmailAuthProvider,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    reauthenticateWithCredential,
    updatePassword,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithCredential,
    signInWithPopup,
    signOut,
    updateProfile,
} from "firebase/auth";
import { auth, googleProvider } from "../services/firebase";
import { isNative } from "../utils/platform";
import api, { getErrorMessage } from "../services/api";

export const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
    const [fbUser, setFbUser] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState("");
    const [busy, setBusy] = useState(null); // "login" | "register" while an auth action runs
    const [syncing, setSyncing] = useState(false); // talking to our server after Firebase accepted the login

    // Asks our server for the user (creates it on first login). Also used by the "Try again" button.
    const syncBackend = useCallback(async () => {
        setSyncing(true);
        try {
            const res = await api.post("/auth/sync");
            setUser(res.data.data.user);
            setAuthError("");
        } catch (err) {
            setUser(null);
            setAuthError(getErrorMessage(err));
        } finally {
            setSyncing(false);
        }
    }, []);

    // Firebase login state -> sync with our backend (creates the user + defaults on first login)
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (u) => {
            setFbUser(u);
            if (!u) {
                setUser(null);
                setLoading(false);
                return;
            }
            await syncBackend();
            setLoading(false);
        });
        return unsubscribe;
    }, [syncBackend]);

    // Runs an auth action, stores the error code for the Login page, returns true/false
    const run = useCallback(async (action, kind = "login") => {
        setAuthError("");
        setBusy(kind);
        try {
            await action();
            return true;
        } catch (err) {
            setAuthError(err.code || "default");
            return false;
        } finally {
            setBusy(null);
        }
    }, []);

    // Browser: popup. Android app: the native Google account picker, then the same Firebase login.
    const loginWithGoogle = () =>
        run(async () => {
            if (!isNative()) return signInWithPopup(auth, googleProvider);
            const { FirebaseAuthentication } = await import("@capacitor-firebase/authentication");
            const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
            const idToken = result.credential?.idToken;
            if (!idToken) throw new Error("Google sign-in failed");
            return signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
        });

    const loginEmail = (email, password) => run(() => signInWithEmailAndPassword(auth, email, password));

    const registerEmail = (name, email, password) =>
        run(async () => {
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(cred.user, { displayName: name });
            const res = await api.post("/auth/sync", { displayName: name });
            setUser(res.data.data.user);
        }, "register");

    const resetPassword = (email) => run(() => sendPasswordResetEmail(auth, email), "reset");

    const logout = () => signOut(auth);

    // ---- profile (these throw: the Account screen shows the message)
    const updateName = async (name) => {
        await updateProfile(auth.currentUser, { displayName: name });
        const res = await api.post("/auth/sync", { displayName: name });
        setUser(res.data.data.user);
    };

    // Firebase asks for the current password again before it lets you set a new one
    const changePassword = async (currentPassword, newPassword) => {
        const current = auth.currentUser;
        await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, currentPassword));
        await updatePassword(current, newPassword);
    };

    // Removes all data and the login on the server, then signs out here
    const deleteAccount = async () => {
        await api.delete("/auth/account", { data: { confirm: "DELETE" } });
        try {
            Object.keys(localStorage)
                .filter((k) => k.startsWith("draft:"))
                .forEach((k) => localStorage.removeItem(k));
        } catch (err) {
            /* storage blocked: nothing to clean */
        }
        await signOut(auth).catch(() => {});
    };

    const providers = fbUser ? fbUser.providerData.map((p) => p.providerId) : [];

    const value = {
        fbUser,
        user,
        loading,
        busy,
        syncing,
        syncBackend,
        authError,
        setAuthError,
        loginWithGoogle,
        loginEmail,
        registerEmail,
        resetPassword,
        logout,
        updateName,
        changePassword,
        deleteAccount,
        providers,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
