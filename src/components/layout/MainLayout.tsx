"use client";

import { ReactNode } from "react";
import Sidebar from "./Sidebar";

export default function MainLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex h-screen overflow-hidden bg-[#050a0e] relative">
            {/* Aurora animated background */}
            <div className="aurora-bg" />

            {/* Floating particles */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                {[...Array(12)].map((_, i) => (
                    <div
                        key={i}
                        className="particle"
                        style={{
                            width: `${Math.random() * 3 + 1}px`,
                            height: `${Math.random() * 3 + 1}px`,
                            background: i % 3 === 0 ? 'rgba(13, 166, 242, 0.4)' : i % 3 === 1 ? 'rgba(168, 85, 247, 0.3)' : 'rgba(16, 185, 129, 0.3)',
                            left: `${Math.random() * 100}%`,
                            bottom: '-5%',
                            animationDuration: `${Math.random() * 15 + 10}s`,
                            animationDelay: `${Math.random() * 8}s`,
                            boxShadow: `0 0 ${Math.random() * 6 + 2}px currentColor`,
                        }}
                    />
                ))}
            </div>

            <Sidebar />

            <div className="flex-1 flex flex-col min-w-0 relative z-10">
                {/* Top Header Bar */}
                <header className="h-16 flex items-center justify-between px-8 vision-glass-heavy border-b border-white/5 relative z-20 shrink-0">
                    {/* Search */}
                    <div className="flex items-center gap-4 flex-1 max-w-xl">
                        <div className="relative w-full group">
                            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-lg group-focus-within:text-primary transition-colors">search</span>
                            <input
                                className="w-full bg-white/[0.03] border border-white/[0.06] rounded-xl py-2.5 pl-11 pr-4 text-sm focus:ring-1 focus:ring-primary/50 focus:border-primary/30 text-white placeholder-slate-500 transition-all focus:bg-white/[0.05]"
                                placeholder="Search concepts, notes, or decks..."
                                type="text"
                            />
                            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-600 bg-white/5 px-1.5 py-0.5 rounded border border-white/10 font-mono hidden md:block">⌘K</kbd>
                        </div>
                    </div>

                    {/* Right Actions */}
                    <div className="flex items-center gap-4 ml-6">
                        <button className="relative text-slate-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/5">
                            <span className="material-symbols-outlined text-xl">notifications</span>
                            <span className="absolute top-1.5 right-1.5 size-2 bg-red-500 rounded-full border-2 border-[#050a0e] animate-pulse"></span>
                        </button>
                        <button className="text-slate-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/5">
                            <span className="material-symbols-outlined text-xl">tune</span>
                        </button>

                        <div className="h-8 w-px bg-white/10 mx-1" />

                        <div className="flex items-center gap-3 group cursor-pointer">
                            <div className="text-right hidden md:block">
                                <p className="text-sm font-bold text-white group-hover:text-primary transition-colors">Alex Chen</p>
                                <p className="text-[9px] text-primary/60 uppercase font-bold tracking-[0.15em]">Medical Scholar</p>
                            </div>
                            <div className="size-9 rounded-full bg-gradient-to-br from-primary to-purple-500 p-[2px] neon-glow-primary">
                                <div className="w-full h-full rounded-full bg-[#0a1216] flex items-center justify-center text-sm font-bold text-primary">
                                    AC
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 overflow-y-auto relative z-10">
                    {children}
                </main>
            </div>
        </div>
    );
}
