import { useState } from "react";
import type { ReactElement } from "react";
import { Link, useNavigate } from "react-router-dom";

import NoteCard from "../components/NoteCard";
import { useNotes } from "../hooks/useNotes";
import { useAuth } from "../hooks/useAuth";
import { ApiError, getErrorMessage } from "../api/client";

import type { Note } from "../types/note";
import "../styles/dashboard.css";

function Dashboard(): ReactElement {
  const {
    notes,
    deleteNote,
    isLoading,
    loadError,
    refreshNotes,
    isMutating,
    hasPendingCreation,
    retryCreation,
  } = useNotes();

  const { user, logout } = useAuth();

  const [pendingDelete, setPendingDelete] =
    useState<{ id: string; revision: number } | null>(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [creationError, setCreationError] = useState("");

  const actionsDisabled =
    isMutating || isDeleting || isLoggingOut;

  const navigate = useNavigate();

  async function performDelete(id: string, revision: number): Promise<void> {
    if (actionsDisabled) {
      return;
    }

    setIsDeleting(true);
    setDeleteError("");

    try {
      const success = await deleteNote(id, revision);

      if (!success) {
        throw new Error("Unable to delete the note.");
      }

      setPendingDelete(null);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 404) {
        setPendingDelete(null);
        refreshNotes();
        setDeleteError("This note no longer exists.");
      } else if (error instanceof ApiError && error.status === 409 && error.message.startsWith("Note revision conflict.")) {
        setPendingDelete(null);
        refreshNotes();
        setDeleteError("This note changed. Review the latest version before deleting again.");
      } else {
        setPendingDelete({ id, revision });
        setDeleteError(getErrorMessage(error));
      }
    } finally {
      setIsDeleting(false);
    }
  }

  function handleDelete(id: string, revision: number): void {
    if (
      actionsDisabled ||
      isLoading ||
      loadError
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (confirmed) {
      void performDelete(id, revision);
    }
  }

  async function handleRetryCreation(): Promise<void> {
    if (actionsDisabled || isLoading || loadError) {
      return;
    }

    setCreationError("");

    try {
      const success = await retryCreation();

      if (!success) {
        throw new Error("No pending creation was recovered.");
      }
    } catch (error: unknown) {
      setCreationError(getErrorMessage(error));
    }
  }

  async function handleLogout(): Promise<void> {
    if (actionsDisabled) {
      return;
    }

    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error: unknown) {
      setLogoutError(getErrorMessage(error));
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>Notes App</h1>

        <button
          type="button"
          className="logout-button"
          disabled={actionsDisabled}
          onClick={() => void handleLogout()}
        >
          {isLoggingOut ? "Logging out..." : "Logout"}
        </button>
      </header>

      <p role="status" aria-live="polite">
        {isLoggingOut ? "Logging out..." : isDeleting ? "Deleting note..." : isMutating ? "Saving note..." : ""}
      </p>

      <section
        className="dashboard-container"
        aria-busy={isLoading || actionsDisabled}
      >
        <div className="dashboard-toolbar">
          <div>
            <h2>My Notes</h2>
            <p>Welcome, {user?.name}.</p>
          </div>

          {!loadError && !isLoading && !actionsDisabled && !hasPendingCreation && (
            <Link
              to="/notes/new"
              className="new-note-button"
            >
              + New Note
            </Link>
          )}
        </div>

        {hasPendingCreation && (
          <div className="form-error" role="alert">
            <p>
              A previous note creation is unresolved.
              Retry the original save before creating another note.
            </p>
            <button
              type="button"
              className="new-note-button"
              disabled={
                actionsDisabled || isLoading || Boolean(loadError)
              }
              onClick={() => void handleRetryCreation()}
            >
              Retry original save
            </button>
          </div>
        )}

        {creationError && (
          <p className="form-error" role="alert">
            {creationError}
          </p>
        )}

        {logoutError && (
          <p className="form-error" role="alert">
            {logoutError}
          </p>
        )}

        {isLoading && (
          <p role="status">Loading your notes...</p>
        )}

        {loadError && (
          <div className="form-error" role="alert">
            <p>{loadError}</p>

            <button
              type="button"
              className="new-note-button"
              disabled={actionsDisabled}
              onClick={refreshNotes}
            >
              Retry loading
            </button>
          </div>
        )}

        {deleteError && (
          <div className="form-error" role="alert">
            <p>{deleteError}</p>

            {pendingDelete !== null && !loadError && (
              <button
                type="button"
                className="delete-button"
                disabled={actionsDisabled || isLoading}
                onClick={() =>
                  void performDelete(pendingDelete.id, pendingDelete.revision)
                }
              >
                {isDeleting ? "Deleting..." : "Retry deletion"}
              </button>
            )}
          </div>
        )}

        {!isLoading && !loadError && (
          notes.length === 0 ? (
            <div className="empty-state">
              <h2>No notes yet</h2>
              <p>Create your first note to get started.</p>

              {!actionsDisabled && !hasPendingCreation && (
                <Link
                  to="/notes/new"
                  className="new-note-button"
                >
                  Create Note
                </Link>
              )}
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note: Note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onDelete={handleDelete}
                  disabled={actionsDisabled}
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
