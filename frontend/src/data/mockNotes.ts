import type { Note } from "../types/note";

export const mockNotes: Note[] = [
  {
    id: "1",
    title: "Project ideas",
    content: "Build a full-stack Notes App using React and Node.js.",
    createdAt: "2026-12-06T10:00:00Z",
    updatedAt: "2026-12-06T10:00:00Z",
  },
  {
    id: "2",
    title: "Daily tasks",
    content: "Complete frontend development and review pending tasks.",
    createdAt: "2026-12-06T11:00:00Z",
    updatedAt: "2026-12-06T11:00:00Z",
  },
  {
    id: "3",
    title: "Learning notes",
    content: "Understand PostgreSQL, APIs and authentication.",
    createdAt: "2026-12-06T12:00:00Z",
    updatedAt: "2026-12-06T12:00:00Z",
  },
];