import { createContext } from "react";
import type { Note } from "../types/note";

export interface NotesContextType {
  notes: Note[];
  storageError: string | null;
  persistenceError: string | null;
  canResetStorage: boolean;
  resetStorage: () => Promise<boolean>;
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