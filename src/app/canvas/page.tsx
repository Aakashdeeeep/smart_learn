"use client";

import MainLayout from "@/components/layout/MainLayout";
import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";

type Tool = "pen" | "line" | "rect" | "circle" | "eraser" | "text";

export default function DiagramCanvas() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [tool, setTool] = useState<Tool>("pen");
    const [color, setColor] = useState("#0da6f2");
    const [strokeWidth, setStrokeWidth] = useState(3);
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const [undoStack, setUndoStack] = useState<ImageData[]>([]);
    const [redoStack, setRedoStack] = useState<ImageData[]>([]);

    const setupCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const parent = canvas.parentElement;
        if (!parent) return;
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
            ctx.fillStyle = "#0a1216";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }, []);

    useEffect(() => {
        setupCanvas();
        const handleResize = () => setupCanvas();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [setupCanvas]);

    const getPos = (e: React.MouseEvent) => {
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const saveState = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setUndoStack((prev) => [...prev.slice(-20), data]);
        setRedoStack([]);
    };

    const undo = () => {
        const canvas = canvasRef.current;
        if (!canvas || undoStack.length === 0) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setRedoStack((prev) => [...prev, current]);
        const last = undoStack[undoStack.length - 1];
        ctx.putImageData(last, 0, 0);
        setUndoStack((prev) => prev.slice(0, -1));
    };

    const redo = () => {
        const canvas = canvasRef.current;
        if (!canvas || redoStack.length === 0) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setUndoStack((prev) => [...prev, current]);
        const last = redoStack[redoStack.length - 1];
        ctx.putImageData(last, 0, 0);
        setRedoStack((prev) => prev.slice(0, -1));
    };

    const onMouseDown = (e: React.MouseEvent) => {
        const pos = getPos(e);
        setStartPos(pos);
        setIsDrawing(true);
        saveState();

        if (tool === "pen" || tool === "eraser") {
            const ctx = canvasRef.current?.getContext("2d");
            if (!ctx) return;
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            ctx.strokeStyle = tool === "eraser" ? "#0a1216" : color;
            ctx.lineWidth = tool === "eraser" ? strokeWidth * 4 : strokeWidth;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
        }

        if (tool === "text") {
            const text = prompt("Enter text:");
            if (text) {
                const ctx = canvasRef.current?.getContext("2d");
                if (!ctx) return;
                ctx.font = `${strokeWidth * 6}px 'Space Grotesk', sans-serif`;
                ctx.fillStyle = color;
                ctx.fillText(text, pos.x, pos.y);
            }
            setIsDrawing(false);
        }
    };

    const onMouseMove = (e: React.MouseEvent) => {
        if (!isDrawing) return;
        const pos = getPos(e);
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;

        if (tool === "pen" || tool === "eraser") {
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        }
    };

    const onMouseUp = (e: React.MouseEvent) => {
        if (!isDrawing) return;
        setIsDrawing(false);
        const pos = getPos(e);
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;

        if (tool === "line") {
            ctx.beginPath();
            ctx.moveTo(startPos.x, startPos.y);
            ctx.lineTo(pos.x, pos.y);
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeWidth;
            ctx.lineCap = "round";
            ctx.stroke();
        }

        if (tool === "rect") {
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeWidth;
            ctx.strokeRect(startPos.x, startPos.y, pos.x - startPos.x, pos.y - startPos.y);
        }

        if (tool === "circle") {
            const rx = Math.abs(pos.x - startPos.x) / 2;
            const ry = Math.abs(pos.y - startPos.y) / 2;
            const cx = startPos.x + (pos.x - startPos.x) / 2;
            const cy = startPos.y + (pos.y - startPos.y) / 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeWidth;
            ctx.stroke();
        }
    };

    const clearCanvas = () => {
        saveState();
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#0a1216";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    const exportPNG = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement("a");
        link.download = "diagram.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
    };

    const tools: { id: Tool; icon: string; label: string }[] = [
        { id: "pen", icon: "draw", label: "Pen" },
        { id: "line", icon: "horizontal_rule", label: "Line" },
        { id: "rect", icon: "rectangle", label: "Rectangle" },
        { id: "circle", icon: "circle", label: "Circle" },
        { id: "eraser", icon: "ink_eraser", label: "Eraser" },
        { id: "text", icon: "title", label: "Text" },
    ];

    const presetColors = ["#0da6f2", "#a855f7", "#10b981", "#f97316", "#ec4899", "#22d3ee", "#ffffff", "#ef4444"];

    return (
        <MainLayout>
            <div className="flex flex-col h-full absolute inset-0 z-10">
                {/* Toolbar */}
                <motion.div className="flex items-center gap-2 px-5 py-3 border-b border-white/5 vision-glass-heavy shrink-0 flex-wrap"
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    {/* Tool buttons */}
                    <div className="flex items-center gap-1 mr-3">
                        {tools.map((t) => (
                            <button key={t.id} onClick={() => setTool(t.id)} title={t.label}
                                className={`p-2 rounded-lg transition-all ${tool === t.id ? "bg-primary/10 text-primary border border-primary/20" : "text-slate-400 hover:text-white hover:bg-white/10"}`}>
                                <span className="material-symbols-outlined text-lg">{t.icon}</span>
                            </button>
                        ))}
                    </div>

                    <div className="w-px h-6 bg-white/10" />

                    {/* Colors */}
                    <div className="flex items-center gap-1.5 mx-3">
                        {presetColors.map((c) => (
                            <button key={c} onClick={() => setColor(c)}
                                className={`size-6 rounded-full border-2 transition-all hover:scale-125 ${color === c ? "border-white scale-110" : "border-transparent"}`}
                                style={{ backgroundColor: c }} />
                        ))}
                    </div>

                    <div className="w-px h-6 bg-white/10" />

                    {/* Stroke width */}
                    <div className="flex items-center gap-2 mx-3">
                        <span className="text-[9px] text-slate-500 font-bold uppercase">Size</span>
                        <input type="range" min="1" max="12" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))}
                            className="w-20 accent-primary" />
                        <span className="text-[10px] text-slate-400 tabular-nums w-4">{strokeWidth}</span>
                    </div>

                    <div className="flex-1" />

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        <button onClick={undo} title="Undo" disabled={undoStack.length === 0}
                            className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all disabled:opacity-30">
                            <span className="material-symbols-outlined text-lg">undo</span>
                        </button>
                        <button onClick={redo} title="Redo" disabled={redoStack.length === 0}
                            className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all disabled:opacity-30">
                            <span className="material-symbols-outlined text-lg">redo</span>
                        </button>
                        <button onClick={clearCanvas} className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all" title="Clear">
                            <span className="material-symbols-outlined text-lg">delete_sweep</span>
                        </button>
                        <div className="w-px h-6 bg-white/10" />
                        <button onClick={exportPNG}
                            className="bg-gradient-to-r from-primary to-cyan-500 text-white px-4 py-1.5 rounded-xl text-xs font-bold hover:opacity-90 transition-all neon-glow-primary flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm">download</span> Export PNG
                        </button>
                    </div>
                </motion.div>

                {/* Canvas */}
                <div className="flex-1 relative overflow-hidden bg-[#0a1216]">
                    <canvas
                        ref={canvasRef}
                        className={`w-full h-full ${tool === "eraser" ? "cursor-cell" : tool === "text" ? "cursor-text" : "cursor-crosshair"}`}
                        onMouseDown={onMouseDown}
                        onMouseMove={onMouseMove}
                        onMouseUp={onMouseUp}
                        onMouseLeave={() => setIsDrawing(false)}
                    />

                    {/* Current tool indicator */}
                    <div className="absolute bottom-4 left-4 vision-glass-heavy px-3 py-1.5 rounded-lg text-[10px] font-bold text-slate-400 flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-sm">{tools.find((t) => t.id === tool)?.icon}</span>
                        {tools.find((t) => t.id === tool)?.label}
                        <div className="size-3 rounded-full ml-1 border border-white/20" style={{ backgroundColor: color }} />
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}
