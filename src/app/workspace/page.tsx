"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useState, useRef } from 'react';
import { transcribeAudio } from "@/app/actions/ai";

export default function Workspace() {
    const waveformHeights = [20, 35, 50, 80, 60, 90, 40, 70, 55, 35, 25, 15, 40, 60, 30, 10, 20, 5, 15, 40, 55, 75, 45, 30, 60, 85, 50, 35, 20, 45];

    // Audio Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [transcribing, setTranscribing] = useState(false);
    const [transcript, setTranscript] = useState("");
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    const toggleRecording = async () => {
        if (isRecording) {
            // Stop
            mediaRecorderRef.current?.stop();
            mediaRecorderRef.current?.stream.getTracks().forEach(t => t.stop());
            setIsRecording(false);
        } else {
            // Start
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const recorder = new MediaRecorder(stream);
                chunksRef.current = [];

                recorder.ondataavailable = (e) => {
                    if (e.data.size > 0) chunksRef.current.push(e.data);
                };

                recorder.onstop = async () => {
                    const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
                    setTranscribing(true);

                    const reader = new FileReader();
                    reader.onloadend = async () => {
                        const base64Audio = (reader.result as string).split(",")[1];
                        const res = await transcribeAudio(base64Audio, 'audio/webm');
                        if (res.success && res.text) {
                            setTranscript((prev) => prev ? prev + "\n\n" + res.text : res.text!);
                        } else {
                            alert("Transcription failed: " + res.error);
                        }
                        setTranscribing(false);
                    };
                    reader.readAsDataURL(audioBlob);
                };

                recorder.start();
                mediaRecorderRef.current = recorder;
                setIsRecording(true);
            } catch (err) {
                console.error("Error accessing microphone:", err);
                alert("Could not access microphone for recording.");
            }
        }
    };

    return (
        <div className="h-screen w-screen bg-[#050a0e] flex flex-col overflow-hidden relative">
            {/* Subtle aurora */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/3 rounded-full blur-[100px]" />
            </div>

            {/* ═══ Top Navigation ═══ */}
            <header className="flex items-center justify-between px-5 py-2.5 vision-glass-heavy border-b border-white/5 z-50 shrink-0">
                <div className="flex items-center gap-5">
                    <Link href="/" className="flex items-center gap-2.5 group">
                        <div className="size-8 bg-gradient-to-br from-primary to-cyan-400 rounded-lg flex items-center justify-center neon-glow">
                            <span className="material-symbols-outlined text-white text-lg">school</span>
                        </div>
                        <h2 className="text-white text-base font-bold tracking-tight">SmartStudy <span className="text-primary/60 font-medium text-sm">Editor</span></h2>
                    </Link>
                    <div className="h-5 w-px bg-white/10" />
                    <nav className="flex items-center gap-1">
                        {['File', 'Edit', 'View', 'Tools'].map(item => (
                            <button key={item} className="text-xs font-medium text-slate-500 hover:text-white hover:bg-white/5 px-3 py-1.5 rounded-lg transition-all">{item}</button>
                        ))}
                    </nav>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                        <span className="size-1.5 bg-emerald-400 rounded-full animate-pulse" />
                        Saved
                    </div>
                    <button className="vision-glass p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                        <span className="material-symbols-outlined text-slate-400 text-lg">settings</span>
                    </button>
                </div>
            </header>

            {/* ═══ Main Split View ═══ */}
            <div className="flex-1 flex overflow-hidden relative z-10">

                {/* Left: File Tree */}
                <aside className="w-60 vision-glass-heavy border-r border-white/5 flex flex-col shrink-0">
                    <div className="p-3 border-b border-white/5">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">Explorer</span>
                            <span className="material-symbols-outlined text-xs text-slate-600 cursor-pointer hover:text-white transition-colors">create_new_folder</span>
                        </div>
                        <div className="flex items-center gap-2 bg-primary/10 text-primary p-2 rounded-lg border border-primary/20">
                            <span className="material-symbols-outlined text-lg">folder_open</span>
                            <span className="text-xs font-bold truncate">Quantum_Mechanics_II</span>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                        {[
                            { name: 'Introduction.tex', icon: 'description', active: false },
                            { name: 'Schrodinger_Eq.tex', icon: 'functions', active: true },
                            { name: 'Wavefunction_Plots', icon: 'image', active: false },
                            { name: 'Lecture_01.mp3', icon: 'audio_file', active: false },
                            { name: 'Problem_Set_3.tex', icon: 'assignment', active: false },
                            { name: 'Lab_Notes.md', icon: 'science', active: false },
                        ].map((file, i) => (
                            <div key={i} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all text-xs ${file.active
                                ? 'bg-white/[0.06] text-white border border-white/[0.08]'
                                : 'text-slate-500 hover:bg-white/[0.03] hover:text-slate-300'
                                }`}>
                                <span className={`material-symbols-outlined text-base ${file.active ? 'text-primary' : ''}`}>{file.icon}</span>
                                <span className="truncate">{file.name}</span>
                            </div>
                        ))}
                    </div>
                </aside>

                {/* Center: Editor */}
                <section className="flex-1 flex flex-col relative min-w-0">
                    {/* Tabs */}
                    <div className="flex items-center px-4 pt-3 gap-1 shrink-0 border-b border-white/5">
                        <div className="flex items-center gap-2 px-4 py-2 bg-white/[0.06] border border-white/[0.08] rounded-t-lg text-xs text-white">
                            <span className="material-symbols-outlined text-xs text-primary">edit</span>
                            Schrodinger_Eq.tex
                            <span className="material-symbols-outlined text-[10px] ml-2 hover:bg-white/20 rounded-full p-0.5 cursor-pointer text-slate-500 hover:text-white transition-colors">close</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 hover:bg-white/[0.03] rounded-t-lg text-xs text-slate-600 transition-all cursor-pointer">
                            <span className="material-symbols-outlined text-xs">visibility</span>
                            Preview
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 p-6 font-mono text-sm leading-loose overflow-y-auto pb-32">
                        <div className="flex gap-6">
                            <div className="text-slate-700 text-right select-none pr-4 border-r border-white/5 tabular-nums text-xs">
                                {Array.from({ length: 12 }, (_, i) => <div key={i}>{i + 1}</div>)}
                            </div>
                            <div className="flex-1 text-slate-400 space-y-4">
                                <div><span className="text-primary/60">\section</span><span className="text-white">{'{'}Schr&ouml;dinger&apos;s Equation{'}'}</span></div>
                                <div>The time-dependent equation for a particle of mass <span className="text-cyan-400/60">m</span> in potential <span className="text-cyan-400/60">V(r, t)</span>:</div>

                                <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 text-white/90 font-mono text-sm">
                                    iℏ ∂Ψ/∂t = [-ℏ²/2m ∇² + V(r,t)] Ψ(r,t)
                                </div>

                                <div>Where <span className="text-purple-400/80">Ψ(r,t)</span> is the wavefunction.</div>

                                {transcript && (
                                    <div className="mt-8 border border-primary/20 bg-primary/5 rounded-xl p-5">
                                        <h3 className="text-xs font-bold text-primary mb-3 uppercase tracking-widest flex items-center gap-2">
                                            <span className="material-symbols-outlined">transcribe</span> Live Transcript
                                        </h3>
                                        <p className="text-slate-300 font-sans text-sm">{transcript}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ═══ Waveform Player & Recorder ═══ */}
                    <motion.div
                        className="absolute bottom-4 left-4 right-4 vision-glass-heavy border border-white/[0.08] px-5 py-3.5 rounded-2xl flex items-center gap-5 z-10"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                    >
                        <button onClick={toggleRecording}
                            className={`size-10 rounded-full text-white flex items-center justify-center shrink-0 transition-all ${isRecording
                                    ? 'bg-red-500 animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.5)]'
                                    : 'bg-white/10 hover:bg-white/20'
                                }`}>
                            <span className="material-symbols-outlined shrink-0 text-xl">
                                {isRecording ? 'stop' : 'mic'}
                            </span>
                        </button>

                        <div className="shrink-0 w-32">
                            {isRecording ? (
                                <>
                                    <span className="text-[10px] font-bold text-red-400 uppercase tracking-tight block">Recording...</span>
                                    <span className="text-[9px] text-slate-500">Live Audio</span>
                                </>
                            ) : transcribing ? (
                                <>
                                    <span className="text-[10px] font-bold text-primary uppercase tracking-tight block flex items-center gap-1">
                                        <span className="material-symbols-outlined text-[10px] animate-spin">sync</span> Transcribing
                                    </span>
                                    <span className="text-[9px] text-slate-500">Gemini AI</span>
                                </>
                            ) : (
                                <>
                                    <span className="text-[10px] font-bold text-white uppercase tracking-tight block">Lecture 01</span>
                                    <span className="text-[9px] text-primary/60">Ready to record</span>
                                </>
                            )}
                        </div>

                        <div className="flex-1 h-10 flex items-end gap-[2px] px-2 overflow-hidden opacity-70">
                            {waveformHeights.map((h, i) => (
                                <div key={i}
                                    className={`flex-1 rounded-t-full transition-all duration-300 ${isRecording ? 'animate-pulse' : ''}`}
                                    style={{
                                        height: `${isRecording ? Math.random() * 80 + 20 : h}%`,
                                        background: isRecording
                                            ? `rgba(239, 68, 68, ${0.3 + (h / 100) * 0.7})`
                                            : `rgba(13, 166, 242, ${0.3 + (h / 100) * 0.7})`,
                                    }}
                                />
                            ))}
                        </div>
                    </motion.div>
                </section>

                {/* Right: Tools & Assets */}
                <aside className="w-72 xl:w-80 vision-glass-heavy border-l border-white/5 flex flex-col shrink-0 p-5 space-y-6">
                    <div>
                        <h3 className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-3">AI Audio Tools</h3>
                        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                            Click the <strong className="text-white">microphone</strong> below to record a lecture or voice note. SmartStudy will pass the audio to Gemini AI to instantly transcribe and format it into your document.
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
}
