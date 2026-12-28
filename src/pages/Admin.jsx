import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import useAuth from "../Hooks/useAuth";
import { api } from "../utils/api";
import GoogleSignIn from "../Components/GoogleSignIn";
import ContentForm from "../Components/ContentForm";

const fields = {
    profile: ["name", "role", "about", "email", "image", "resume", "github", "linkedin", "facebook"],
    experience: ["title", "company", "period", "from", "description"],
    projects: ["title", "description", "tech", "link", "image"],
    skills: ["title"],
};

const Admin = () => {
    const { user, loading, logout } = useAuth();
    const [tab, setTab] = useState("profile");
    const [items, setItems] = useState(null);
    const [editing, setEditing] = useState({});
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setItems(null);
        setError("");
        try {
            // messages is admin-only, so it also verifies access for the profile tab
            const list = await api(`/api/admin/${tab === "profile" ? "messages" : tab}`, { user });
            setItems(tab === "profile" ? [(await api("/api/content")).profile || {}] : list);
        } catch (err) {
            setError(err.message);
        }
    }, [tab, user]);

    useEffect(() => {
        if (user) load();
    }, [user, load]);

    const run = async (path, method, body) => {
        try {
            await api(path, { method, body, user });
            toast.success(method === "DELETE" ? "Deleted" : "Saved");
            setEditing({});
            load();
        } catch (err) {
            toast.error(err.message);
        }
    };

    const save = (body) => {
        if (tab === "profile") return run("/api/profile", "PUT", body);
        return run(`/api/admin/${tab}${editing._id ? `/${editing._id}` : ""}`, editing._id ? "PUT" : "POST", body);
    };

    if (loading) return <p className="p-10 text-center">Loading…</p>;
    if (!user) return <div className="mx-auto max-w-sm px-5 py-32"><GoogleSignIn /></div>;

    return (
        <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
            <nav className="flex flex-wrap gap-2">
                {["profile", "experience", "projects", "skills", "messages"].map((name) => (
                    <button key={name} onClick={() => { setTab(name); setItems(null); setEditing({}); }} className={`btn btn-sm capitalize ${tab === name ? "btn-neutral" : ""}`}>{name}</button>
                ))}
                <button onClick={logout} className="btn btn-sm btn-ghost ml-auto">Sign out</button>
            </nav>
            {error && <p className="text-error">{error}</p>}
            {!error && !items && <span className="loading loading-dots" />}
            {items && tab === "profile" && <ContentForm key="profile" fields={fields.profile} values={items[0]} onSave={save} />}
            {items && ["experience", "projects", "skills"].includes(tab) && (
                <ContentForm key={`${tab}-${editing._id || "new"}`} fields={fields[tab]} values={editing} onSave={save} />
            )}
            {items && tab !== "profile" && items.map((item) => (
                <div key={item._id} className="flex items-start gap-3 rounded-xl bg-white p-4">
                    <div className="min-w-0 flex-1 break-words">
                        <p className="font-bold">{item.title || item.name}</p>
                        {tab === "messages" && <><a href={`mailto:${item.email}`} className="link">{item.email}</a><p>{item.message}</p></>}
                    </div>
                    {tab !== "messages" && <button aria-label="Edit" onClick={() => setEditing(item)} className="btn btn-sm"><FiEdit2 /></button>}
                    <button aria-label="Delete" onClick={() => run(`/api/admin/${tab}/${item._id}`, "DELETE")} className="btn btn-sm text-error"><FiTrash2 /></button>
                </div>
            ))}
            {items?.length === 0 && <p>Nothing here yet.</p>}
        </main>
    );
};

export default Admin;
