import { useState } from "react";
import type { ReactElement } from "react";
import { Link, useNavigate } from "react-router-dom";

import NoteCard from "../components/NoteCard";
import { useNotes } from "../hooks/useNotes";
import type { Note } from "../types/note";
import "../styles/dashboard.css";

function Dashboard(): ReactElement {
  const {
    notes,
    deleteNote,
    storageError,
    persistenceError,
    canResetStorage,
    resetStorage,
  } = useNotes();

  const [pendingDeleteId, setPendingDeleteId] =
    useState<string | null>(null);

  const [isDeleting, setIsDeleting] =
    useState<boolean>(false);

  const [isResetting, setIsResetting] =
    useState<boolean>(false);

  const [resetError, setResetError] =
    useState<string | null>(null);

  const navigate = useNavigate();

  async function performDelete(id: string): Promise<void> {
    setIsDeleting(true);

    try {
      const success: boolean = await deleteNote(id);

      setPendingDeleteId(success ? null : id);
    } catch (error: unknown) {
      console.error("Failed to delete note:", error);
      setPendingDeleteId(id);
    } finally {
      setIsDeleting(false);
    }
  }

  function handleDelete(id: string): void {
    if (isDeleting || isResetting || storageError) {
      return;
    }

    const confirmed: boolean = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (confirmed) {
      void performDelete(id);
    }
  }

  async function handleReset(): Promise<void> {
    if (isResetting || isDeleting) {
      return;
    }

    const confirmed: boolean = window.confirm(
      "Reset invalid notes storage? Corrupted stored data will be permanently discarded."
    );

    if (!confirmed) {
      return;
    }

    setIsResetting(true);
    setResetError(null);

    try {
      const success: boolean = await resetStorage();

      if (success) {
        setResetError(null);
      } else {
        setResetError(
          "Unable to reset storage. Please try again."
        );
      }
    } catch (error: unknown) {
      console.error("Failed to reset storage:", error);

      setResetError(
        "Unable to reset storage. Please try again."
      );
    } finally {
      setIsResetting(false);
    }
  }

  function handleLogout(): void {
    navigate("/login", { replace: true });
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>Notes App</h1>

        <button
          type="button"
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <section className="dashboard-container">
        <div className="dashboard-toolbar">
          <div>
            <h2>My Notes</h2>
            <p>Organize your thoughts and ideas.</p>
          </div>

          {!storageError && (
            <Link
              to="/notes/new"
              className="new-note-button"
            >
              + New Note
            </Link>
          )}
        </div>

        {storageError && (
          <div className="form-error" role="alert">
            <p>{storageError}</p>

            {canResetStorage && (
              <button
                type="button"
                className="delete-button"
                disabled={isResetting || isDeleting}
                onClick={() => void handleReset()}
              >
                {isResetting
                  ? "Resetting..."
                  : "Reset Notes Storage"}
              </button>
            )}

            {resetError && <p>{resetError}</p>}
          </div>
        )}

        {(persistenceError || pendingDeleteId !== null) && (
          <div className="form-error" role="alert">
            <p>
              {persistenceError ??
                "Unable to delete the note. Please try again."}
            </p>

            {pendingDeleteId !== null && !storageError && (
              <button
                type="button"
                className="delete-button"
                disabled={isDeleting || isResetting}
                onClick={() =>
                  void performDelete(pendingDeleteId)
                }
              >
                {isDeleting
                  ? "Deleting..."
                  : "Retry deletion"}
              </button>
            )}
          </div>
        )}

        {!storageError && (
          notes.length === 0 ? (
            <div className="empty-state">
              <h2>No notes yet</h2>
              <p>Create your first note to get started.</p>

              <Link
                to="/notes/new"
                className="new-note-button"
              >
                Create Note
              </Link>
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note: Note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )
        )}
      </section>
    </main>
  );
}

export default Dashboard;