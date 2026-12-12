import { useState, useEffect } from "react";
import type { ReactElement, ReactNode } from "react";

import { NotesContext } from "./NotesContext";
import { mockNotes } from "../data/mockNotes";
import type { Note } from "../types/note";

interface NotesProviderProps {
  children: ReactNode;
}

type NotesOperation = (notes: Note[]) => Note[];

const STORAGE_KEY: string = "notes-app-demo-notes";
const LOCK_NAME: string = "notes-app-storage-lock";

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

function readNotes(): Note[] {
  const savedNotes: string | null =
    localStorage.getItem(STORAGE_KEY);

  if (savedNotes === null) {
    return mockNotes;
  }

  const parsedNotes: unknown = JSON.parse(savedNotes);

  if (
    !Array.isArray(parsedNotes) ||
    !parsedNotes.every(isNote)
  ) {
    throw new Error("Invalid stored notes.");
  }

  return parsedNotes;
}

function loadNotes(): Note[] {
  try {
    return readNotes();
  } catch (error: unknown) {
    console.error("Failed to load notes:", error);
    return [];
  }
}

function NotesProvider({
  children,
}: NotesProviderProps): ReactElement {
  const [notes, setNotes] =
    useState<Note[]>(loadNotes);

  const [persistenceError, setPersistenceError] =
    useState<string | null>(null);

  useEffect(() => {
    function handleStorage(event: StorageEvent): void {
      if (
        event.key !== STORAGE_KEY &&
        event.key !== null
      ) {
        return;
      }

      try {
        setNotes(readNotes());
      } catch (error: unknown) {
        console.error("Failed to synchronize notes:", error);

        setPersistenceError(
          "Unable to synchronize notes from storage."
        );
      }
    }

    window.addEventListener("storage", handleStorage);

    return (): void => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  async function persistChange(
    operation: NotesOperation
  ): Promise<boolean> {
    try {
      if (!navigator.locks) {
        throw new Error(
          "Safe storage locking is unavailable."
        );
      }

      await navigator.locks.request(
        LOCK_NAME,
        (): void => {
          const latestNotes: Note[] = readNotes();

          const updatedNotes: Note[] =
            operation(latestNotes);

          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(updatedNotes)
          );

          setNotes(updatedNotes);
        }
      );

      setPersistenceError(null);
      return true;
    } catch (error: unknown) {
      console.error("Failed to persist notes:", error);

      setPersistenceError(
        "Changes could not be saved. Please try again."
      );

      return false;
    }
  }

  async function addNote(
    title: string,
    content: string
  ): Promise<boolean> {
    try {
      const timestamp: string =
        new Date().toISOString();

      const newNote: Note = {
        id: crypto.randomUUID(),
        title,
        content,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      return await persistChange(
        (latestNotes: Note[]) => [
          newNote,
          ...latestNotes,
        ]
      );
    } catch (error: unknown) {
      console.error("Failed to create note:", error);

      setPersistenceError(
        "Unable to create the note. Please try again."
      );

      return false;
    }
  }

  async function updateNote(
    id: string,
    title: string,
    content: string
  ): Promise<boolean> {
    try {
      const timestamp: string =
        new Date().toISOString();

      return await persistChange(
        (latestNotes: Note[]) => {
          if (!latestNotes.some((note) => note.id === id)) {
            throw new Error("Note no longer exists.");
          }

          return latestNotes.map((note: Note) =>
            note.id === id
              ? {
                  ...note,
                  title,
                  content,
                  updatedAt: timestamp,
                }
              : note
          );
        }
      );
    } catch (error: unknown) {
      console.error("Failed to update note:", error);
      setPersistenceError("Unable to update the note.");
      return false;
    }
  }

  async function deleteNote(
    id: string
  ): Promise<boolean> {
    try {
      return await persistChange(
        (latestNotes: Note[]) =>
          latestNotes.filter(
            (note: Note) => note.id !== id
          )
      );
    } catch (error: unknown) {
      console.error("Failed to delete note:", error);
      setPersistenceError("Unable to delete the note.");
      return false;
    }
  }

  return (
    <NotesContext.Provider
      value={{
        notes,
        persistenceError,
        addNote,
        updateNote,
        deleteNote,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

export default NotesProvider;