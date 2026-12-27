import { createContext } from "react";
import type { Note } from "../types/note";

export interface NotesContextType {
  notes: Note[];
  isLoading: boolean;
  isMutating: boolean;
  hasPendingCreation: boolean;
  retryCreation: () => Promise<boolean>;
  loadError: string | null;
  refreshNotes: () => void;

  addNote: (
    title: string,
    content: string
  ) => Promise<boolean>;

  updateNote: (
    id: string,
    title: string,
    content: string,
    revision: number
  ) => Promise<boolean>;

  deleteNote: (id: string, revision: number) => Promise<boolean>;
}

export const NotesContext = createContext<
  NotesContextType | undefined
>(undefined);
