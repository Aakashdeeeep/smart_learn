"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
    { name: "Mission Control", icon: "dashboard", href: "/", badge: null },
    { name: "Study Workspace", icon: "edit_note", href: "/workspace", badge: null },
    { name: "My Notes", icon: "note_stack", href: "/notes", badge: null },
    { name: "Diagram Canvas", icon: "draw", href: "/canvas", badge: null },
    { name: "Timetable", icon: "calendar_month", href: "/timetable", badge: null },
    { name: "Marks Tracker", icon: "monitoring", href: "/marks", badge: null },
    { name: "Knowledge Graph", icon: "hub", href: "/graph", badge: "3" },
    { name: "Flashcard Focus", icon: "style", href: "/flashcards", badge: "24" },
    { name: "Asset Library", icon: "folder_special", href: "/assets", badge: null },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-72 flex flex-col vision-glass-heavy border-r border-white/5 relative z-20 overflow-hidden">
            {/* Decorative gradient orb */}
            <div className="absolute -top-20 -left-20 w-40 h-40 bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
            <div className="absolute -bottom-20 -right-10 w-32 h-32 bg-purple-500/10 rounded-full blur-[60px] pointer-events-none" />

            {/* Logo */}
            <div className="p-8 flex items-center gap-3 relative">
                <div className="size-11 bg-gradient-to-br from-primary to-cyan-400 rounded-xl flex items-center justify-center neon-glow relative pulse-ring">
                    <span className="material-symbols-outlined text-white text-2xl">auto_stories</span>
                </div>
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-glow-white">SmartStudy</h1>
                    <p className="text-[9px] text-primary/60 font-bold uppercase tracking-[0.2em]">Vision OS</p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 space-y-1.5 relative overflow-y-auto overflow-x-hidden pb-8 custom-scrollbar">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] px-4 mb-3">Navigation</p>
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-4 px-4 py-3 rounded-xl cursor-pointer transition-all duration-300 relative group ${isActive
                                    ? "bg-primary/10 text-white"
                                    : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
                                }`}
                        >
                            {/* Active indicator bar */}
                            {isActive && (
                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-8 bg-gradient-to-b from-primary to-cyan-400 rounded-r-full neon-glow" />
                            )}

                            <span className={`material-symbols-outlined transition-all duration-300 ${isActive ? "text-primary" : "group-hover:text-primary/60"
                                }`}>
                                {item.icon}
                            </span>
                            <span className="font-medium flex-1 truncate">{item.name}</span>

                            {/* Badge */}
                            {item.badge && (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive
                                        ? "bg-primary/20 text-primary border border-primary/30"
                                        : "bg-white/5 text-slate-500"
                                    }`}>
                                    {item.badge}
                                </span>
                            )}
                        </Link>
                    );
                })}

                {/* Separator */}
                <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] px-4 mb-3">Quick Actions</p>

                <button className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-all w-full group">
                    <span className="material-symbols-outlined text-emerald-500/60 group-hover:text-emerald-400 transition-colors">add_circle</span>
                    <span className="font-medium truncate">New Study Session</span>
                </button>
                <button className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-all w-full group">
                    <span className="material-symbols-outlined text-purple-500/60 group-hover:text-purple-400 transition-colors">upload_file</span>
                    <span className="font-medium truncate">Import Notes</span>
                </button>
            </nav>

            {/* Bottom Pro Card */}
            <div className="p-5 relative shrink-0">
                <div className="vision-glass-bright rounded-2xl p-5 gradient-border overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-primary/20 rounded-full blur-[30px]" />
                    <div className="flex items-center gap-3 mb-3 relative z-10">
                        <div className="size-8 bg-gradient-to-br from-primary to-purple-500 rounded-lg flex items-center justify-center">
                            <span className="material-symbols-outlined text-white text-sm">diamond</span>
                        </div>
                        <div>
                            <span className="text-xs font-bold text-white">Pro Active</span>
                            <p className="text-[9px] text-primary/60">All features unlocked</p>
                        </div>
                    </div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden relative z-10">
                        <div className="bg-gradient-to-r from-primary to-cyan-400 h-full w-4/5 rounded-full neon-glow"></div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2 relative z-10">8,420 / 10,000 XP to next level</p>
                </div>
            </div>
        </aside>
    );
}
