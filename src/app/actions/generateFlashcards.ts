"use server";

import { GoogleGenAI } from "@google/genai";

// Ensure we have an API key, but don't crash the server at build time if it's missing
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

export interface GeneratedFlashcard {
    question: string;
    answer: string;
    topic: string;
    difficulty: "Easy" | "Medium" | "Hard";
}

export async function generateFlashcards(text: string): Promise<{ success: boolean; cards?: GeneratedFlashcard[]; error?: string }> {
    if (!ai) {
        return { success: false, error: "GEMINI_API_KEY is not configured in environment variables." };
    }

    if (!text || text.trim().length < 20) {
        return { success: false, error: "Please provide more text (at least 20 characters) to generate flashcards." };
    }

    try {
        const prompt = `
            You are an expert tutor creating study flashcards.
            Analyze the following text and create 5-8 high-quality flashcards that cover the most important concepts.
            Make the questions clear and specific, and the answers concise but comprehensive.
            Assign an appropriate topic (max 3 words) and a difficulty level (Easy, Medium, or Hard) to each card.
            
            Text to analyze:
            """
            ${text}
            """
        `;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.3,
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    description: "An array of generated flashcards based on the provided text.",
                    items: {
                        type: "OBJECT",
                        properties: {
                            question: { type: "STRING", description: "The flashcard question" },
                            answer: { type: "STRING", description: "The clear, concise answer" },
                            topic: { type: "STRING", description: "A short category or topic name (e.g., 'Biology', 'History')" },
                            difficulty: { type: "STRING", enum: ["Easy", "Medium", "Hard"] }
                        },
                        required: ["question", "answer", "topic", "difficulty"]
                    }
                }
            }
        });

        const outputText = response.text;

        if (!outputText) {
            return { success: false, error: "AI returned an empty response." };
        }

        const cards = JSON.parse(outputText) as GeneratedFlashcard[];

        return { success: true, cards };

    } catch (error) {
        console.error("Gemini API Error:", error);
        return { success: false, error: error instanceof Error ? error.message : "Failed to generate flashcards." };
    }
}
