"use server";

import { GoogleGenAI } from "@google/genai";

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// ═══ AI Summary ═══
export async function summarizeNote(content: string): Promise<{ success: boolean; summary?: string; error?: string }> {
    if (!ai) return { success: false, error: "GEMINI_API_KEY not configured." };
    if (!content || content.trim().length < 20) return { success: false, error: "Note is too short to summarize." };

    try {
        const res = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Summarize the following study notes into clear, concise key concepts. Use bullet points. Keep it under 300 words.\n\n${content}`,
            config: { temperature: 0.2 },
        });
        return { success: true, summary: res.text || "" };
    } catch (error) {
        console.error("Summarize error:", error);
        return { success: false, error: error instanceof Error ? error.message : "Failed to summarize." };
    }
}

// ═══ AI Explain ═══
export async function explainText(text: string): Promise<{ success: boolean; explanation?: string; error?: string }> {
    if (!ai) return { success: false, error: "GEMINI_API_KEY not configured." };
    if (!text || text.trim().length < 5) return { success: false, error: "Select more text to explain." };

    try {
        const res = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `You are a patient tutor. Explain the following concept in simple terms. Break it down step by step so a student can understand it easily. Use examples if helpful.\n\nConcept: "${text}"`,
            config: { temperature: 0.3 },
        });
        return { success: true, explanation: res.text || "" };
    } catch (error) {
        console.error("Explain error:", error);
        return { success: false, error: error instanceof Error ? error.message : "Failed to explain." };
    }
}

// ═══ Smart Suggestions for Knowledge Graph ═══
export async function suggestConcepts(existingConcepts: string[]): Promise<{ success: boolean; suggestions?: { label: string; icon: string }[]; error?: string }> {
    if (!ai) return { success: false, error: "GEMINI_API_KEY not configured." };
    if (existingConcepts.length === 0) return { success: false, error: "Add at least one concept first." };

    try {
        const res = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Given these study concepts: [${existingConcepts.join(", ")}], suggest 4-6 related concepts a student should learn next. Return JSON array only.`,
            config: {
                temperature: 0.5,
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            label: { type: "STRING", description: "Concept name (2-4 words max)" },
                            icon: { type: "STRING", description: "One of: science, calculate, code, psychology, school, auto_stories, biotech, memory, bolt, lightbulb, hub, star" },
                        },
                        required: ["label", "icon"],
                    },
                },
            },
        });
        const suggestions = JSON.parse(res.text || "[]");
        return { success: true, suggestions };
    } catch (error) {
        console.error("Suggest error:", error);
        return { success: false, error: error instanceof Error ? error.message : "Failed to suggest." };
    }
}

// ═══ OCR — Image to Text ═══
export async function extractTextFromImage(base64Image: string, mimeType: string): Promise<{ success: boolean; text?: string; error?: string }> {
    if (!ai) return { success: false, error: "GEMINI_API_KEY not configured." };

    try {
        const res = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
                {
                    role: "user",
                    parts: [
                        { inlineData: { data: base64Image, mimeType } },
                        { text: "Extract ALL text from this image. If it's handwritten notes, do your best to read them accurately. Return the text content only, preserving paragraph structure." },
                    ],
                },
            ],
            config: { temperature: 0.1 },
        });
        return { success: true, text: res.text || "" };
    } catch (error) {
        console.error("OCR error:", error);
        return { success: false, error: error instanceof Error ? error.message : "Failed to extract text." };
    }
}

// ═══ Audio Transcription ═══
export async function transcribeAudio(base64Audio: string, mimeType: string): Promise<{ success: boolean; text?: string; error?: string }> {
    if (!ai) return { success: false, error: "GEMINI_API_KEY not configured." };

    try {
        const res = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
                {
                    role: "user",
                    parts: [
                        { inlineData: { data: base64Audio, mimeType } },
                        { text: "Transcribe this audio recording into clean text. Fix any grammar issues and organize into paragraphs. This is likely a lecture or study session recording." },
                    ],
                },
            ],
            config: { temperature: 0.1 },
        });
        return { success: true, text: res.text || "" };
    } catch (error) {
        console.error("Transcribe error:", error);
        return { success: false, error: error instanceof Error ? error.message : "Failed to transcribe." };
    }
}
