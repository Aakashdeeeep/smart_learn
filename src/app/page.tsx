"use client";

import MainLayout from "@/components/layout/MainLayout";
import { motion, Variants } from "framer-motion";
import { useState, useEffect, useRef, useCallback } from "react";
import { getSubjects, getMarks, getTimetable, calculateGPA } from "@/lib/store";
import Link from "next/link";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: "easeOut" as const },
  }),
};

export default function Dashboard() {
  // ═══ Pomodoro Timer (real logic) ═══
  const [timerMode, setTimerMode] = useState<"focus" | "break">("focus");
  const [timerSeconds, setTimerSeconds] = useState(25 * 60); // 25 min default
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessions] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // ═══ Dynamic stats from Firestore ═══
  const [subjectCount, setSubjectCount] = useState(0);
  const [markCount, setMarkCount] = useState(0);
  const [classCount, setClassCount] = useState(0);
  const [overallGPA, setOverallGPA] = useState(0);
  const [statsLoading, setStatsLoading] = useState(true);

  // ═══ Streak (persisted in localStorage) ═══
  const [streak, setStreak] = useState(0);
  const [todayXP, setTodayXP] = useState(0);

  // Load streak from localStorage
  useEffect(() => {
    const savedStreak = localStorage.getItem("smartstudy_streak");
    const savedXP = localStorage.getItem("smartstudy_xp_today");
    const lastDate = localStorage.getItem("smartstudy_last_date");
    const today = new Date().toDateString();

    if (lastDate === today) {
      setStreak(savedStreak ? parseInt(savedStreak) : 0);
      setTodayXP(savedXP ? parseInt(savedXP) : 0);
    } else if (lastDate === new Date(Date.now() - 86400000).toDateString()) {
      // Yesterday was active — continue streak
      const s = savedStreak ? parseInt(savedStreak) : 0;
      setStreak(s);
      setTodayXP(0);
    } else {
      // Streak broken
      setStreak(0);
      setTodayXP(0);
    }
  }, []);

  // Load Firestore stats
  useEffect(() => {
    async function load() {
      try {
        const [subjects, marks, timetable] = await Promise.all([
          getSubjects(), getMarks(), getTimetable(),
        ]);
        setSubjectCount(subjects.length);
        setMarkCount(marks.length);
        setClassCount(timetable.length);
        const { overallGPA: gpa } = calculateGPA(marks, subjects);
        setOverallGPA(gpa);
      } catch (err) {
        console.error("Error loading stats:", err);
      } finally {
        setStatsLoading(false);
      }
    }
    load();
  }, []);

  // ═══ Timer Logic ═══
  const startTimer = useCallback(() => {
    setIsRunning(true);
  }, []);

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
  }, []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setTimerSeconds(timerMode === "focus" ? 25 * 60 : 5 * 60);
  }, [timerMode]);

  const switchMode = useCallback(() => {
    const newMode = timerMode === "focus" ? "break" : "focus";
    setTimerMode(newMode);
    setIsRunning(false);
    setTimerSeconds(newMode === "focus" ? 25 * 60 : 5 * 60);
  }, [timerMode]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            // Timer complete!
            setIsRunning(false);
            if (timerMode === "focus") {
              setSessions((s) => s + 1);
              // Award XP
              const newXP = todayXP + 50;
              setTodayXP(newXP);
              localStorage.setItem("smartstudy_xp_today", String(newXP));
              // Update streak
              const newStreak = streak + 1;
              setStreak(newStreak);
              localStorage.setItem("smartstudy_streak", String(newStreak));
              localStorage.setItem("smartstudy_last_date", new Date().toDateString());
            }
            // Auto-switch mode
            const nextMode = timerMode === "focus" ? "break" : "focus";
            setTimerMode(nextMode);
            return nextMode === "focus" ? 25 * 60 : 5 * 60;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timerMode, todayXP, streak]);

  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;
  const totalForMode = timerMode === "focus" ? 25 * 60 : 5 * 60;
  const progress = ((totalForMode - timerSeconds) / totalForMode) * 578; // circumference
  const progressPct = ((totalForMode - timerSeconds) / totalForMode) * 100;

  return (
    <MainLayout>
      <div className="p-8">
        {/* Welcome Banner */}
        <motion.div
          className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <p className="text-primary text-xs font-bold uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
              <span className={`inline-block size-1.5 rounded-full ${isRunning ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} style={isRunning ? { boxShadow: '0 0 6px #10b981' } : {}} />
              {isRunning ? "Focus Session Active" : "Ready to Study"}
            </p>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-2 text-glow-white">
              Mission <span className="bg-gradient-to-r from-primary via-cyan-400 to-primary bg-clip-text text-transparent">Control</span>
            </h2>
            <p className="text-slate-400">
              {statsLoading ? "Loading your data..." : (
                <>
                  {subjectCount} subjects tracked &bull; GPA <span className="text-primary font-bold text-glow">{overallGPA.toFixed(1)}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="vision-glass px-4 py-2.5 rounded-xl flex items-center gap-2 hover-glow cursor-pointer group">
              <span className="material-symbols-outlined text-amber-400 text-lg group-hover:animate-bounce">bolt</span>
              <div>
                <span className="text-sm font-bold tracking-wide text-white">{streak}</span>
                <span className="text-[10px] text-slate-400 ml-1 uppercase">Day Streak</span>
              </div>
            </div>
            <div className="vision-glass px-4 py-2.5 rounded-xl flex items-center gap-2 hover-glow cursor-pointer group">
              <span className="material-symbols-outlined text-orange-400 text-lg group-hover:animate-pulse">local_fire_department</span>
              <div>
                <span className="text-sm font-bold tracking-wide text-white">{todayXP}</span>
                <span className="text-[10px] text-slate-400 ml-1 uppercase">XP Today</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start">

          {/* ═══ Column 1 ═══ */}
          <div className="space-y-6">
            {/* Focus Timer — FUNCTIONAL */}
            <motion.div
              className="vision-glass rounded-3xl p-6 relative overflow-hidden hover-glow group"
              custom={0} initial="hidden" animate="visible" variants={fadeUp}
            >
              <div className={`absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r ${timerMode === "focus" ? "from-primary via-purple-500 to-pink-500" : "from-emerald-500 via-teal-400 to-cyan-400"} opacity-80`} />
              {isRunning && <div className="absolute top-0 left-0 h-[2px] bg-gradient-to-r from-primary to-cyan-400" style={{ width: `${progressPct}%`, transition: 'width 1s linear' }} />}

              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">timer</span>
                  {timerMode === "focus" ? "Deep Work" : "Break Time"}
                </h3>
                <button onClick={switchMode} className="text-[10px] font-bold text-primary/40 tracking-[0.15em] uppercase bg-primary/5 px-2 py-1 rounded-lg hover:bg-primary/10 transition-colors cursor-pointer">
                  {timerMode === "focus" ? "Pomodoro" : "Break"}
                </button>
              </div>

              <div className="flex flex-col items-center py-2">
                <div className="relative size-52 flex items-center justify-center">
                  <div className={`absolute inset-0 rounded-full blur-[30px] ${timerMode === "focus" ? "bg-primary/5" : "bg-emerald-500/5"}`} />
                  <svg className="size-full transform -rotate-90 relative z-10">
                    <circle className="text-white/[0.03]" cx="104" cy="104" fill="transparent" r="92" stroke="currentColor" strokeWidth="6" />
                    <circle
                      className={timerMode === "focus" ? "text-primary" : "text-emerald-400"}
                      cx="104" cy="104" fill="transparent" r="92"
                      stroke="currentColor" strokeWidth="6"
                      strokeDasharray="578" strokeDashoffset={578 - progress}
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 8px ${timerMode === "focus" ? "rgba(13, 166, 242, 0.6)" : "rgba(16, 185, 129, 0.6)"})`, transition: 'stroke-dashoffset 1s linear' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                    <span className="text-5xl font-bold tracking-tighter text-white tabular-nums">
                      {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                    </span>
                    <span className="text-[9px] text-primary/50 font-bold uppercase tracking-[0.2em] mt-1">
                      {isRunning ? "Running" : "Paused"} &bull; Session {sessionsCompleted + 1}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3 mt-6 w-full">
                  <button
                    onClick={isRunning ? pauseTimer : startTimer}
                    className={`flex-1 py-3.5 bg-gradient-to-r ${timerMode === "focus" ? "from-primary to-cyan-500 neon-glow-primary" : "from-emerald-500 to-teal-400"} text-white rounded-2xl font-bold text-sm hover:opacity-90 transition-all flex items-center justify-center gap-2`}
                  >
                    <span className="material-symbols-outlined text-lg">{isRunning ? "pause" : "play_arrow"}</span>
                    {isRunning ? "Pause" : "Start"}
                  </button>
                  <button onClick={resetTimer} className="size-[52px] flex items-center justify-center vision-glass rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                    <span className="material-symbols-outlined">restart_alt</span>
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Live Stats from Firestore */}
            <motion.div className="grid grid-cols-2 gap-4" custom={1} initial="hidden" animate="visible" variants={fadeUp}>
              <div className="vision-glass p-5 rounded-2xl hover-lift cursor-pointer relative overflow-hidden">
                <div className="absolute top-0 right-0 w-12 h-12 bg-primary/10 rounded-full blur-[20px]" />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.15em]">Subjects</span>
                <p className="text-3xl font-bold mt-1 text-white tabular-nums">{statsLoading ? "—" : subjectCount}</p>
                <Link href="/marks" className="text-[10px] text-primary mt-2 flex items-center gap-1 font-bold hover:underline">
                  <span className="material-symbols-outlined text-[12px]">arrow_forward</span> View All
                </Link>
              </div>
              <div className="vision-glass p-5 rounded-2xl hover-lift cursor-pointer relative overflow-hidden">
                <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500/10 rounded-full blur-[20px]" />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.15em]">Classes</span>
                <p className="text-3xl font-bold mt-1 text-white tabular-nums">{statsLoading ? "—" : classCount}</p>
                <Link href="/timetable" className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1 font-bold hover:underline">
                  <span className="material-symbols-outlined text-[12px]">arrow_forward</span> Schedule
                </Link>
              </div>
            </motion.div>

            {/* Sessions Today */}
            <motion.div className="vision-glass rounded-3xl p-6 hover-glow" custom={2} initial="hidden" animate="visible" variants={fadeUp}>
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-[0.15em] mb-4">Today&apos;s Progress</h3>
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-white tabular-nums">{sessionsCompleted}</p>
                  <p className="text-[9px] text-slate-500 uppercase tracking-wider">Sessions</p>
                </div>
                <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-primary to-cyan-400 rounded-full neon-glow-primary transition-all duration-500" style={{ width: `${Math.min((sessionsCompleted / 8) * 100, 100)}%` }} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-400">8</p>
                  <p className="text-[9px] text-slate-500 uppercase tracking-wider">Goal</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 mt-3">{sessionsCompleted >= 8 ? "🎉 Daily goal reached!" : `${8 - sessionsCompleted} more sessions to hit your goal`}</p>
            </motion.div>
          </div>

          {/* ═══ Column 2 ═══ */}
          <div className="space-y-6">
            {/* GPA Card */}
            <motion.div className="vision-glass rounded-3xl p-6 hover-glow relative overflow-hidden" custom={1} initial="hidden" animate="visible" variants={fadeUp}>
              <div className="absolute top-4 right-4 w-24 h-24 bg-primary/5 rounded-full blur-[30px]" />
              <div className="flex justify-between items-center mb-6 relative z-10">
                <div>
                  <h3 className="text-lg font-bold text-white">Academic Overview</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-[0.15em] mt-0.5">Current Performance</p>
                </div>
                <Link href="/marks" className="text-[10px] font-bold bg-primary/10 text-primary px-3 py-1 rounded-lg border border-primary/20 hover:bg-primary/20 transition-colors">
                  Details →
                </Link>
              </div>

              <div className="flex items-center gap-8 relative z-10">
                <div className="relative size-32 flex items-center justify-center">
                  <svg className="size-full transform -rotate-90">
                    <circle className="text-white/[0.03]" cx="64" cy="64" fill="transparent" r="56" stroke="currentColor" strokeWidth="8" />
                    <circle
                      className="text-primary"
                      cx="64" cy="64" fill="transparent" r="56"
                      stroke="currentColor" strokeWidth="8"
                      strokeDasharray="352" strokeDashoffset={352 - (overallGPA / 10) * 352}
                      strokeLinecap="round"
                      style={{ filter: 'drop-shadow(0 0 6px rgba(13, 166, 242, 0.5))', transition: 'stroke-dashoffset 1s ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-white tabular-nums">{statsLoading ? "—" : overallGPA.toFixed(1)}</span>
                    <span className="text-[8px] text-primary/50 font-bold uppercase tracking-wider">GPA</span>
                  </div>
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate-400">Subjects</span><span className="font-bold text-white">{subjectCount}</span></div>
                    <div className="w-full h-1 bg-white/5 rounded-full"><div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(subjectCount * 15, 100)}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate-400">Exams Tracked</span><span className="font-bold text-white">{markCount}</span></div>
                    <div className="w-full h-1 bg-white/5 rounded-full"><div className="h-full bg-purple-500 rounded-full" style={{ width: `${Math.min(markCount * 10, 100)}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate-400">XP Earned</span><span className="font-bold text-white">{todayXP}</span></div>
                    <div className="w-full h-1 bg-white/5 rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(todayXP / 5, 100)}%` }} /></div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Navigation */}
            <motion.div className="vision-glass rounded-3xl p-6 hover-glow" custom={2} initial="hidden" animate="visible" variants={fadeUp}>
              <h3 className="text-lg font-bold mb-5">Quick Access</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { name: "Timetable", icon: "calendar_month", href: "/timetable", color: "primary", desc: `${classCount} classes` },
                  { name: "Marks", icon: "monitoring", href: "/marks", color: "purple-400", desc: `${markCount} entries` },
                  { name: "Flashcards", icon: "style", href: "/flashcards", color: "cyan-400", desc: "Active Recall" },
                  { name: "Graph", icon: "hub", href: "/graph", color: "emerald-400", desc: "Concept Map" },
                ].map((item) => (
                  <Link key={item.href} href={item.href} className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] hover:border-primary/20 transition-all cursor-pointer group text-center">
                    <span className={`material-symbols-outlined text-${item.color} text-2xl mb-2 block group-hover:scale-110 transition-transform`}>{item.icon}</span>
                    <p className="text-xs font-bold text-white">{item.name}</p>
                    <p className="text-[9px] text-slate-500">{item.desc}</p>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>

          {/* ═══ Column 3 ═══ */}
          <div className="space-y-6">
            {/* Active Timer Summary */}
            <motion.div className="vision-glass rounded-3xl p-6 hover-glow" custom={1} initial="hidden" animate="visible" variants={fadeUp}>
              <h3 className="text-lg font-bold mb-5">Study Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03]">
                  <div className="flex items-center gap-3">
                    <div className="size-10 bg-amber-500/20 rounded-xl flex items-center justify-center"><span className="material-symbols-outlined text-amber-400">bolt</span></div>
                    <div><p className="text-sm font-bold text-white">Current Streak</p><p className="text-[10px] text-slate-500">Consecutive days</p></div>
                  </div>
                  <span className="text-2xl font-bold text-amber-400 tabular-nums">{streak}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03]">
                  <div className="flex items-center gap-3">
                    <div className="size-10 bg-primary/20 rounded-xl flex items-center justify-center"><span className="material-symbols-outlined text-primary">schedule</span></div>
                    <div><p className="text-sm font-bold text-white">Focus Time</p><p className="text-[10px] text-slate-500">Today</p></div>
                  </div>
                  <span className="text-2xl font-bold text-primary tabular-nums">{sessionsCompleted * 25}m</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03]">
                  <div className="flex items-center gap-3">
                    <div className="size-10 bg-emerald-500/20 rounded-xl flex items-center justify-center"><span className="material-symbols-outlined text-emerald-400">emoji_events</span></div>
                    <div><p className="text-sm font-bold text-white">XP Earned</p><p className="text-[10px] text-slate-500">50 XP per session</p></div>
                  </div>
                  <span className="text-2xl font-bold text-emerald-400 tabular-nums">{todayXP}</span>
                </div>
              </div>
            </motion.div>

            {/* Knowledge Map Preview */}
            <motion.div className="vision-glass rounded-3xl p-6 overflow-hidden relative group hover-glow cursor-pointer" custom={2} initial="hidden" animate="visible" variants={fadeUp}>
              <Link href="/graph" className="block">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold">Knowledge Map</h3>
                  <span className="material-symbols-outlined text-slate-500 group-hover:rotate-45 group-hover:text-primary transition-all">open_in_full</span>
                </div>
                <div className="h-44 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/15 via-transparent to-transparent rounded-2xl border border-white/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0">
                    <svg className="w-full h-full">
                      <line stroke="rgba(13, 166, 242, 0.3)" strokeWidth="1" x1="20%" x2="50%" y1="30%" y2="50%" />
                      <line stroke="rgba(168, 85, 247, 0.3)" strokeWidth="1" x1="80%" x2="50%" y1="20%" y2="50%" />
                      <line stroke="rgba(13, 166, 242, 0.2)" strokeWidth="1" x1="30%" x2="50%" y1="80%" y2="50%" />
                      <line stroke="rgba(16, 185, 129, 0.3)" strokeWidth="1" x1="70%" x2="50%" y1="70%" y2="50%" />
                      <circle cx="20%" cy="30%" fill="#0da6f2" r="3" style={{ filter: 'drop-shadow(0 0 3px #0da6f2)' }} />
                      <circle cx="80%" cy="20%" fill="#a855f7" r="2.5" style={{ filter: 'drop-shadow(0 0 3px #a855f7)' }} />
                      <circle cx="30%" cy="80%" fill="#10b981" r="3.5" style={{ filter: 'drop-shadow(0 0 3px #10b981)' }} />
                      <circle cx="50%" cy="50%" fill="#0da6f2" r="5" style={{ filter: 'drop-shadow(0 0 6px #0da6f2)' }} className="animate-pulse" />
                    </svg>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 bg-[#050a0e]/80 px-3 py-1.5 rounded-full backdrop-blur-sm z-10 border border-white/10">
                    Explore →
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>

        </div>
      </div>
    </MainLayout>
  );
}
