import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { api, imageUrl } from "../utils/api";
import Hero from "../Components/Hero";
import Contact from "../Components/Contact";

const Home = () => {
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        api("/api/content").then(setData).catch(() => setFailed(true));
    }, []);

    if (failed) return <p className="p-10 text-center">Could not load the portfolio. Please refresh.</p>;
    if (!data) return <div className="flex min-h-screen items-center justify-center"><span className="loading loading-dots loading-lg" /></div>;

    return (
        <main>
            <Hero profile={data.profile} />
            <section className="mx-auto max-w-5xl px-5 py-16">
                <h2 className="mb-8 text-4xl font-bold">Experience</h2>
                <ol className="space-y-8 border-l-2 border-emerald-700 pl-6">
                    {data.experience.map((job) => (
                        <li key={job._id}>
                            <h3 className="text-xl font-bold">{job.title}</h3>
                            <p className="text-emerald-700">{job.company}</p>
                            <p className="text-sm opacity-70">{job.period}</p>
                            <p className="max-w-2xl">{job.description}</p>
                        </li>
                    ))}
                </ol>
            </section>
            <section className="mx-auto max-w-5xl px-5 py-16">
                <h2 className="mb-10 text-4xl font-bold">Projects</h2>
                {data.projects.map((p, i) => (
                    <motion.article key={p._id} style={{ top: 40 + i * 16 }} initial={{ scale: 0.94 }} whileInView={{ scale: 1 }}
                        className="sticky mb-10 grid gap-6 rounded-3xl border border-emerald-900/15 bg-white p-6 md:grid-cols-2">
                        {p.image && <img src={imageUrl(p.image)} alt={p.title} className="aspect-video w-full rounded-2xl object-cover" />}
                        <div className="space-y-3">
                            <h3 className="text-2xl font-bold">{p.title}</h3>
                            <p>{p.description}</p>
                            <p className="text-emerald-700">{p.tech}</p>
                            {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="btn btn-sm rounded-3xl">View project</a>}
                        </div>
                    </motion.article>
                ))}
            </section>
            <section className="mx-auto max-w-5xl px-5 py-16">
                <h2 className="mb-8 text-4xl font-bold">Skills</h2>
                <div className="flex flex-wrap gap-3">
                    {data.skills.map((s) => (
                        <motion.span key={s._id} whileHover={{ y: -4, rotate: -2 }} className="rounded-full border border-emerald-700 px-5 py-2">{s.title}</motion.span>
                    ))}
                </div>
            </section>
            <Contact email={data.profile?.email} />
        </main>
    );
};

export default Home;
