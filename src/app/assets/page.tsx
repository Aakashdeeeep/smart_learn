"use client";

import MainLayout from "@/components/layout/MainLayout";
import { motion, Variants } from "framer-motion";

const assets = [
    { id: 1, name: "Intro_to_Subatomic.pdf", type: "pdf", status: "Processed", size: "2.4 MB", date: "2 days ago", icon: "picture_as_pdf", color: "red" },
    { id: 2, name: "Lecture_Recording_01.mp3", type: "audio", status: "Transcribing", size: "125 MB", date: "1 hour ago", icon: "audio_file", color: "purple" },
    { id: 3, name: "Quantum_Computing.pptx", type: "presentation", status: "Processed", size: "14 MB", date: "1 week ago", icon: "co_present", color: "orange" },
    { id: 4, name: "Heisenberg_Biography.docx", type: "document", status: "Processed", size: "1.2 MB", date: "3 days ago", icon: "description", color: "blue" },
    { id: 5, name: "Wave_Interference.mp4", type: "video", status: "Queued", size: "350 MB", date: "Just now", icon: "video_file", color: "cyan" },
    { id: 6, name: "Exam_Notes_Final.pdf", type: "pdf", status: "Processed", size: "890 KB", date: "Yesterday", icon: "picture_as_pdf", color: "red" },
    { id: 7, name: "Study_Group_Recording.mp3", type: "audio", status: "Processed", size: "67 MB", date: "4 days ago", icon: "audio_file", color: "purple" },
    { id: 8, name: "Particle_Physics_Sim.py", type: "code", status: "Processed", size: "12 KB", date: "5 days ago", icon: "code", color: "emerald" },
];

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 15 },
    visible: (i: number) => ({
        opacity: 1, y: 0,
        transition: { delay: i * 0.05, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
    }),
};

export default function AssetLibrary() {
    return (
        <MainLayout>
            <div className="p-8">
                {/* Header */}
                <motion.div
                    className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <div>
                        <p className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-2">Resource Management</p>
                        <h1 className="text-4xl font-bold text-white mb-1 text-glow-white">Asset Library</h1>
                        <p className="text-slate-500 text-sm">{assets.length} files &bull; 580 MB total</p>
                    </div>
                    <div className="flex gap-3">
                        <button className="vision-glass px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-all flex items-center gap-2">
                            <span className="material-symbols-outlined text-lg">sort</span> Sort
                        </button>
                        <button className="bg-gradient-to-r from-primary to-cyan-500 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 hover:opacity-90 transition-all neon-glow-primary">
                            <span className="material-symbols-outlined text-lg">cloud_upload</span> Upload
                        </button>
                    </div>
                </motion.div>

                {/* Filter Tabs */}
                <div className="flex gap-2 mb-8">
                    {['All Files', 'PDFs', 'Audio/Video', 'Documents', 'Code'].map((tab, i) => (
                        <button
                            key={tab}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${i === 0
                                ? 'bg-primary/10 text-primary border border-primary/20'
                                : 'text-slate-500 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {assets.map((asset, i) => (
                        <motion.div
                            key={asset.id}
                            className="vision-glass rounded-2xl p-5 hover-lift cursor-pointer relative overflow-hidden group"
                            custom={i} initial="hidden" animate="visible" variants={fadeUp}
                        >
                            {/* Ambient glow for transcribing items */}
                            {asset.status === "Transcribing" && (
                                <div className="absolute top-0 right-0 w-28 h-28 bg-primary/15 rounded-full blur-[40px] animate-pulse" />
                            )}

                            {/* File icon */}
                            <div className="flex justify-between items-start mb-5 relative z-10">
                                <div className={`size-12 rounded-xl bg-${asset.color}-500/10 flex items-center justify-center border border-${asset.color}-500/20 group-hover:scale-110 transition-transform`}>
                                    <span className={`material-symbols-outlined text-${asset.color}-400 text-2xl`}>{asset.icon}</span>
                                </div>
                                <button className="text-slate-600 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                                    <span className="material-symbols-outlined text-lg">more_horiz</span>
                                </button>
                            </div>

                            {/* File info */}
                            <h3 className="font-bold text-white mb-1 truncate text-sm relative z-10 group-hover:text-primary transition-colors" title={asset.name}>{asset.name}</h3>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 mb-4 relative z-10">
                                <span>{asset.size}</span>
                                <span className="size-1 bg-slate-600 rounded-full" />
                                <span>{asset.date}</span>
                            </div>

                            {/* Status Badge */}
                            <div className="relative z-10">
                                {asset.status === "Processed" && (
                                    <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider">
                                        <span className="material-symbols-outlined text-[11px]">check_circle</span> Processed
                                    </span>
                                )}
                                {asset.status === "Transcribing" && (
                                    <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider neon-glow-primary">
                                        <span className="material-symbols-outlined text-[11px] animate-spin">sync</span> Transcribing...
                                    </span>
                                )}
                                {asset.status === "Queued" && (
                                    <span className="inline-flex items-center gap-1.5 bg-white/5 text-slate-400 border border-white/10 px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider">
                                        <span className="material-symbols-outlined text-[11px]">schedule</span> Queued
                                    </span>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </MainLayout>
    );
}
