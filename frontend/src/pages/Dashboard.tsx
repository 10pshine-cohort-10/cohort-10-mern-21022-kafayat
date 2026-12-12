import { useState } from "react";
import type { ReactElement } from "react";
import { Link, useNavigate } from "react-router-dom";

import NoteCard from "../components/NoteCard";
import { useNotes } from "../hooks/useNotes";
import type { Note } from "../types/note";
import "../styles/dashboard.css";

function Dashboard(): ReactElement {
  const { notes, deleteNote, persistenceError } = useNotes();

  const [pendingDeleteId, setPendingDeleteId] =
    useState<string | null>(null);

  const [isDeleting, setIsDeleting] =
    useState<boolean>(false);

  const navigate = useNavigate();

  async function performDelete(id: string): Promise<void> {
    setIsDeleting(true);

    try {
      const success: boolean = await deleteNote(id);

      if (success) {
        setPendingDeleteId(null);
      } else {
        setPendingDeleteId(id);
      }
    } catch (error: unknown) {
      console.error("Failed to delete note:", error);
      setPendingDeleteId(id);
    } finally {
      setIsDeleting(false);
    }
  }

  function handleDelete(id: string): void {
    if (isDeleting) {
      return;
    }

    const confirmed: boolean = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (confirmed) {
      void performDelete(id);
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

          <Link to="/notes/new" className="new-note-button">
            + New Note
          </Link>
        </div>

        {(persistenceError || pendingDeleteId !== null) && (
          <div className="form-error" role="alert">
            <p>
              {persistenceError ??
                "Unable to delete the note. Please try again."}
            </p>

            {pendingDeleteId !== null && (
              <button
                type="button"
                className="delete-button"
                disabled={isDeleting}
                onClick={() =>
                  void performDelete(pendingDeleteId)
                }
              >
                {isDeleting ? "Deleting..." : "Retry deletion"}
              </button>
            )}
          </div>
        )}

        {notes.length === 0 ? (
          <div className="empty-state">
            <h2>No notes yet</h2>
            <p>Create your first note to get started.</p>

            <Link to="/notes/new" className="new-note-button">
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
        )}
      </section>
    </main>
  );
}

export default Dashboard;