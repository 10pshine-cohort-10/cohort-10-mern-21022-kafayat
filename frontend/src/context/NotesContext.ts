import { createContext } from "react";
import type { Note } from "../types/note";

export interface NotesContextType {
  notes: Note[];
  persistenceError: string | null;
  addNote: (title: string, content: string) => Promise<boolean>;
  updateNote: (
    id: string,
    title: string,
    content: string
  ) => Promise<boolean>;
  deleteNote: (id: string) => Promise<boolean>;
}

export const NotesContext = createContext<
  NotesContextType | undefined
>(undefined);