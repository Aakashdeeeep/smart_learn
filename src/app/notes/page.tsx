"use client";

import MainLayout from "@/components/layout/MainLayout";
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/auth/AuthProvider";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from "firebase/firestore";
import { summarizeNote, explainText, extractTextFromImage } from "@/app/actions/ai";

interface Note {
    id?: string;
    title: string;
    content: string;
    updatedAt?: Timestamp;
}

export default function NotesEditor() {
    const { user } = useAuth();
    const [notes, setNotes] = useState<Note[]>([]);
    const [activeNote, setActiveNote] = useState<Note | null>(null);
    const [showNewModal, setShowNewModal] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [loading, setLoading] = useState(true);
    const editorRef = useRef<HTMLDivElement>(null);

    // AI States
    const [aiLoading, setAiLoading] = useState(false);
    const [aiPanel, setAiPanel] = useState<{ type: "summary" | "explain" | "ocr"; content: string } | null>(null);
    const [ocrProcessing, setOcrProcessing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const notesPath = user ? `users/${user.uid}/notes` : "notes";

    const loadNotes = useCallback(async () => {
        try {
            const snap = await getDocs(query(collection(db, notesPath), orderBy("updatedAt", "desc")));
            const loaded = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Note));
            setNotes(loaded);
            if (!activeNote && loaded.length > 0) {
                setActiveNote(loaded[0]);
            }
        } catch (err) {
            console.error("Error loading notes:", err);
        } finally {
            setLoading(false);
        }
    }, [notesPath, activeNote]);

    useEffect(() => { loadNotes(); }, [loadNotes]);

    useEffect(() => {
        if (activeNote && editorRef.current) {
            editorRef.current.innerHTML = activeNote.content || "";
        }
    }, [activeNote?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const createNote = async () => {
        if (!newTitle.trim()) return;
        const docRef = await addDoc(collection(db, notesPath), {
            title: newTitle, content: "", updatedAt: Timestamp.now(),
        });
        const note: Note = { id: docRef.id, title: newTitle, content: "" };
        setNotes([note, ...notes]);
        setActiveNote(note);
        setShowNewModal(false);
        setNewTitle("");
    };

    const saveNote = async () => {
        if (!activeNote?.id || !editorRef.current) return;
        const content = editorRef.current.innerHTML;
        await updateDoc(doc(db, notesPath, activeNote.id), { content, updatedAt: Timestamp.now() });
        setNotes(notes.map((n) => n.id === activeNote.id ? { ...n, content } : n));
    };

    const deleteNote = async (id: string) => {
        await deleteDoc(doc(db, notesPath, id));
        setNotes(notes.filter((n) => n.id !== id));
        if (activeNote?.id === id) setActiveNote(notes.find((n) => n.id !== id) || null);
    };

    const execCmd = (cmd: string, value?: string) => {
        document.execCommand(cmd, false, value);
        editorRef.current?.focus();
    };

    const highlight = (color: string) => {
        document.execCommand("hiliteColor", false, color);
        editorRef.current?.focus();
    };

    // ═══ AI: Summarize ═══
    const handleSummarize = async () => {
        if (!editorRef.current) return;
        const text = editorRef.current.innerText;
        setAiLoading(true);
        setAiPanel({ type: "summary", content: "Generating summary..." });
        const res = await summarizeNote(text);
        setAiPanel({ type: "summary", content: res.success ? (res.summary || "") : (res.error || "Error") });
        setAiLoading(false);
    };

    // ═══ AI: Explain ═══
    const handleExplain = async () => {
        const selection = window.getSelection()?.toString();
        if (!selection || selection.length < 3) {
            setAiPanel({ type: "explain", content: "⚠️ Select some text first, then click Explain." });
            return;
        }
        setAiLoading(true);
        setAiPanel({ type: "explain", content: "Explaining..." });
        const res = await explainText(selection);
        setAiPanel({ type: "explain", content: res.success ? (res.explanation || "") : (res.error || "Error") });
        setAiLoading(false);
    };

    // ═══ OCR: Image Upload ═══
    const handleOCR = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setOcrProcessing(true);
        setAiPanel({ type: "ocr", content: "Scanning image..." });

        const reader = new FileReader();
        reader.onload = async () => {
            const dataUrl = reader.result as string;
            const base64 = dataUrl.split(",")[1];
            const mimeType = file.type || "image/png";
            const res = await extractTextFromImage(base64, mimeType);
            if (res.success && res.text && editorRef.current) {
                // Append extracted text to the editor
                editorRef.current.innerHTML += `<br><hr><p style="color:#a855f7;font-size:11px;margin-bottom:4px;">📸 OCR Extracted Text:</p><p>${res.text.replace(/\n/g, "<br>")}</p>`;
                saveNote();
                setAiPanel({ type: "ocr", content: "✅ Text extracted and added to your note!" });
            } else {
                setAiPanel({ type: "ocr", content: res.error || "Failed to extract text." });
            }
            setOcrProcessing(false);
        };
        reader.readAsDataURL(file);
        // Reset input
        e.target.value = "";
    };

    const highlightColors = [
        { name: "Yellow", color: "#fef08a" },
        { name: "Green", color: "#86efac" },
        { name: "Blue", color: "#93c5fd" },
        { name: "Pink", color: "#f9a8d4" },
        { name: "Orange", color: "#fdba74" },
    ];

    return (
        <MainLayout>
            <div className="flex h-full absolute inset-0 z-10">
                {/* Note List Sidebar */}
                <aside className="w-72 vision-glass-heavy border-r border-white/5 flex flex-col shrink-0">
                    <div className="p-4 border-b border-white/5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary text-lg">note_stack</span>
                                My Notes
                            </h3>
                            <button onClick={() => setShowNewModal(true)} className="size-8 bg-primary/10 rounded-lg flex items-center justify-center hover:bg-primary/20 transition-colors">
                                <span className="material-symbols-outlined text-primary text-lg">add</span>
                            </button>
                        </div>
                        <p className="text-[10px] text-slate-500">{notes.length} notes</p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {loading ? (
                            <div className="flex items-center justify-center py-8">
                                <span className="material-symbols-outlined text-primary animate-spin">sync</span>
                            </div>
                        ) : notes.length === 0 ? (
                            <div className="text-center py-8 text-slate-600 text-xs">No notes yet. Create one!</div>
                        ) : (
                            notes.map((note) => (
                                <div key={note.id}
                                    onClick={() => setActiveNote(note)}
                                    className={`p-3 rounded-xl cursor-pointer transition-all group flex justify-between items-start ${activeNote?.id === note.id ? "bg-primary/10 border border-primary/20" : "hover:bg-white/[0.03]"}`}
                                >
                                    <div className="min-w-0">
                                        <p className={`text-sm font-medium truncate ${activeNote?.id === note.id ? "text-white" : "text-slate-400"}`}>{note.title}</p>
                                        <p className="text-[10px] text-slate-600 mt-0.5 truncate">{note.content ? note.content.replace(/<[^>]*>/g, "").slice(0, 50) : "Empty note"}</p>
                                    </div>
                                    <button onClick={(e) => { e.stopPropagation(); if (note.id) deleteNote(note.id); }}
                                        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all p-1 shrink-0">
                                        <span className="material-symbols-outlined text-sm">delete</span>
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </aside>

                {/* Editor Area */}
                <section className="flex-1 flex flex-col min-w-0">
                    {activeNote ? (
                        <>
                            {/* Toolbar */}
                            <div className="flex items-center gap-1 px-5 py-3 border-b border-white/5 flex-wrap">
                                <div className="flex items-center gap-0.5 mr-3">
                                    {[
                                        { icon: "format_bold", cmd: "bold" },
                                        { icon: "format_italic", cmd: "italic" },
                                        { icon: "format_underlined", cmd: "underline" },
                                        { icon: "strikethrough_s", cmd: "strikeThrough" },
                                    ].map((btn) => (
                                        <button key={btn.cmd} onClick={() => execCmd(btn.cmd)}
                                            className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all" title={btn.cmd}>
                                            <span className="material-symbols-outlined text-lg">{btn.icon}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className="w-px h-6 bg-white/10 mr-3" />

                                <div className="flex items-center gap-0.5 mr-3">
                                    {["H1", "H2", "H3"].map((h, i) => (
                                        <button key={h} onClick={() => execCmd("formatBlock", `h${i + 1}`)}
                                            className="px-2 py-1 hover:bg-white/10 rounded-lg text-[10px] font-bold text-slate-400 hover:text-white transition-all">{h}</button>
                                    ))}
                                    <button onClick={() => execCmd("insertUnorderedList")}
                                        className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all">
                                        <span className="material-symbols-outlined text-lg">format_list_bulleted</span>
                                    </button>
                                </div>

                                <div className="w-px h-6 bg-white/10 mr-3" />

                                {/* Highlighter */}
                                <div className="flex items-center gap-1 mr-3">
                                    <span className="material-symbols-outlined text-sm text-slate-600 mr-1">brush</span>
                                    {highlightColors.map((c) => (
                                        <button key={c.name} onClick={() => highlight(c.color)} title={`Highlight ${c.name}`}
                                            className="size-5 rounded-full border-2 border-transparent hover:border-white/40 hover:scale-125 transition-all"
                                            style={{ backgroundColor: c.color }} />
                                    ))}
                                    <button onClick={() => execCmd("removeFormat")} className="p-1 hover:bg-white/10 rounded text-slate-500 hover:text-white transition-all ml-1" title="Clear formatting">
                                        <span className="material-symbols-outlined text-sm">format_clear</span>
                                    </button>
                                </div>

                                <div className="w-px h-6 bg-white/10 mr-3" />

                                {/* AI Buttons */}
                                <div className="flex items-center gap-1 mr-3">
                                    <button onClick={handleSummarize} disabled={aiLoading}
                                        className="px-2.5 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-lg text-[10px] font-bold text-purple-400 hover:bg-purple-500/20 transition-all flex items-center gap-1 disabled:opacity-50" title="AI Summarize">
                                        <span className="material-symbols-outlined text-sm">auto_awesome</span> Summary
                                    </button>
                                    <button onClick={handleExplain} disabled={aiLoading}
                                        className="px-2.5 py-1.5 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-[10px] font-bold text-cyan-400 hover:bg-cyan-500/20 transition-all flex items-center gap-1 disabled:opacity-50" title="Select text, then click">
                                        <span className="material-symbols-outlined text-sm">psychology</span> Explain
                                    </button>
                                    <button onClick={() => fileInputRef.current?.click()} disabled={ocrProcessing}
                                        className="px-2.5 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[10px] font-bold text-amber-400 hover:bg-amber-500/20 transition-all flex items-center gap-1 disabled:opacity-50" title="Upload image for OCR">
                                        <span className="material-symbols-outlined text-sm">document_scanner</span> OCR
                                    </button>
                                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleOCR} />
                                </div>

                                <div className="flex-1" />

                                <button onClick={saveNote}
                                    className="bg-gradient-to-r from-primary to-cyan-500 text-white px-4 py-1.5 rounded-xl text-xs font-bold hover:opacity-90 transition-all neon-glow-primary flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-sm">save</span> Save
                                </button>
                            </div>

                            {/* Note Title */}
                            <div className="px-8 pt-6 pb-2">
                                <h1 className="text-2xl font-bold text-white">{activeNote.title}</h1>
                            </div>

                            {/* Editor + AI Panel side by side */}
                            <div className="flex-1 flex min-h-0">
                                {/* contentEditable Editor */}
                                <div
                                    ref={editorRef}
                                    contentEditable
                                    suppressContentEditableWarning
                                    className="flex-1 px-8 py-4 text-slate-300 text-sm leading-relaxed outline-none overflow-y-auto prose-invert prose-headings:text-white prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg"
                                    onBlur={saveNote}
                                    style={{ minHeight: "300px" }}
                                />

                                {/* AI Response Panel */}
                                <AnimatePresence>
                                    {aiPanel && (
                                        <motion.aside
                                            className="w-80 border-l border-white/5 vision-glass-heavy flex flex-col shrink-0"
                                            initial={{ width: 0, opacity: 0 }} animate={{ width: 320, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                                        >
                                            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
                                                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                                                    <span className="material-symbols-outlined text-purple-400 text-sm">
                                                        {aiPanel.type === "summary" ? "auto_awesome" : aiPanel.type === "explain" ? "psychology" : "document_scanner"}
                                                    </span>
                                                    {aiPanel.type === "summary" ? "AI Summary" : aiPanel.type === "explain" ? "AI Explanation" : "OCR Result"}
                                                </h4>
                                                <button onClick={() => setAiPanel(null)} className="text-slate-500 hover:text-white transition-colors">
                                                    <span className="material-symbols-outlined text-sm">close</span>
                                                </button>
                                            </div>
                                            <div className="flex-1 overflow-y-auto p-4">
                                                {aiLoading || ocrProcessing ? (
                                                    <div className="flex items-center gap-2 text-purple-400">
                                                        <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                                                        <span className="text-xs">Processing...</span>
                                                    </div>
                                                ) : (
                                                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{aiPanel.content}</p>
                                                )}
                                            </div>
                                        </motion.aside>
                                    )}
                                </AnimatePresence>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-center">
                            <div>
                                <span className="material-symbols-outlined text-6xl text-slate-700 mb-4 block">edit_note</span>
                                <h3 className="text-lg font-bold text-slate-500 mb-2">No Note Selected</h3>
                                <p className="text-sm text-slate-600 mb-4">Select a note or create a new one</p>
                                <button onClick={() => setShowNewModal(true)}
                                    className="bg-gradient-to-r from-primary to-cyan-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm neon-glow-primary">
                                    Create Note
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                {/* New Note Modal */}
                <AnimatePresence>
                    {showNewModal && (
                        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowNewModal(false)}>
                            <motion.div className="vision-glass-heavy rounded-3xl p-8 w-full max-w-sm border border-white/10"
                                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}>
                                <h2 className="text-xl font-bold text-white mb-5">New Note</h2>
                                <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Note title..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none mb-5"
                                    onKeyDown={(e) => e.key === "Enter" && createNote()} autoFocus />
                                <div className="flex gap-3">
                                    <button onClick={() => setShowNewModal(false)} className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400">Cancel</button>
                                    <button onClick={createNote} className="flex-1 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl text-sm font-bold neon-glow-primary">Create</button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MainLayout>
    );
}
