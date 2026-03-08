import { db } from "./firebase";
import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDocs,
    query,
    orderBy,
    Timestamp,
} from "firebase/firestore";

/* ═══════════════════════════════════════
   TYPE DEFINITIONS
   ═══════════════════════════════════════ */

export interface TimetableEntry {
    id?: string;
    subject: string;
    day: string; // "Monday" | "Tuesday" etc.
    startTime: string; // "09:00"
    endTime: string; // "10:00"
    room: string;
    professor: string;
    color: string; // tailwind color key e.g. "primary", "purple", "emerald"
    createdAt?: Timestamp;
}

export interface MarkEntry {
    id?: string;
    subjectId: string;
    examName: string;
    maxMarks: number;
    scoredMarks: number;
    weightage: number; // percentage weight of this exam
    date: string;
    createdAt?: Timestamp;
}

export interface Subject {
    id?: string;
    name: string;
    code: string;
    credits: number;
    color: string;
    semester: number;
    createdAt?: Timestamp;
}

export const SUBJECT_COLORS = [
    { key: "primary", label: "Blue", bg: "bg-primary/20", text: "text-primary", border: "border-primary/30" },
    { key: "purple", label: "Purple", bg: "bg-purple-500/20", text: "text-purple-400", border: "border-purple-500/30" },
    { key: "emerald", label: "Green", bg: "bg-emerald-500/20", text: "text-emerald-400", border: "border-emerald-500/30" },
    { key: "orange", label: "Orange", bg: "bg-orange-500/20", text: "text-orange-400", border: "border-orange-500/30" },
    { key: "pink", label: "Pink", bg: "bg-pink-500/20", text: "text-pink-400", border: "border-pink-500/30" },
    { key: "cyan", label: "Cyan", bg: "bg-cyan-500/20", text: "text-cyan-400", border: "border-cyan-500/30" },
    { key: "amber", label: "Amber", bg: "bg-amber-500/20", text: "text-amber-400", border: "border-amber-500/30" },
    { key: "red", label: "Red", bg: "bg-red-500/20", text: "text-red-400", border: "border-red-500/30" },
];

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const TIME_SLOTS = Array.from({ length: 11 }, (_, i) => {
    const h = i + 8; // 8AM to 6PM
    return `${h.toString().padStart(2, "0")}:00`;
});

/* ═══════════════════════════════════════
   FIRESTORE HELPERS — TIMETABLE
   ═══════════════════════════════════════ */

const timetableRef = collection(db, "timetable");

export async function getTimetable(): Promise<TimetableEntry[]> {
    const snap = await getDocs(query(timetableRef, orderBy("day")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as TimetableEntry));
}

export async function addTimetableEntry(entry: Omit<TimetableEntry, "id">): Promise<string> {
    const docRef = await addDoc(timetableRef, { ...entry, createdAt: Timestamp.now() });
    return docRef.id;
}

export async function updateTimetableEntry(id: string, data: Partial<TimetableEntry>) {
    await updateDoc(doc(db, "timetable", id), data);
}

export async function deleteTimetableEntry(id: string) {
    await deleteDoc(doc(db, "timetable", id));
}

/* ═══════════════════════════════════════
   FIRESTORE HELPERS — SUBJECTS
   ═══════════════════════════════════════ */

const subjectsRef = collection(db, "subjects");

export async function getSubjects(): Promise<Subject[]> {
    const snap = await getDocs(query(subjectsRef, orderBy("name")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Subject));
}

export async function addSubject(subject: Omit<Subject, "id">): Promise<string> {
    const docRef = await addDoc(subjectsRef, { ...subject, createdAt: Timestamp.now() });
    return docRef.id;
}

export async function deleteSubject(id: string) {
    await deleteDoc(doc(db, "subjects", id));
}

/* ═══════════════════════════════════════
   FIRESTORE HELPERS — MARKS
   ═══════════════════════════════════════ */

const marksRef = collection(db, "marks");

export async function getMarks(): Promise<MarkEntry[]> {
    const snap = await getDocs(query(marksRef, orderBy("date")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as MarkEntry));
}

export async function addMark(mark: Omit<MarkEntry, "id">): Promise<string> {
    const docRef = await addDoc(marksRef, { ...mark, createdAt: Timestamp.now() });
    return docRef.id;
}

export async function updateMark(id: string, data: Partial<MarkEntry>) {
    await updateDoc(doc(db, "marks", id), data);
}

export async function deleteMark(id: string) {
    await deleteDoc(doc(db, "marks", id));
}

/* ═══════════════════════════════════════
   GPA CALCULATION UTILITIES
   ═══════════════════════════════════════ */

export function getLetterGrade(percentage: number): string {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B+";
    if (percentage >= 60) return "B";
    if (percentage >= 50) return "C";
    if (percentage >= 40) return "D";
    return "F";
}

export function getGradePoint(percentage: number): number {
    if (percentage >= 90) return 10;
    if (percentage >= 80) return 9;
    if (percentage >= 70) return 8;
    if (percentage >= 60) return 7;
    if (percentage >= 50) return 6;
    if (percentage >= 40) return 5;
    return 0;
}

export function calculateGPA(
    marks: MarkEntry[],
    subjects: Subject[]
): { subjectGPAs: Record<string, number>; overallGPA: number } {
    const subjectGPAs: Record<string, number> = {};
    let totalCredits = 0;
    let totalWeightedPoints = 0;

    const subjectMap = new Map(subjects.map((s) => [s.id!, s]));

    // Group marks by subject
    const marksBySubject = new Map<string, MarkEntry[]>();
    for (const m of marks) {
        if (!marksBySubject.has(m.subjectId)) marksBySubject.set(m.subjectId, []);
        marksBySubject.get(m.subjectId)!.push(m);
    }

    Array.from(marksBySubject.entries()).forEach(([subjectId, subjectMarks]) => {
        const subject = subjectMap.get(subjectId);
        if (!subject) return;

        const totalScored = subjectMarks.reduce((a, m) => a + m.scoredMarks, 0);
        const totalMax = subjectMarks.reduce((a, m) => a + m.maxMarks, 0);
        const percentage = totalMax > 0 ? (totalScored / totalMax) * 100 : 0;

        const gp = getGradePoint(percentage);
        subjectGPAs[subjectId] = gp;
        totalCredits += subject.credits;
        totalWeightedPoints += gp * subject.credits;
    });

    const overallGPA = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
    return { subjectGPAs, overallGPA };
}
