"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Header() {
    const { user, signOut, loading } = useAuth();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Global auth protection - redirect to login if not authenticated
    useEffect(() => {
        if (!loading && !user && mounted) {
            router.push("/login");
        }
    }, [user, loading, router, mounted]);

    const handleSignOut = async () => {
        await signOut();
        router.push("/login");
    };

    if (!mounted || loading) {
        return <header className="h-20 flex items-center justify-end px-8 sticky top-0 z-10 vision-glass border-b-0"><div className="w-32 h-8 bg-white/5 rounded-xl animate-pulse" /></header>;
    }

    if (!user) return null;

    return (
        <header className="h-20 flex items-center justify-between px-8 sticky top-0 z-10 vision-glass border-b-0">
            <div className="flex items-center gap-4 flex-1 max-w-xl">
                <div className="relative w-full">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl">search</span>
                    <input
                        className="w-full bg-white/5 border-white/10 rounded-xl py-2 pl-12 pr-4 text-sm focus:ring-primary focus:border-primary text-white placeholder-slate-500"
                        placeholder="Search concepts, notes, or decks..."
                        type="text"
                    />
                </div>
            </div>
            <div className="flex items-center gap-6">
                <button className="relative text-slate-400 hover:text-white transition-colors">
                    <span className="material-symbols-outlined">notifications</span>
                    <span className="absolute top-0 right-0 size-2 bg-red-500 rounded-full border-2 border-background-dark"></span>
                </button>
                <div className="flex items-center gap-3 pl-6 border-l border-white/10 group relative">
                    <div className="text-right">
                        <p className="text-sm font-bold text-white truncate max-w-[120px]">{user.displayName || "Student"}</p>
                        <p className="text-[10px] text-primary uppercase font-bold tracking-widest truncate max-w-[120px]">{user.email}</p>
                    </div>
                    {user.photoURL ? (
                        <Image
                            alt="User avatar"
                            width={40}
                            height={40}
                            className="size-10 rounded-full border-2 border-primary/50 object-cover cursor-pointer hover:border-primary transition-colors"
                            src={user.photoURL}
                        />
                    ) : (
                        <div className="size-10 rounded-full border-2 border-primary/50 bg-primary/20 flex items-center justify-center cursor-pointer hover:border-primary transition-colors">
                            <span className="material-symbols-outlined text-primary">person</span>
                        </div>
                    )}

                    {/* Hover Menu */}
                    <div className="absolute top-full right-0 mt-2 w-48 vision-glass-heavy border border-white/10 rounded-xl py-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all translate-y-2 group-hover:translate-y-0">
                        <button onClick={handleSignOut} className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-white/5 transition-colors flex items-center gap-2">
                            <span className="material-symbols-outlined text-lg">logout</span> Sign Out
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}
