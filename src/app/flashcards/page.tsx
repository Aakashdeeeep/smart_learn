"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/auth/AuthProvider";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, deleteDoc, doc, Timestamp, writeBatch } from "firebase/firestore";
import Link from "next/link";
import { generateFlashcards } from "@/app/actions/generateFlashcards";

interface Flashcard {
    id?: string;
    question: string;
    answer: string;
    topic: string;
    difficulty: "Easy" | "Medium" | "Hard";
}

export default function Flashcards() {
    const { user } = useAuth();
    const [cards, setCards] = useState<Flashcard[]>([]);
    const [isFlipped, setIsFlipped] = useState(false);
    const [cardIndex, setCardIndex] = useState(0);
    const [showModal, setShowModal] = useState(false);
    const [showAIModal, setShowAIModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [view, setView] = useState<"study" | "manage">("study");

    // Form state
    const [formQ, setFormQ] = useState("");
    const [formA, setFormA] = useState("");
    const [formTopic, setFormTopic] = useState("");
    const [formDiff, setFormDiff] = useState<"Easy" | "Medium" | "Hard">("Medium");

    // AI Form State
    const [aiSourceText, setAiSourceText] = useState("");
    const [aiError, setAiError] = useState("");

    const cardsPath = user ? `users/${user.uid}/flashcards` : "flashcards";

    const loadCards = useCallback(async () => {
        try {
            const snap = await getDocs(collection(db, cardsPath));
            setCards(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Flashcard)));
        } catch (err) {
            console.error("Error loading flashcards:", err);
        } finally {
            setLoading(false);
        }
    }, [cardsPath]);

    useEffect(() => { loadCards(); }, [loadCards]);

    const addCard = async () => {
        if (!formQ.trim() || !formA.trim()) return;
        const newCard: Omit<Flashcard, "id"> & { createdAt: Timestamp } = {
            question: formQ, answer: formA, topic: formTopic || "General",
            difficulty: formDiff, createdAt: Timestamp.now(),
        };
        const ref = await addDoc(collection(db, cardsPath), newCard);
        setCards([...cards, { id: ref.id, ...newCard }]);
        setFormQ(""); setFormA(""); setFormTopic(""); setShowModal(false);
    };

    const handleGenerateAI = async () => {
        setAiError("");
        if (aiSourceText.trim().length < 20) {
            setAiError("Please paste a bit more text (at least 20 characters).");
            return;
        }

        setGenerating(true);
        try {
            const res = await generateFlashcards(aiSourceText);
            if (!res.success || !res.cards) {
                setAiError(res.error || "Failed to generate cards.");
                setGenerating(false);
                return;
            }

            // Batch write to Firestore
            const batch = writeBatch(db);
            const newCardsData = res.cards.map((c) => {
                const docRef = doc(collection(db, cardsPath));
                const cardData = { ...c, createdAt: Timestamp.now() };
                batch.set(docRef, cardData);
                return { id: docRef.id, ...cardData } as Flashcard;
            });

            await batch.commit();

            setCards([...cards, ...newCardsData]);
            setAiSourceText("");
            setShowAIModal(false);
        } catch (err) {
            console.error(err);
            setAiError("An unexpected error occurred.");
        } finally {
            setGenerating(false);
        }
    };

    const deleteCard = async (id: string) => {
        await deleteDoc(doc(db, cardsPath, id));
        setCards(cards.filter((c) => c.id !== id));
        if (cardIndex >= cards.length - 1) setCardIndex(Math.max(0, cards.length - 2));
    };

    const handleFlip = useCallback(() => setIsFlipped((p) => !p), []);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (showModal || showAIModal) return; // Prevent flipping while typing in modals
            if (e.code === "Space") { e.preventDefault(); handleFlip(); }
            if (e.code === "ArrowRight") { setIsFlipped(false); setCardIndex((p) => (p + 1) % Math.max(cards.length, 1)); }
            if (e.code === "ArrowLeft") { setIsFlipped(false); setCardIndex((p) => (p - 1 + cards.length) % Math.max(cards.length, 1)); }
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [handleFlip, cards.length, showModal, showAIModal]);

    const currentCard = cards.length > 0 ? cards[cardIndex % cards.length] : null;

    return (
        <div className="h-screen w-screen bg-[#030608] relative overflow-hidden flex flex-col">
            {/* Background */}
            <div className="absolute inset-0">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(13,166,242,0.08)_0%,_transparent_70%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,_rgba(168,85,247,0.06)_0%,_transparent_50%)]" />
            </div>

            {/* Particles */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(15)].map((_, i) => (
                    <div key={i} className="particle" style={{
                        width: `${Math.random() * 2 + 1}px`, height: `${Math.random() * 2 + 1}px`,
                        background: i % 2 === 0 ? 'rgba(13, 166, 242, 0.5)' : 'rgba(168, 85, 247, 0.4)',
                        left: `${Math.random() * 100}%`, bottom: '-5%',
                        animationDuration: `${Math.random() * 20 + 12}s`, animationDelay: `${Math.random() * 10}s`,
                    }} />
                ))}
            </div>

            {/* Top Bar */}
            <header className="relative z-20 flex items-center justify-between px-8 py-5 flex-wrap gap-4">
                <div className="flex items-center gap-4">
                    <Link href="/" className="vision-glass-heavy p-2.5 rounded-xl hover:bg-white/10 transition-colors">
                        <span className="material-symbols-outlined text-white">arrow_back</span>
                    </Link>
                    <div>
                        <p className="font-bold text-white text-lg">Flashcard Studio</p>
                        <p className="text-xs text-slate-500">{cards.length} cards &bull; {view === "study" ? "Study Mode" : "Manage Cards"}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 ml-auto">
                    <button onClick={() => setShowAIModal(true)}
                        className="bg-purple-500/10 border border-purple-500/30 text-purple-400 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-purple-500/20 transition-all">
                        <span className="material-symbols-outlined text-sm">auto_awesome</span> Generate with AI
                    </button>
                    <button onClick={() => setView(view === "study" ? "manage" : "study")}
                        className="vision-glass px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all flex items-center gap-2">
                        <span className="material-symbols-outlined text-sm">{view === "study" ? "settings" : "school"}</span>
                        {view === "study" ? "Manage" : "Study"}
                    </button>
                    <button onClick={() => setShowModal(true)}
                        className="bg-gradient-to-r from-primary to-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-bold neon-glow-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-sm">add</span> Add Card
                    </button>
                </div>
            </header>

            {loading ? (
                <div className="flex-1 flex items-center justify-center"><span className="material-symbols-outlined text-primary animate-spin text-4xl">sync</span></div>
            ) : cards.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center relative z-10">
                    <div>
                        <span className="material-symbols-outlined text-6xl text-slate-700 mb-4 block">style</span>
                        <h3 className="text-xl font-bold text-slate-500 mb-2">No Flashcards Yet</h3>
                        <p className="text-sm text-slate-600 mb-6">Create your first flashcard manually or generate them with AI</p>
                        <div className="flex gap-4 justify-center">
                            <button onClick={() => setShowAIModal(true)} className="bg-purple-500/10 border border-purple-500/30 text-purple-400 px-6 py-3 rounded-xl font-bold text-sm hover:bg-purple-500/20 transition-all flex items-center gap-2">
                                <span className="material-symbols-outlined">auto_awesome</span> Generate with AI
                            </button>
                            <button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-primary to-cyan-500 text-white px-6 py-3 rounded-xl font-bold text-sm neon-glow-primary">
                                Create Manual Card
                            </button>
                        </div>
                    </div>
                </div>
            ) : view === "manage" ? (
                /* ═══ Manage View ═══ */
                <div className="flex-1 overflow-y-auto px-8 pb-8 relative z-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-2">
                        {cards.map((card, idx) => (
                            <motion.div key={card.id} className="vision-glass-heavy rounded-2xl p-5 border border-white/5 relative group"
                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
                                <div className="flex items-center justify-between mb-3">
                                    <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${card.difficulty === "Easy" ? "bg-emerald-500/10 text-emerald-400" : card.difficulty === "Hard" ? "bg-red-500/10 text-red-400" : "bg-orange-500/10 text-orange-400"}`}>
                                        {card.difficulty}
                                    </span>
                                    <button onClick={() => { if (card.id) deleteCard(card.id); }}
                                        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all">
                                        <span className="material-symbols-outlined text-sm">delete</span>
                                    </button>
                                </div>
                                <p className="text-sm font-bold text-white mb-2 line-clamp-2">{card.question}</p>
                                <p className="text-xs text-slate-500 line-clamp-2">{card.answer}</p>
                                <p className="text-[9px] text-primary/50 mt-3 uppercase tracking-wider">{card.topic}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            ) : (
                /* ═══ Study View ═══ */
                <>
                    <div className="flex-1 flex items-center justify-center px-8 relative z-10">
                        <div className="perspective-1000 w-full max-w-2xl" style={{ height: '480px' }}>
                            <AnimatePresence mode="wait">
                                {currentCard && (
                                    <motion.div key={`card-${cardIndex}`}
                                        className="w-full h-full relative preserve-3d cursor-pointer"
                                        onClick={handleFlip}
                                        animate={{ rotateY: isFlipped ? 180 : 0 }}
                                        transition={{ type: "spring", stiffness: 180, damping: 22 }}>
                                        {/* Front */}
                                        <div className="absolute inset-0 backface-hidden vision-glass-heavy rounded-3xl p-10 md:p-14 flex flex-col justify-center items-center text-center gradient-border overflow-hidden">
                                            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                                            <span className={`text-[10px] font-bold uppercase tracking-widest mb-4 px-3 py-1 rounded-full ${currentCard.difficulty === "Easy" ? "bg-emerald-500/10 text-emerald-400" : currentCard.difficulty === "Hard" ? "bg-red-500/10 text-red-400" : "bg-orange-500/10 text-orange-400"}`}>
                                                {currentCard.topic} &bull; {currentCard.difficulty}
                                            </span>
                                            <span className="material-symbols-outlined text-primary mb-6 text-5xl" style={{ filter: 'drop-shadow(0 0 12px rgba(13,166,242,0.4))' }}>psychology</span>
                                            <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight">{currentCard.question}</h2>
                                            <div className="mt-10 flex items-center gap-2 text-slate-500">
                                                <span className="material-symbols-outlined text-sm animate-pulse">touch_app</span>
                                                <p className="text-xs uppercase tracking-[0.15em] font-bold">Click or Space to flip</p>
                                            </div>
                                        </div>
                                        {/* Back */}
                                        <div className="absolute inset-0 backface-hidden rotate-y-180 vision-glass-heavy rounded-3xl p-10 md:p-14 flex flex-col gradient-border overflow-hidden">
                                            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
                                            <div className="flex items-center gap-2 mb-6">
                                                <span className="material-symbols-outlined text-emerald-400 text-lg">lightbulb</span>
                                                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.15em]">Answer</span>
                                            </div>
                                            <div className="flex-1 flex items-center justify-center text-center">
                                                <p className="text-lg md:text-xl text-slate-200 leading-relaxed">{currentCard.answer}</p>
                                            </div>
                                            <div className="grid grid-cols-4 gap-3 mt-6">
                                                {[
                                                    { label: 'Again', bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20', icon: 'close' },
                                                    { label: 'Hard', bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/20', icon: 'remove' },
                                                    { label: 'Good', bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20', icon: 'check' },
                                                    { label: 'Easy', bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', icon: 'done_all' },
                                                ].map((btn) => (
                                                    <button key={btn.label}
                                                        onClick={(e) => { e.stopPropagation(); setIsFlipped(false); setCardIndex((p) => (p + 1) % cards.length); }}
                                                        className={`py-3 ${btn.bg} ${btn.text} rounded-xl font-bold text-sm hover:opacity-80 transition-all border ${btn.border} flex flex-col items-center gap-0.5`}>
                                                        <span className="material-symbols-outlined text-lg">{btn.icon}</span>
                                                        <span className="text-[9px]">{btn.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Bottom progress */}
                    <div className="relative z-20 px-8 pb-6 flex items-center gap-4">
                        <button onClick={() => { setIsFlipped(false); setCardIndex((p) => (p - 1 + cards.length) % cards.length); }}
                            className="vision-glass p-2 rounded-lg text-slate-400 hover:text-white transition-colors">
                            <span className="material-symbols-outlined">arrow_back</span>
                        </button>
                        <div className="flex-1">
                            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                                <motion.div className="h-full bg-gradient-to-r from-primary to-cyan-400 rounded-full"
                                    animate={{ width: `${((cardIndex + 1) / cards.length) * 100}%` }} transition={{ duration: 0.5 }} />
                            </div>
                            <p className="text-[10px] text-slate-600 mt-1 text-center">{cardIndex + 1} / {cards.length}</p>
                        </div>
                        <button onClick={() => { setIsFlipped(false); setCardIndex((p) => (p + 1) % cards.length); }}
                            className="vision-glass p-2 rounded-lg text-slate-400 hover:text-white transition-colors">
                            <span className="material-symbols-outlined">arrow_forward</span>
                        </button>
                    </div>
                </>
            )}

            {/* Generate AI Modal */}
            <AnimatePresence>
                {showAIModal && (
                    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !generating && setShowAIModal(false)}>
                        <motion.div className="vision-glass-heavy rounded-3xl p-8 w-full max-w-lg border border-purple-500/20"
                            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}>
                            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                                <span className="material-symbols-outlined text-purple-400">auto_awesome</span> Generate using AI
                            </h2>
                            <p className="text-xs text-slate-400 mb-5">Paste your study notes, article, or transcript below. Our AI will analyze the text and generate 5-8 high-quality flashcards instantly.</p>

                            <div className="space-y-4">
                                <div>
                                    <textarea value={aiSourceText} onChange={(e) => setAiSourceText(e.target.value)} rows={6} placeholder="Paste your study material here (at least 20 chars)..."
                                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-300 placeholder:text-slate-600 focus:border-purple-500/50 focus:outline-none resize-none" disabled={generating} />
                                </div>
                                {aiError && (
                                    <p className="text-xs text-red-400 flex items-center gap-1 bg-red-500/10 p-2 rounded-lg border border-red-500/20">
                                        <span className="material-symbols-outlined text-sm">warning</span> {aiError}
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button onClick={() => setShowAIModal(false)} disabled={generating}
                                    className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400 disabled:opacity-50">Cancel</button>
                                <button onClick={handleGenerateAI} disabled={generating || aiSourceText.length < 20}
                                    className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-indigo-500 text-white rounded-xl text-sm font-bold neon-glow-primary hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                                    {generating ? (
                                        <><span className="material-symbols-outlined animate-spin text-sm">sync</span> Generating...</>
                                    ) : (
                                        <><span className="material-symbols-outlined text-sm">bolt</span> Generate Cards</>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Add Card Modal */}
            <AnimatePresence>
                {showModal && (
                    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
                        <motion.div className="vision-glass-heavy rounded-3xl p-8 w-full max-w-md border border-white/10"
                            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}>
                            <h2 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">add_card</span> New Flashcard
                            </h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Question</label>
                                    <textarea value={formQ} onChange={(e) => setFormQ(e.target.value)} rows={3} placeholder="What do you want to remember?"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none resize-none" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Answer</label>
                                    <textarea value={formA} onChange={(e) => setFormA(e.target.value)} rows={3} placeholder="The answer..."
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none resize-none" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Topic</label>
                                        <input value={formTopic} onChange={(e) => setFormTopic(e.target.value)} placeholder="e.g. Biology"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Difficulty</label>
                                        <select value={formDiff} onChange={(e) => setFormDiff(e.target.value as "Easy" | "Medium" | "Hard")}
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary/50 focus:outline-none">
                                            <option value="Easy">Easy</option>
                                            <option value="Medium">Medium</option>
                                            <option value="Hard">Hard</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button onClick={() => setShowModal(false)} className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400">Cancel</button>
                                <button onClick={addCard} className="flex-1 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl text-sm font-bold neon-glow-primary">Add Card</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
