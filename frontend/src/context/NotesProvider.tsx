import { useState, useEffect } from "react";
import type { ReactElement, ReactNode } from "react";

import { NotesContext } from "./NotesContext";
import { useAuth } from "../hooks/useAuth";
import * as notesApi from "../api/notes.api";
import { ApiError, getErrorMessage } from "../api/client";

import type { Note } from "../types/note";

interface NotesProviderProps {
  children: ReactNode;
}

function NotesProvider({
  children,
}: NotesProviderProps): ReactElement {
  const { expireSession } = useAuth();

  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotes(): Promise<void> {
      try {
        const result = await notesApi.getNotes(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setNotes(result);
          setLoadError(null);
        }
      } catch (error: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          expireSession();
        } else {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadNotes();

    return () => controller.abort();
  }, [attempt, expireSession]);

  function refreshNotes(): void {
    setIsLoading(true);
    setLoadError(null);
    setAttempt((previous) => previous + 1);
  }

  function handleMutationError(error: unknown): never {
    if (error instanceof ApiError && error.status === 401) {
      expireSession();
    }

    throw error;
  }

  async function addNote(
    title: string,
    content: string
  ): Promise<boolean> {
    try {
      const note = await notesApi.createNote(title, content);

      setNotes((previous) => [note, ...previous]);

      return true;
    } catch (error: unknown) {
      return handleMutationError(error);
    }
  }

  async function updateNote(
    id: string,
    title: string,
    content: string
  ): Promise<boolean> {
    try {
      const note = await notesApi.updateNote(
        id,
        title,
        content
      );

      setNotes((previous) => [
        note,
        ...previous.filter((item) => item.id !== id),
      ]);

      return true;
    } catch (error: unknown) {
      return handleMutationError(error);
    }
  }

  async function deleteNote(id: string): Promise<boolean> {
    try {
      await notesApi.deleteNote(id);

      setNotes((previous) =>
        previous.filter((note) => note.id !== id)
      );

      return true;
    } catch (error: unknown) {
      return handleMutationError(error);
    }
  }

  return (
    <NotesContext.Provider
      value={{
        notes,
        isLoading,
        loadError,
        refreshNotes,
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