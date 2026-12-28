import React from "react";
import { motion } from "motion/react";
import { FaFacebook, FaGithub, FaLinkedin } from "react-icons/fa";
import { imageUrl } from "../utils/api";

const Build = ({ delay, children }) => (
    <div className="relative">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>{children}</motion.div>
        <motion.span aria-hidden className="absolute inset-0 rounded border-2 border-dashed border-emerald-600/50 bg-emerald-50"
            initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay }} />
    </div>
);

const socials = { github: FaGithub, linkedin: FaLinkedin, facebook: FaFacebook };

const Hero = ({ profile }) => (
    <header className="mx-auto flex min-h-[85vh] max-w-5xl flex-col-reverse items-center justify-center gap-10 px-5 md:flex-row md:justify-between">
        <div className="max-w-xl space-y-4">
            <Build delay={0.5}><h1 className="text-5xl font-bold md:text-7xl">{profile?.name || "Your name"}</h1></Build>
            <Build delay={0.9}><p className="text-2xl text-emerald-700">{profile?.role || "Your role"}</p></Build>
            <Build delay={1.3}><p>{profile?.about || "Add your about text from the admin panel."}</p></Build>
            <Build delay={1.7}><a href="#contact" className="btn rounded-3xl bg-emerald-700 text-white">Contact me</a></Build>
            <div className="flex items-center gap-4 text-2xl">
                {profile?.resume && <a href={profile.resume} target="_blank" rel="noreferrer" className="btn btn-outline rounded-3xl">Download resume</a>}
                {Object.entries(socials).map(([key, Icon]) => profile?.[key] && (
                    <a key={key} href={profile[key]} target="_blank" rel="noreferrer" aria-label={key}><Icon /></a>
                ))}
            </div>
        </div>
        {profile?.image && (
            <Build delay={2}><img src={imageUrl(profile.image)} alt={profile.name} className="size-64 rounded-[2rem] object-cover md:size-80" /></Build>
        )}
    </header>
);

export default Hero;
