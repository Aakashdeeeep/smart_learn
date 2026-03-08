"use client";

import MainLayout from "@/components/layout/MainLayout";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    TimetableEntry, DAYS, TIME_SLOTS, SUBJECT_COLORS,
    getTimetable, addTimetableEntry, deleteTimetableEntry,
} from "@/lib/store";

export default function Timetable() {
    const [entries, setEntries] = useState<TimetableEntry[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);

    // Form state
    const [subject, setSubject] = useState("");
    const [day, setDay] = useState("Monday");
    const [startTime, setStartTime] = useState("09:00");
    const [endTime, setEndTime] = useState("10:00");
    const [room, setRoom] = useState("");
    const [professor, setProfessor] = useState("");
    const [color, setColor] = useState("primary");

    const loadData = useCallback(async () => {
        try {
            const data = await getTimetable();
            setEntries(data);
        } catch (err) {
            console.error("Error loading timetable:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const handleAdd = async () => {
        if (!subject.trim()) return;
        try {
            await addTimetableEntry({ subject, day, startTime, endTime, room, professor, color });
            setShowModal(false);
            setSubject(""); setRoom(""); setProfessor("");
            await loadData();
        } catch (err) {
            console.error("Error adding entry:", err);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteTimetableEntry(id);
            await loadData();
        } catch (err) {
            console.error("Error deleting:", err);
        }
    };

    const getEntryForSlot = (d: string, time: string) =>
        entries.find((e) => e.day === d && e.startTime === time);

    const getColorClasses = (key: string) =>
        SUBJECT_COLORS.find((c) => c.key === key) || SUBJECT_COLORS[0];

    const currentHour = new Date().getHours();

    return (
        <MainLayout>
            <div className="p-8">
                {/* Header */}
                <motion.div
                    className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                >
                    <div>
                        <p className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-2">Schedule Manager</p>
                        <h1 className="text-4xl font-bold text-white mb-1 text-glow-white">Timetable</h1>
                        <p className="text-slate-500 text-sm">{entries.length} classes scheduled this week</p>
                    </div>
                    <button
                        onClick={() => setShowModal(true)}
                        className="bg-gradient-to-r from-primary to-cyan-500 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 hover:opacity-90 transition-all neon-glow-primary"
                    >
                        <span className="material-symbols-outlined text-lg">add_circle</span> Add Class
                    </button>
                </motion.div>

                {/* Timetable Grid */}
                <div className="overflow-x-auto">
                    <div className="min-w-[900px]">
                        {/* Day headers */}
                        <div className="grid grid-cols-7 gap-2 mb-2">
                            <div className="p-3 text-[10px] font-bold text-slate-600 uppercase tracking-widest">Time</div>
                            {DAYS.map((d) => (
                                <div key={d} className="p-3 text-center vision-glass rounded-xl">
                                    <span className="text-xs font-bold text-white">{d.slice(0, 3)}</span>
                                    <span className="text-[9px] text-slate-500 block">{d}</span>
                                </div>
                            ))}
                        </div>

                        {/* Time rows */}
                        {loading ? (
                            <div className="flex items-center justify-center h-64">
                                <span className="material-symbols-outlined text-primary animate-spin text-4xl">sync</span>
                            </div>
                        ) : (
                            TIME_SLOTS.map((time) => {
                                const hour = parseInt(time);
                                const isNow = hour === currentHour;
                                return (
                                    <div key={time} className={`grid grid-cols-7 gap-2 mb-1.5 relative ${isNow ? "z-10" : ""}`}>
                                        {/* Now indicator */}
                                        {isNow && (
                                            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-primary/40 z-20 pointer-events-none rounded-full neon-glow-primary" />
                                        )}

                                        {/* Time label */}
                                        <div className={`flex items-center px-3 text-[10px] tabular-nums font-bold ${isNow ? "text-primary" : "text-slate-600"}`}>
                                            {time}
                                        </div>

                                        {/* Day cells */}
                                        {DAYS.map((d) => {
                                            const entry = getEntryForSlot(d, time);
                                            if (entry) {
                                                const c = getColorClasses(entry.color);
                                                return (
                                                    <motion.div
                                                        key={`${d}-${time}`}
                                                        className={`${c.bg} ${c.border} border rounded-xl p-3 cursor-pointer group relative overflow-hidden`}
                                                        whileHover={{ scale: 1.02 }}
                                                        layout
                                                    >
                                                        <div className="flex justify-between items-start">
                                                            <div>
                                                                <p className={`text-xs font-bold ${c.text}`}>{entry.subject}</p>
                                                                <p className="text-[9px] text-slate-500 mt-0.5">{entry.room}</p>
                                                                <p className="text-[9px] text-slate-600">{entry.professor}</p>
                                                            </div>
                                                            <button
                                                                onClick={() => entry.id && handleDelete(entry.id)}
                                                                className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all p-0.5 rounded"
                                                            >
                                                                <span className="material-symbols-outlined text-sm">close</span>
                                                            </button>
                                                        </div>
                                                        <p className="text-[8px] text-slate-600 mt-1">{entry.startTime} – {entry.endTime}</p>
                                                    </motion.div>
                                                );
                                            }
                                            return (
                                                <div
                                                    key={`${d}-${time}`}
                                                    onClick={() => { setDay(d); setStartTime(time); setEndTime(`${parseInt(time) + 1}:00`); setShowModal(true); }}
                                                    className="rounded-xl border border-transparent hover:border-white/10 hover:bg-white/[0.02] cursor-pointer transition-all min-h-[60px] flex items-center justify-center"
                                                >
                                                    <span className="material-symbols-outlined text-white/5 group-hover:text-white/20 text-lg">add</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* ═══ Add Class Modal ═══ */}
                <AnimatePresence>
                    {showModal && (
                        <motion.div
                            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setShowModal(false)}
                        >
                            <motion.div
                                className="vision-glass-heavy rounded-3xl p-8 w-full max-w-md border border-white/10"
                                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                                    <span className="material-symbols-outlined text-primary">event</span>
                                    Add Class
                                </h2>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Subject Name *</label>
                                        <input
                                            value={subject} onChange={(e) => setSubject(e.target.value)}
                                            placeholder="e.g. Quantum Mechanics II"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none transition-colors"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Day</label>
                                            <select value={day} onChange={(e) => setDay(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none">
                                                {DAYS.map((d) => <option key={d} value={d} className="bg-[#0a1216]">{d}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Color</label>
                                            <div className="flex gap-1.5 flex-wrap">
                                                {SUBJECT_COLORS.map((c) => (
                                                    <button key={c.key}
                                                        onClick={() => setColor(c.key)}
                                                        className={`size-7 rounded-lg ${c.bg} border-2 transition-all ${color === c.key ? c.border + " scale-110" : "border-transparent"}`}
                                                        title={c.label}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Start Time</label>
                                            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">End Time</label>
                                            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Room</label>
                                            <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="e.g. LH-301"
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Professor</label>
                                            <input value={professor} onChange={(e) => setProfessor(e.target.value)} placeholder="e.g. Dr. Khan"
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-3 mt-8">
                                    <button onClick={() => setShowModal(false)}
                                        className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                                        Cancel
                                    </button>
                                    <button onClick={handleAdd}
                                        className="flex-1 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all neon-glow-primary">
                                        Add Class
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MainLayout>
    );
}
