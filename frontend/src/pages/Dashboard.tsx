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

  const [pendingDeleteId, setPendingDeleteId] =
    useState<string | null>(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [creationError, setCreationError] = useState("");

  const actionsDisabled =
    isMutating || isDeleting || isLoggingOut;

  const navigate = useNavigate();

  async function performDelete(id: string): Promise<void> {
    if (actionsDisabled) {
      return;
    }

    setIsDeleting(true);
    setDeleteError("");

    try {
      const success = await deleteNote(id);

      if (!success) {
        throw new Error("Unable to delete the note.");
      }

      setPendingDeleteId(null);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 404) {
        setPendingDeleteId(null);
        refreshNotes();
        setDeleteError("This note no longer exists.");
      } else {
        setPendingDeleteId(id);
        setDeleteError(getErrorMessage(error));
      }
    } finally {
      setIsDeleting(false);
    }
  }

  function handleDelete(id: string): void {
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
      void performDelete(id);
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
      void navigate("/login", { replace: true });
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

      <section
        className="dashboard-container"
        aria-busy={isLoading || isDeleting || isLoggingOut}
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
              {isMutating ? "Saving..." : "Retry original save"}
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
          <output>Loading your notes...</output>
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

            {pendingDeleteId !== null && !loadError && (
              <button
                type="button"
                className="delete-button"
                disabled={actionsDisabled || isLoading}
                onClick={() =>
                  void performDelete(pendingDeleteId)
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
