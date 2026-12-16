import { useContext } from "react";
import { NotesContext } from "../context/NotesContext";
import type { NotesContextType } from "../context/NotesContext";

export function useNotes(): NotesContextType {
  const context = useContext(NotesContext);

  if (!context) {
    throw new Error(
      "useNotes must be used within a NotesProvider."
    );
  }

  return context;
}