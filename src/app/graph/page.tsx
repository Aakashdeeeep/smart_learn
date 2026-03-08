"use client";

import MainLayout from "@/components/layout/MainLayout";
import { Background, Controls, ReactFlow, useNodesState, useEdgesState, Handle, Position, Connection, addEdge, Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from "@/components/auth/AuthProvider";
import { db } from "@/lib/firebase";
import { collection, getDocs, setDoc, doc } from "firebase/firestore";
import { suggestConcepts } from "@/app/actions/ai";

// ═══ Custom Node ═══
function GlowNode({ data }: { data: { label: string; icon?: string; color?: string } }) {
    const nodeColor = data.color || '#0da6f2';
    return (
        <div className="relative group">
            <Handle type="target" position={Position.Top} className="!bg-primary/50 !border-primary/30 !w-2 !h-2" />
            <div className="px-4 py-2 rounded-full vision-glass-heavy border flex items-center gap-2 hover:shadow-[0_0_25px_rgba(13,166,242,0.3)] transition-all cursor-pointer"
                style={{ borderColor: `${nodeColor}40` }}>
                {data.icon && <span className="material-symbols-outlined text-sm" style={{ color: nodeColor }}>{data.icon}</span>}
                <span className="text-white font-semibold text-sm whitespace-nowrap">{data.label}</span>
            </div>
            <Handle type="source" position={Position.Bottom} className="!bg-primary/50 !border-primary/30 !w-2 !h-2" />
        </div>
    );
}

const nodeTypes = { glow: GlowNode };

const NODE_COLORS = ['#0da6f2', '#a855f7', '#10b981', '#f97316', '#ec4899', '#22d3ee', '#eab308', '#ef4444'];
const NODE_ICONS = ['hub', 'lightbulb', 'science', 'calculate', 'code', 'psychology', 'school', 'auto_stories', 'biotech', 'memory', 'bolt', 'star'];

export default function KnowledgeGraph() {
    const { user } = useAuth();
    const [nodes, setNodes, onNodesChange] = useNodesState([] as Node[]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([] as Edge[]);
    const [showModal, setShowModal] = useState(false);
    const [suggesting, setSuggesting] = useState(false);
    const [loading, setLoading] = useState(true);

    // Form
    const [formLabel, setFormLabel] = useState("");
    const [formIcon, setFormIcon] = useState("lightbulb");
    const [formColor, setFormColor] = useState("#0da6f2");

    const graphPath = user ? `users/${user.uid}/graph` : "graph";

    // Load from Firestore
    const loadGraph = useCallback(async () => {
        try {
            const nodesSnap = await getDocs(collection(db, `${graphPath}/data/nodes`));
            const edgesSnap = await getDocs(collection(db, `${graphPath}/data/edges`));
            const loadedNodes = nodesSnap.docs.map((d) => d.data() as Node);
            const loadedEdges = edgesSnap.docs.map((d) => d.data() as Edge);
            if (loadedNodes.length > 0) setNodes(loadedNodes);
            if (loadedEdges.length > 0) setEdges(loadedEdges);
        } catch (err) {
            console.error("Error loading graph:", err);
        } finally {
            setLoading(false);
        }
    }, [graphPath, setNodes, setEdges]);

    useEffect(() => { loadGraph(); }, [loadGraph]);

    // Save to Firestore
    const saveGraph = useCallback(async (currentNodes: Node[], currentEdges: Edge[]) => {
        try {
            for (const node of currentNodes) {
                await setDoc(doc(db, `${graphPath}/data/nodes`, node.id), { ...node });
            }
            for (const edge of currentEdges) {
                await setDoc(doc(db, `${graphPath}/data/edges`, edge.id), { ...edge });
            }
        } catch (err) {
            console.error("Error saving graph:", err);
        }
    }, [graphPath]);

    // Connect nodes
    const onConnect = useCallback((params: Connection) => {
        const newEdge: Edge = { ...params, id: `e-${params.source}-${params.target}`, animated: true, style: { stroke: '#0da6f2', strokeWidth: 2 } } as Edge;
        setEdges((eds) => {
            const updated = addEdge(newEdge, eds) as Edge[];
            saveGraph(nodes, updated);
            return updated;
        });
    }, [setEdges, saveGraph, nodes]);

    // Add node
    const addNode = () => {
        if (!formLabel.trim()) return;
        const id = `node-${Date.now()}`;
        const newNode: Node = {
            id, type: 'glow',
            position: { x: 200 + Math.random() * 400, y: 150 + Math.random() * 300 },
            data: { label: formLabel, icon: formIcon, color: formColor },
        };
        setNodes((nds) => {
            const updated = [...nds, newNode];
            saveGraph(updated, edges);
            return updated;
        });
        setFormLabel(""); setShowModal(false);
    };

    // Delete selected nodes
    const deleteSelected = () => {
        const selectedIds = nodes.filter((n) => n.selected).map((n) => n.id);
        if (selectedIds.length === 0) return;
        setNodes((nds) => {
            const updated = nds.filter((n) => !n.selected);
            const updatedEdges = edges.filter((e) => !selectedIds.includes(e.source) && !selectedIds.includes(e.target));
            setEdges(updatedEdges);
            saveGraph(updated, updatedEdges);
            return updated;
        });
    };

    // Save on drag end
    const onNodeDragStop = useCallback(() => {
        saveGraph(nodes, edges);
    }, [saveGraph, nodes, edges]);

    // AI Suggest
    const handleSuggest = async () => {
        const labels = nodes.map((n) => (n.data as { label: string }).label);
        if (labels.length === 0) return;
        setSuggesting(true);
        try {
            const res = await suggestConcepts(labels);
            if (res.success && res.suggestions) {
                const newNodes = res.suggestions.map((s, i) => ({
                    id: `ai-${Date.now()}-${i}`,
                    type: 'glow' as const,
                    position: { x: 100 + Math.random() * 600, y: 100 + Math.random() * 400 },
                    data: { label: s.label, icon: s.icon, color: NODE_COLORS[Math.floor(Math.random() * NODE_COLORS.length)] },
                }) as Node);
                setNodes((nds) => {
                    const updated = [...nds, ...newNodes];
                    saveGraph(updated, edges);
                    return updated;
                });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSuggesting(false);
        }
    };

    return (
        <MainLayout>
            <div className="absolute inset-0 z-10 flex flex-col">
                {/* Toolbar */}
                <motion.div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/5 vision-glass-heavy shrink-0"
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="flex items-center gap-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary">hub</span>
                            Knowledge Map
                        </h3>
                        <span className="text-[10px] text-slate-500">{nodes.length} concepts &bull; {edges.length} connections</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={deleteSelected}
                            className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all" title="Delete selected">
                            <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                        <button onClick={handleSuggest} disabled={suggesting || nodes.length === 0}
                            className="bg-purple-500/10 border border-purple-500/20 text-purple-400 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-purple-500/20 transition-all disabled:opacity-50">
                            <span className={`material-symbols-outlined text-sm ${suggesting ? 'animate-spin' : ''}`}>{suggesting ? 'sync' : 'auto_awesome'}</span>
                            {suggesting ? 'Thinking...' : 'AI Suggest'}
                        </button>
                        <button onClick={() => setShowModal(true)}
                            className="bg-gradient-to-r from-primary to-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-bold neon-glow-primary flex items-center gap-2">
                            <span className="material-symbols-outlined text-sm">add</span> Add Concept
                        </button>
                    </div>
                </motion.div>

                {/* Graph */}
                <div className="flex-1">
                    {loading ? (
                        <div className="flex items-center justify-center h-full"><span className="material-symbols-outlined text-primary animate-spin text-4xl">sync</span></div>
                    ) : (
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onConnect={onConnect}
                            onNodeDragStop={onNodeDragStop}
                            nodeTypes={nodeTypes}
                            fitView
                            className="!bg-transparent"
                        >
                            <Background color="rgba(13, 166, 242, 0.05)" gap={30} />
                            <Controls className="!bg-[#0a1216] !border-white/10 !rounded-xl [&>button]:!bg-white/5 [&>button]:!border-white/10 [&>button]:!text-white [&>button:hover]:!bg-white/10" />
                        </ReactFlow>
                    )}
                </div>

                {/* Hint */}
                {nodes.length === 0 && !loading && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                        <div className="text-center">
                            <span className="material-symbols-outlined text-6xl text-slate-700 mb-4 block">hub</span>
                            <h3 className="text-xl font-bold text-slate-500 mb-2">Your Knowledge Map is Empty</h3>
                            <p className="text-sm text-slate-600 mb-4">Add concepts and drag between handles to connect them</p>
                        </div>
                    </div>
                )}

                {/* Add Concept Modal */}
                <AnimatePresence>
                    {showModal && (
                        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
                            <motion.div className="vision-glass-heavy rounded-3xl p-8 w-full max-w-md border border-white/10"
                                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}>
                                <h2 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">add_circle</span> New Concept
                                </h2>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">Concept Name</label>
                                        <input value={formLabel} onChange={(e) => setFormLabel(e.target.value)} placeholder="e.g. Machine Learning"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-primary/50 focus:outline-none"
                                            onKeyDown={(e) => e.key === "Enter" && addNode()} autoFocus />
                                    </div>

                                    {/* Icon picker */}
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Icon</label>
                                        <div className="flex flex-wrap gap-2">
                                            {NODE_ICONS.map((icon) => (
                                                <button key={icon} onClick={() => setFormIcon(icon)}
                                                    className={`p-2 rounded-lg transition-all ${formIcon === icon ? "bg-primary/20 text-primary border border-primary/30" : "bg-white/5 text-slate-500 hover:text-white"}`}>
                                                    <span className="material-symbols-outlined text-lg">{icon}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Color picker */}
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Color</label>
                                        <div className="flex gap-2">
                                            {NODE_COLORS.map((c) => (
                                                <button key={c} onClick={() => setFormColor(c)}
                                                    className={`size-7 rounded-full border-2 transition-all hover:scale-110 ${formColor === c ? "border-white scale-110" : "border-transparent"}`}
                                                    style={{ backgroundColor: c }} />
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-3 mt-6">
                                    <button onClick={() => setShowModal(false)} className="flex-1 py-3 vision-glass rounded-xl text-sm font-bold text-slate-400">Cancel</button>
                                    <button onClick={addNode} className="flex-1 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-xl text-sm font-bold neon-glow-primary">Add Concept</button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MainLayout>
    );
}
