import { createContext } from "react";
import type { Note } from "../types/note";

export interface NotesContextType {
  notes: Note[];
  addNote: (title: string, content: string) => void;
  updateNote: (id: string, title: string, content: string) => void;
  deleteNote: (id: string) => void;
}

export const NotesContext = createContext<
  NotesContextType | undefined
>(undefined);