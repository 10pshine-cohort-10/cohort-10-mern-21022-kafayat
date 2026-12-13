import { useState, useEffect } from "react";
import type { ReactElement, ReactNode } from "react";

import { NotesContext } from "./NotesContext";
import { mockNotes } from "../data/mockNotes";
import type { Note } from "../types/note";

interface NotesProviderProps {
  children: ReactNode;
}

interface StorageState {
  notes: Note[];
  error: string | null;
  canReset: boolean;
}

type NotesOperation = (notes: Note[]) => Note[];

const STORAGE_KEY: string = "notes-app-demo-notes";
const LOCK_NAME: string = "notes-app-storage-lock";

class InvalidNotesError extends Error {
  constructor() {
    super("Stored notes contain invalid data.");
    this.name = "InvalidNotesError";
  }
}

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

  let parsedNotes: unknown;

  try {
    parsedNotes = JSON.parse(savedNotes);
  } catch {
    throw new InvalidNotesError();
  }

  if (
    !Array.isArray(parsedNotes) ||
    !parsedNotes.every(isNote)
  ) {
    throw new InvalidNotesError();
  }

  return parsedNotes;
}

function loadStorageState(): StorageState {
  try {
    return {
      notes: readNotes(),
      error: null,
      canReset: false,
    };
  } catch (error: unknown) {
    console.error("Failed to load notes:", error);

    const isInvalid: boolean =
      error instanceof InvalidNotesError;

    return {
      notes: [],
      error: isInvalid
        ? "Stored notes are invalid. Reset storage to recover."
        : "Unable to access notes storage.",
      canReset: isInvalid,
    };
  }
}

function NotesProvider({
  children,
}: NotesProviderProps): ReactElement {
  const [storageState, setStorageState] =
    useState<StorageState>(loadStorageState);

  const [persistenceError, setPersistenceError] =
    useState<string | null>(null);

  useEffect(() => {
    function synchronizeNotes(): void {
      const latestState: StorageState =
        loadStorageState();

      setStorageState((previousState: StorageState) =>
        latestState.error
          ? {
              ...latestState,
              notes: previousState.notes,
            }
          : latestState
      );
    }

    function handleStorage(event: StorageEvent): void {
      if (
        event.key !== STORAGE_KEY &&
        event.key !== null
      ) {
        return;
      }

      synchronizeNotes();
    }

    window.addEventListener("storage", handleStorage);

    synchronizeNotes();

    return (): void => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  function reportStorageError(error: unknown): void {
    if (error instanceof InvalidNotesError) {
      setStorageState((previousState: StorageState) => ({
        ...previousState,
        error:
          "Stored notes are invalid. Reset storage to recover.",
        canReset: true,
      }));
    }
  }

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

          setStorageState({
            notes: updatedNotes,
            error: null,
            canReset: false,
          });
        }
      );

      setPersistenceError(null);
      return true;
    } catch (error: unknown) {
      console.error("Failed to persist notes:", error);

      reportStorageError(error);

      setPersistenceError(
        "Changes could not be saved. Please try again."
      );

      return false;
    }
  }

  async function resetStorage(): Promise<boolean> {
    try {
      if (!navigator.locks) {
        throw new Error(
          "Safe storage locking is unavailable."
        );
      }

      await navigator.locks.request(
        LOCK_NAME,
        (): void => {
          let recoveredNotes: Note[];

          try {
            recoveredNotes = readNotes();
          } catch (error: unknown) {
            if (!(error instanceof InvalidNotesError)) {
              throw error;
            }

            localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify([])
            );

            recoveredNotes = [];
          }

          setStorageState({
            notes: recoveredNotes,
            error: null,
            canReset: false,
          });
        }
      );

      return true;
    } catch (error: unknown) {
      console.error("Failed to reset storage:", error);

      setPersistenceError(
        "Unable to reset notes storage. Please try again."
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
    return persistChange(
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
                updatedAt: new Date().toISOString(),
              }
            : note
        );
      }
    );
  }

  async function deleteNote(
    id: string
  ): Promise<boolean> {
    return persistChange(
      (latestNotes: Note[]) =>
        latestNotes.filter(
          (note: Note) => note.id !== id
        )
    );
  }

  return (
    <NotesContext.Provider
      value={{
        notes: storageState.notes,
        storageError: storageState.error,
        canResetStorage: storageState.canReset,
        persistenceError,
        resetStorage,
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