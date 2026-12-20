import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import type { ReactElement, ReactNode } from "react";

import { NotesContext } from "./NotesContext";
import { useAuth } from "../hooks/useAuth";
import * as notesApi from "../api/notes.api";
import { ApiError, getErrorMessage } from "../api/client";
import type { Note } from "../types/note";

type Pending = { title: string; content: string; key: string };
const pendingByAccount = new Map<string, Pending>();

interface NotesProviderProps {
  children: ReactNode;
}

function NotesProvider({
  children,
}: Readonly<NotesProviderProps>): ReactElement {
  const { user, sessionId, expireSession } = useAuth();
  const authId = user?.auth_id ?? "";

  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [isMutating, setIsMutating] = useState(false);
  const [hasPendingCreation, setHasPendingCreation] =
    useState(() => pendingByAccount.has(authId));

  const active = useRef(false);
  const busy = useRef(false);
  const loading = useRef(true);

  const creationAttempt = useRef<{
    title: string;
    content: string;
    key: string;
  } | null>(pendingByAccount.get(authId) ?? null);

  useEffect(() => {
    active.current = true;

    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loading.current = true;

    async function loadNotes(): Promise<void> {
      try {
        const result = await notesApi.getNotes(
          authId,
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

        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 409)
        ) {
          expireSession(authId, sessionId ?? "");
        } else {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          loading.current = false;
          setIsLoading(false);
        }
      }
    }

    void loadNotes();

    return () => controller.abort();
  }, [attempt, authId, sessionId, expireSession]);

  const refreshNotes = useCallback((): void => {
    if (busy.current || loading.current) {
      return;
    }

    loading.current = true;
    setIsLoading(true);
    setLoadError(null);
    setAttempt((previous) => previous + 1);
  }, []);

  const mutate = useCallback(async (
    operation: () => Promise<void>
  ): Promise<boolean> => {
    if (
      !active.current ||
      busy.current ||
      loading.current
    ) {
      throw new Error(
        "Another notes operation is in progress."
      );
    }

    busy.current = true;
    setIsMutating(true);

    try {
      await operation();
      return active.current;
    } catch (error: unknown) {
      if (
        active.current &&
        error instanceof ApiError &&
        (
          error.status === 401 ||
          (
            error.status === 409 &&
            error.message.startsWith(
              "The active account has changed."
            )
          )
        )
      ) {
        expireSession(authId, sessionId ?? "");
      }

      throw error;
    } finally {
      busy.current = false;

      if (active.current) {
        setIsMutating(false);
      }
    }
  }, [authId, sessionId, expireSession]);

  const addNote = useCallback(async (
    title: string,
    content: string
  ): Promise<boolean> => {
    return mutate(async () => {
      const previous = creationAttempt.current;

      if (
        previous &&
        (
          previous.title !== title ||
          previous.content !== content
        )
      ) {
        throw new Error(
          "A previous save is unresolved. Retry with the original title and content."
        );
      }

      const pending = previous ?? {
        title,
        content,
        key: crypto.randomUUID(),
      };

      creationAttempt.current = pending;
      pendingByAccount.set(authId, pending);
      setHasPendingCreation(true);

      try {
        const note = await notesApi.createNote(
          authId,
          title,
          content,
          pending.key
        );

        creationAttempt.current = null;
        pendingByAccount.delete(authId);
        if (active.current) {
          setHasPendingCreation(false);
        }

        if (active.current) {
          setNotes((items) => [
            note,
            ...items.filter(
              (item) => item.id !== note.id
            ),
          ]);
        }
      } catch (error: unknown) {
        if (
          error instanceof ApiError &&
          (
            [400, 410, 413, 415, 422].includes(error.status) ||
            (error.status === 409 &&
              ["Maximum of 100 notes per account reached.", "Account creation history limit reached."].includes(error.message))
          )
        ) {
          creationAttempt.current = null;
        pendingByAccount.delete(authId);

          if (active.current) {
            setHasPendingCreation(false);
          }
        }

        throw error;
      }
    });
  }, [mutate, authId]);

  const retryCreation = useCallback(async (): Promise<boolean> => {
    const pending = creationAttempt.current;

    if (!pending) {
      return false;
    }

    return addNote(pending.title, pending.content);
  }, [addNote]);

  const updateNote = useCallback(async (
    id: string,
    title: string,
    content: string,
    revision: number
  ): Promise<boolean> => {
    return mutate(async () => {
      const note = await notesApi.updateNote(
        authId,
        id,
        title,
        content,
        revision
      );

      if (active.current) {
        setNotes((items) => [
          note,
          ...items.filter((item) => item.id !== id),
        ]);
      }
    });
  }, [mutate, authId]);

  const deleteNote = useCallback(async (
    id: string
  ): Promise<boolean> => {
    return mutate(async () => {
      await notesApi.deleteNote(authId, id);

      if (active.current) {
        setNotes((items) =>
          items.filter((note) => note.id !== id)
        );
      }
    });
  }, [mutate, authId]);

  const value = useMemo(() => ({
        notes,
        isLoading,
        loadError,
        isMutating,
        hasPendingCreation,
        retryCreation,
        refreshNotes,
        addNote,
        updateNote,
        deleteNote,
  }), [notes, isLoading, loadError, isMutating, hasPendingCreation, retryCreation, refreshNotes, addNote, updateNote, deleteNote]);

  return (
    <NotesContext.Provider value={value}>
      {children}
    </NotesContext.Provider>
  );
}

export default NotesProvider;
