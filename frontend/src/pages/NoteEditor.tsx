import { useState } from "react";
import type { ReactElement, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import RichTextEditor from "../components/RichTextEditor";
import { useNotes } from "../hooks/useNotes";
import { getErrorMessage } from "../api/client";

import type { Note } from "../types/note";
import "../styles/editor.css";

interface EditorErrors {
  title?: string;
  content?: string;
}

interface EditorFormProps {
  existingNote?: Note;
}

function EditorForm({
  existingNote,
}: EditorFormProps): ReactElement {
  const navigate = useNavigate();
  const { addNote, updateNote } = useNotes();

  const [title, setTitle] = useState(
    existingNote?.title ?? ""
  );

  const [content, setContent] = useState(
    existingNote?.content ?? ""
  );

  const [errors, setErrors] = useState<EditorErrors>({});
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isEditing = Boolean(existingNote);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    const validationErrors: EditorErrors = {};

    if (!title.trim()) {
      validationErrors.title = "Please enter a note title.";
    } else if (title.trim().length > 255) {
      validationErrors.title =
        "Title cannot exceed 255 characters.";
    } else if (title.includes("\u0000")) {
      validationErrors.title =
        "Title contains an invalid character.";
    }

    const plainText =
      new DOMParser()
        .parseFromString(content, "text/html")
        .body.textContent?.trim() ?? "";

    if (!plainText) {
      validationErrors.content =
        "Please enter some note content.";
    } else if (content.length > 100000) {
      validationErrors.content =
        "Content cannot exceed 100,000 characters.";
    } else if (content.includes("\u0000")) {
      validationErrors.content =
        "Content contains an invalid character.";
    }

    setErrors(validationErrors);
    setSaveError("");

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSaving(true);

    try {
      const success = existingNote
        ? await updateNote(
            existingNote.id,
            title.trim(),
            content
          )
        : await addNote(title.trim(), content);

      if (!success) {
        throw new Error(
          "Your changes could not be saved. Please retry."
        );
      }

      navigate("/dashboard");
    } catch (error: unknown) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="editor-container">
      <Link
        to="/dashboard"
        className="back-link"
        aria-disabled={isSaving}
        onClick={(event) => {
          if (isSaving) {
            event.preventDefault();
          }
        }}
      >
        ← Back to Dashboard
      </Link>

      <section className="editor-card">
        <h1>{isEditing ? "Edit Note" : "Create Note"}</h1>

        <form
          noValidate
          aria-busy={isSaving}
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="editor-field">
            <label htmlFor="title">Title</label>

            <input
              id="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter note title"
              maxLength={255}
              required
              disabled={isSaving}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? "title-error" : undefined
              }
            />

            {errors.title && (
              <p
                id="title-error"
                className="editor-error"
                role="alert"
              >
                {errors.title}
              </p>
            )}
          </div>

          <div className="editor-field">
            <span className="editor-label">Content</span>

            <RichTextEditor
              content={content}
              onChange={setContent}
              disabled={isSaving}
              invalid={Boolean(errors.content)}
              describedBy={
                errors.content ? "content-error" : undefined
              }
            />

            {errors.content && (
              <p
                id="content-error"
                className="editor-error"
                role="alert"
              >
                {errors.content}
              </p>
            )}
          </div>

          {saveError && (
            <p className="editor-error" role="alert">
              {saveError}
            </p>
          )}

          <div className="editor-actions">
            <Link
              to="/dashboard"
              className="cancel-button"
              aria-disabled={isSaving}
              onClick={(event) => {
                if (isSaving) {
                  event.preventDefault();
                }
              }}
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="save-button"
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : saveError
                  ? "Retry Save"
                  : isEditing
                    ? "Save Changes"
                    : "Save Note"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

function NoteEditor(): ReactElement {
  const { id } = useParams<{ id: string }>();

  const {
    notes,
    isLoading,
    loadError,
    refreshNotes,
  } = useNotes();

  if (isLoading) {
    return (
      <main className="editor-container">
        <p role="status">Loading notes...</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="editor-container">
        <p className="editor-error" role="alert">
          {loadError}
        </p>

        <button
          type="button"
          className="save-button"
          onClick={refreshNotes}
        >
          Retry loading
        </button>

        <Link to="/dashboard">Back to Dashboard</Link>
      </main>
    );
  }

  const existingNote = notes.find(
    (note) => note.id === id
  );

  if (id && !existingNote) {
    return (
      <main className="editor-container">
        <h1>Note not found</h1>
        <Link to="/dashboard">Back to Dashboard</Link>
      </main>
    );
  }

  return (
    <EditorForm
      key={id ?? "new-note"}
      existingNote={existingNote}
    />
  );
}

export default NoteEditor;