"use client";

import MainLayout from "@/components/layout/MainLayout";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Subject, MarkEntry, SUBJECT_COLORS,
    getSubjects, addSubject, deleteSubject,
    getMarks, addMark, deleteMark,
    getLetterGrade, calculateGPA,
} from "@/lib/store";

export default function MarksTracker() {
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [marks, setMarks] = useState<MarkEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [showSubjectModal, setShowSubjectModal] = useState(false);
    const [showMarkModal, setShowMarkModal] = useState(false);
    const [activeSubject, setActiveSubject] = useState<string | null>(null);

    // Subject form
    const [sName, setSName] = useState("");
    const [sCode, setSCode] = useState("");
    const [sCredits, setSCredits] = useState(3);
    const [sColor, setSColor] = useState("primary");
    const [sSemester, setSSemester] = useState(1);

    // Mark form
    const [mExam, setMExam] = useState("");
    const [mMax, setMMax] = useState(100);
    const [mScored, setMScored] = useState(0);
    const [mWeight, setMWeight] = useState(100);
    const [mDate, setMDate] = useState(new Date().toISOString().split("T")[0]);

    const loadData = useCallback(async () => {
        try {
            const [s, m] = await Promise.all([getSubjects(), getMarks()]);
            setSubjects(s);
            setMarks(m);
        } catch (err) {
            console.error("Error loading:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const handleAddSubject = async () => {
        if (!sName.trim()) return;
        await addSubject({ name: sName, code: sCode, credits: sCredits, color: sColor, semester: sSemester });
        setShowSubjectModal(false);
        setSName(""); setSCode("");
        await loadData();
    };

    const handleDeleteSubject = async (id: string) => {
        await deleteSubject(id);
        // Also delete all marks for this subject
        const subjectMarks = marks.filter((m) => m.subjectId === id);
        await Promise.all(subjectMarks.map((m) => deleteMark(m.id!)));
        await loadData();
    };

    const handleAddMark = async () => {
        if (!mExam.trim() || !activeSubject) return;
        await addMark({ subjectId: activeSubject, examName: mExam, maxMarks: mMax, scoredMarks: mScored, weightage: mWeight, date: mDate });
        setShowMarkModal(false);
        setMExam(""); setMScored(0);
        await loadData();
    };

    const handleDeleteMark = async (id: string) => {
        await deleteMark(id);
        await loadData();
    };

    const { subjectGPAs, overallGPA } = calculateGPA(marks, subjects);

    const getSubjectMarks = (subjectId: string) => marks.filter((m) => m.subjectId === subjectId);
    const getSubjectPercentage = (subjectId: string) => {
        const sm = getSubjectMarks(subjectId);
        if (sm.length === 0) return 0;
        const total = sm.reduce((a, m) => a + m.scoredMarks, 0);
        const max = sm.reduce((a, m) => a + m.maxMarks, 0);
        return max > 0 ? (total / max) * 100 : 0;
    };

    const getColorClasses = (key: string) => SUBJECT_COLORS.find((c) => c.key === key) || SUBJECT_COLORS[0];

    // Grade distribution
    const gradeCounts = { "A+": 0, A: 0, "B+": 0, B: 0, C: 0, D: 0, F: 0 };
    subjects.forEach((s) => {
        const pct = getSubjectPercentage(s.id!);
        if (pct > 0) {
            const grade = getLetterGrade(pct) as keyof typeof gradeCounts;
            if (grade in gradeCounts) gradeCounts[grade]++;
        }
    });

    return (
        <MainLayout>
            <div className="p-8">
                {/* Header */}
                <motion.div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div>
                        <p className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-2">Academic Performance</p>
                        <h1 className="text-4xl font-bold text-white mb-1 text-glow-white">Marks Tracker</h1>
                        <p className="text-slate-500 text-sm">{subjects.length} subjects &bull; {marks.length} entries</p>
                    </div>
                    <button onClick={() => setShowSubjectModal(true)}
                        className="bg-gradient-to-r from-primary to-cyan-500 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 hover:opacity-90 transition-all neon-glow-primary">
                        <span className="material-symbols-outlined text-lg">add_circle</span> Add Subject
                    </button>
                </motion.div>

                {loading ? (
                    <div className="flex items-center justify-center h-64"><span className="material-symbols-outlined text-primary animate-spin text-4xl">sync</span></div>
                ) : (
                    <>
                        {/* GPA Overview Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                            {/* Overall GPA */}
                            <div className="vision-glass rounded-3xl p-6 relative overflow-hidden hover-glow">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-[40px]" />
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Overall GPA</p>
                                <div className="flex items-end gap-2">
                                    <span className="text-5xl font-bold text-white tabular-nums">{overallGPA.toFixed(2)}</span>
                                    <span className="text-sm text-primary font-bold mb-2">/ 10</span>
                                </div>
                                <div className="w-full h-2 bg-white/5 rounded-full mt-4 overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-primary to-cyan-400 rounded-full transition-all duration-700 neon-glow-primary" style={{ width: `${(overallGPA / 10) * 100}%` }} />
                                </div>
                            </div>

                            {/* Total Subjects */}
                            <div className="vision-glass rounded-3xl p-6 relative overflow-hidden hover-glow">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-[40px]" />
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Active Subjects</p>
                                <span className="text-5xl font-bold text-white tabular-nums">{subjects.length}</span>
                                <p className="text-xs text-slate-500 mt-3">Semester {sSemester}</p>
                            </div>

                            {/* Grade Distribution */}
                            <div className="vision-glass rounded-3xl p-6 relative overflow-hidden hover-glow">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Grade Distribution</p>
                                <div className="flex items-end gap-2 h-16">
                                    {Object.entries(gradeCounts).map(([grade, count]) => (
                                        <div key={grade} className="flex-1 flex flex-col items-center gap-1">
                                            <div className="w-full bg-primary/20 rounded-t-md transition-all" style={{ height: `${Math.max(count * 20, 4)}px` }} />
                                            <span className="text-[8px] font-bold text-slate-500">{grade}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Subject Cards */}
                        {subjects.length === 0 ? (
                            <div className="vision-glass rounded-3xl p-12 text-center">
                                <span className="material-symbols-outlined text-5xl text-slate-600 mb-3 block">school</span>
                                <h3 className="text-lg font-bold text-slate-400 mb-1">No subjects yet</h3>
                                <p className="text-sm text-slate-600">Click &quot;Add Subject&quot; to start tracking your marks</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {subjects.map((subj) => {
                                    const sm = getSubjectMarks(subj.id!);
                                    const pct = getSubjectPercentage(subj.id!);
                                    const grade = getLetterGrade(pct);
                                    const c = getColorClasses(subj.color);
                                    const gpa = subjectGPAs[subj.id!] || 0;

                                    return (
                                        <motion.div key={subj.id} className="vision-glass rounded-2xl p-5 hover-glow" layout>
                                            {/* Subject header */}
                                            <div className="flex justify-between items-center mb-4">
                                                <div className="flex items-center gap-4">
                                                    <div className={`size-12 rounded-xl ${c.bg} flex items-center justify-center border ${c.border}`}>
                                                        <span className={`material-symbols-outlined ${c.text} text-xl`}>school</span>
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-white">{subj.name}</h3>
                                                        <p className="text-[10px] text-slate-500">{subj.code} &bull; {subj.credits} Credits</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <div className="text-right">
                                                        <span className={`text-2xl font-bold ${c.text}`}>{pct > 0 ? pct.toFixed(1) : "—"}%</span>
                                                        <p className="text-[9px] text-slate-500">{grade} &bull; GPA {gpa}</p>
                                                    </div>
                                                    <button onClick={() => { setActiveSubject(subj.id!); setShowMarkModal(true); }}
                                                        className="vision-glass p-2 rounded-lg hover:bg-white/10 transition-colors">
                                                        <span className="material-symbols-outlined text-primary text-lg">add</span>
                                                    </button>
                                                    <button onClick={() => handleDeleteSubject(subj.id!)}
                                                        className="vision-glass p-2 rounded-lg hover:bg-red-500/10 transition-colors">
                                                        <span className="material-symbols-outlined text-red-400 text-lg">delete</span>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Progress bar */}
                                            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-4">
                                                <div className={`h-full bg-gradient-to-r ${c.key === "primary" ? "from-primary to-cyan-400" : `from-${subj.color}-500 to-${subj.color}-400`} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                                            </div>

                                            {/* Marks table */}
                                            {sm.length > 0 && (
                                                <div className="space-y-1.5">
                                                    {sm.map((m) => (
                                                        <div key={m.id} className="flex items-center justify-between bg-white/[0.02] rounded-lg px-4 py-2.5 group">
                                                            <div className="flex items-center gap-3">
                                                                <span className="material-symbols-outlined text-slate-600 text-sm">assignment</span>
                                                                <span className="text-xs font-medium text-slate-300">{m.examName}</span>
                                                            </div>
                                                            <div className="flex items-center gap-4">
                                                                <span className="text-xs text-slate-500">{m.date}</span>
                                                                <span className={`text-sm font-bold ${(m.scoredMarks / m.maxMarks) * 100 >= 60 ? "text-emerald-400" : "text-red-400"}`}>
                                                                    {m.scoredMarks}/{m.maxMarks}
                                                                </span>
                                                                <button onClick={() => handleDeleteMark(m.id!)}
                                                                    className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all">
                                                                    <span className="material-symbols-outlined text-sm">close</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}

                {/* ═══ Add Subject Modal ═══ */}
                <AnimatePresence>
                    {showSubjectModal && (
                        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowSubjectModal(false)}>
                            <motion.div className="vision-glass-heavy rounded-3xl p-8 w-full max-w-md border border-white/10"
                                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}>
                                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                                    <span className="material-symbols-outlined text-primary">school</span> Add Subject
                                </h2>
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Subject Name *</label>
                                        <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="e.g. Data Structures"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Code</label>
                                            <input value={sCode} onChange={(e) => setSCode(e.target.value)} placeholder="CS201"
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Credits</label>
                                            <input type="number" value={sCredits} onChange={(e) => setSCredits(Number(e.target.value))} min={1} max={6}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Semester</label>
                                            <input type="number" value={sSemester} onChange={(e) => setSSemester(Number(e.target.value))} min={1} max={8}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Color</label>
                                            <div className="flex gap-1.5 flex-wrap">
                                                {SUBJECT_COLORS.map((c) => (
                                                    <button key={c.key} onClick={() => setSColor(c.key)}
                                                        className={`size-7 rounded-lg ${c.bg} border-2 transition-all ${sColor === c.key ? c.border + " scale-110" : "border-transparent"}`} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-3 mt-8">
                                    <button onClick={() => setShowSubjectModal(false)} className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400 hover:text-white transition-all">Cancel</button>
                                    <button onClick={handleAddSubject} className="flex-1 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all neon-glow-primary">Add Subject</button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ═══ Add Mark Modal ═══ */}
                <AnimatePresence>
                    {showMarkModal && (
                        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowMarkModal(false)}>
                            <motion.div className="vision-glass-heavy rounded-3xl p-8 w-full max-w-md border border-white/10"
                                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}>
                                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                                    <span className="material-symbols-outlined text-primary">grade</span> Add Marks
                                </h2>
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Exam Name *</label>
                                        <input value={mExam} onChange={(e) => setMExam(e.target.value)} placeholder="e.g. Midterm Exam"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Max Marks</label>
                                            <input type="number" value={mMax} onChange={(e) => setMMax(Number(e.target.value))}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Scored Marks</label>
                                            <input type="number" value={mScored} onChange={(e) => setMScored(Number(e.target.value))}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Weightage %</label>
                                            <input type="number" value={mWeight} onChange={(e) => setMWeight(Number(e.target.value))} min={0} max={100}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Date</label>
                                            <input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none" />
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-3 mt-8">
                                    <button onClick={() => setShowMarkModal(false)} className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400 hover:text-white transition-all">Cancel</button>
                                    <button onClick={handleAddMark} className="flex-1 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all neon-glow-primary">Save Marks</button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MainLayout>
    );
}
