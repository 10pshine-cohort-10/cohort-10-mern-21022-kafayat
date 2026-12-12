import { useState, useEffect } from "react";
import type { ReactElement, ReactNode } from "react";

import { NotesContext } from "./NotesContext";
import { mockNotes } from "../data/mockNotes";
import type { Note } from "../types/note";

interface NotesProviderProps {
  children: ReactNode;
}

const STORAGE_KEY: string = "notes-app-demo-notes";

function isNote(value: unknown): value is Note {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const note = value as Record<string, unknown>;

  return (
    typeof note.id === "string" &&
    typeof note.title === "string" &&
    typeof note.content === "string" &&
    typeof note.createdAt === "string" &&
    typeof note.updatedAt === "string"
  );
}

function loadNotes(): Note[] {
  try {
    const savedNotes: string | null =
      localStorage.getItem(STORAGE_KEY);

    if (savedNotes === null) {
      return mockNotes;
    }

    const parsedNotes: unknown = JSON.parse(savedNotes);

    if (
      Array.isArray(parsedNotes) &&
      parsedNotes.every(isNote)
    ) {
      return parsedNotes;
    }
  } catch (error: unknown) {
    console.error("Failed to load notes:", error);
  }

  return mockNotes;
}

function NotesProvider({
  children,
}: NotesProviderProps): ReactElement {
  const [notes, setNotes] = useState<Note[]>(loadNotes);

  useEffect((): void => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(notes)
      );
    } catch (error: unknown) {
      console.error("Failed to save notes:", error);
    }
  }, [notes]);

  function addNote(title: string, content: string): void {
    const timestamp: string = new Date().toISOString();

    const newNote: Note = {
      id: crypto.randomUUID(),
      title,
      content,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setNotes((previousNotes: Note[]) => [
      newNote,
      ...previousNotes,
    ]);
  }

  function updateNote(
    id: string,
    title: string,
    content: string
  ): void {
    const timestamp: string = new Date().toISOString();

    setNotes((previousNotes: Note[]) =>
      previousNotes.map((note: Note) =>
        note.id === id
          ? {
              ...note,
              title,
              content,
              updatedAt: timestamp,
            }
          : note
      )
    );
  }

  function deleteNote(id: string): void {
    setNotes((previousNotes: Note[]) =>
      previousNotes.filter(
        (note: Note) => note.id !== id
      )
    );
  }

  return (
    <NotesContext.Provider
      value={{ notes, addNote, updateNote, deleteNote }}
    >
      {children}
    </NotesContext.Provider>
  );
}

export default NotesProvider;