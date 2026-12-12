import { useState } from "react";
import type { ReactElement, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import RichTextEditor from "../components/RichTextEditor";
import { useNotes } from "../hooks/useNotes";
import type { Note } from "../types/note";
import "../styles/editor.css";

function NoteEditor(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { notes, addNote, updateNote } = useNotes();

  const existingNote: Note | undefined = notes.find(
    (note: Note) => note.id === id
  );

  const [title, setTitle] = useState<string>(
    existingNote?.title ?? ""
  );

  const [content, setContent] = useState<string>(
    existingNote?.content ?? ""
  );

  const [error, setError] = useState<string>("");

  const isEditing: boolean = Boolean(id);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Please enter a note title.");
      return;
    }

    const plainText: string =
      new DOMParser()
        .parseFromString(content, "text/html")
        .body.textContent?.trim() ?? "";

    if (!plainText) {
      setError("Please enter some note content.");
      return;
    }

    if (id) {
      updateNote(id, title.trim(), content);
    } else {
      addNote(title.trim(), content);
    }

    navigate("/dashboard");
  }

  if (isEditing && !existingNote) {
    return (
      <main className="editor-container">
        <h1>Note not found</h1>
        <Link to="/dashboard">Back to Dashboard</Link>
      </main>
    );
  }

  return (
    <main className="editor-container">
      <Link to="/dashboard" className="back-link">
        ← Back to Dashboard
      </Link>

      <section className="editor-card">
        <h1>{isEditing ? "Edit Note" : "Create Note"}</h1>

        <form onSubmit={handleSubmit}>
          <div className="editor-field">
            <label htmlFor="title">Title</label>

            <input
              id="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter note title"
              maxLength={150}
              required
            />
          </div>

          <div className="editor-field">
            <span className="editor-label">Content</span>

            <RichTextEditor
              content={content}
              onChange={setContent}
            />
          </div>

          {error && (
            <p className="editor-error" role="alert">
              {error}
            </p>
          )}

          <div className="editor-actions">
            <Link to="/dashboard" className="cancel-button">
              Cancel
            </Link>

            <button type="submit" className="save-button">
              {isEditing ? "Save Changes" : "Save Note"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default NoteEditor;