"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function LoginPage() {
    const { signIn, signUp, signInWithGoogle } = useAuth();
    const router = useRouter();
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            if (isSignUp) {
                await signUp(email, password);
            } else {
                await signIn(email, password);
            }
            router.push("/");
        } catch (err: unknown) {
            const firebaseErr = err as { code?: string };
            if (firebaseErr.code === "auth/user-not-found") setError("No account found with this email.");
            else if (firebaseErr.code === "auth/wrong-password") setError("Incorrect password.");
            else if (firebaseErr.code === "auth/email-already-in-use") setError("Email already in use.");
            else if (firebaseErr.code === "auth/weak-password") setError("Password must be at least 6 characters.");
            else setError("Authentication failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogle = async () => {
        setError("");
        try {
            await signInWithGoogle();
            router.push("/");
        } catch {
            setError("Google sign-in failed.");
        }
    };

    return (
        <div className="min-h-screen bg-[#030608] flex items-center justify-center relative overflow-hidden px-4">
            {/* Background effects */}
            <div className="absolute inset-0">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(13,166,242,0.08)_0%,_transparent_70%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,_rgba(168,85,247,0.06)_0%,_transparent_50%)]" />
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-purple-500/5 rounded-full blur-[100px]" />
            </div>

            {/* Floating particles */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(12)].map((_, i) => (
                    <div key={i} className="particle" style={{
                        width: `${Math.random() * 2 + 1}px`, height: `${Math.random() * 2 + 1}px`,
                        background: i % 2 === 0 ? 'rgba(13, 166, 242, 0.5)' : 'rgba(168, 85, 247, 0.4)',
                        left: `${Math.random() * 100}%`, bottom: '-5%',
                        animationDuration: `${Math.random() * 20 + 12}s`, animationDelay: `${Math.random() * 10}s`,
                    }} />
                ))}
            </div>

            <motion.div
                className="w-full max-w-md relative z-10"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            >
                {/* Logo */}
                <div className="text-center mb-10">
                    <div className="size-16 bg-gradient-to-br from-primary to-cyan-400 rounded-2xl flex items-center justify-center neon-glow mx-auto mb-4 pulse-ring">
                        <span className="material-symbols-outlined text-white text-3xl">auto_stories</span>
                    </div>
                    <h1 className="text-3xl font-bold text-glow-white">SmartStudy</h1>
                    <p className="text-sm text-slate-500 mt-1">Your AI-powered study companion</p>
                </div>

                {/* Card */}
                <div className="vision-glass-heavy rounded-3xl p-8 border border-white/10">
                    <h2 className="text-xl font-bold text-white mb-1">{isSignUp ? "Create Account" : "Welcome Back"}</h2>
                    <p className="text-sm text-slate-500 mb-6">{isSignUp ? "Start your learning journey" : "Sign in to continue studying"}</p>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold px-4 py-3 rounded-xl mb-5 flex items-center gap-2">
                            <span className="material-symbols-outlined text-sm">error</span> {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Email</label>
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                                placeholder="you@university.edu"
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none transition-colors" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Password</label>
                            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                                placeholder="••••••••" minLength={6}
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none transition-colors" />
                        </div>

                        <button type="submit" disabled={loading}
                            className="w-full py-3.5 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all neon-glow-primary disabled:opacity-50 flex items-center justify-center gap-2">
                            {loading ? (
                                <span className="material-symbols-outlined animate-spin text-lg">sync</span>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined text-lg">{isSignUp ? "person_add" : "login"}</span>
                                    {isSignUp ? "Create Account" : "Sign In"}
                                </>
                            )}
                        </button>
                    </form>

                    <div className="flex items-center gap-4 my-6">
                        <div className="flex-1 h-px bg-white/10" />
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">or</span>
                        <div className="flex-1 h-px bg-white/10" />
                    </div>

                    <button onClick={handleGoogle}
                        className="w-full py-3 vision-glass rounded-xl text-sm font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center gap-3 border border-white/10">
                        <svg className="size-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                        Continue with Google
                    </button>

                    <p className="text-center text-sm text-slate-500 mt-6">
                        {isSignUp ? "Already have an account?" : "Don\u0027t have an account?"}{" "}
                        <button onClick={() => { setIsSignUp(!isSignUp); setError(""); }} className="text-primary font-bold hover:underline">
                            {isSignUp ? "Sign In" : "Sign Up"}
                        </button>
                    </p>
                </div>
            </motion.div>
        </div>
    );
}
