import { useState } from "react";
import type { ReactElement, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import RichTextEditor from "../components/RichTextEditor";
import { useNotes } from "../hooks/useNotes";
import type { Note } from "../types/note";
import "../styles/editor.css";

interface EditorErrors {
  title?: string;
  content?: string;
}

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

  const [errors, setErrors] =
    useState<EditorErrors>({});

  const [saveError, setSaveError] =
    useState<string>("");

  const [isSaving, setIsSaving] =
    useState<boolean>(false);

  const isEditing: boolean = Boolean(id);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    const validationErrors: EditorErrors = {};

    if (!title.trim()) {
      validationErrors.title =
        "Please enter a note title.";
    }

    const plainText: string =
      new DOMParser()
        .parseFromString(content, "text/html")
        .body.textContent?.trim() ?? "";

    if (!plainText) {
      validationErrors.content =
        "Please enter some note content.";
    }

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSaving(true);

    try {
      const success: boolean = id
        ? await updateNote(id, title.trim(), content)
        : await addNote(title.trim(), content);

      if (success) {
        setSaveError("");
        navigate("/dashboard");
      } else {
        setSaveError(
          "Your changes have not been saved. Please retry."
        );
      }
    } catch (error: unknown) {
      console.error("Failed to save note:", error);

      setSaveError(
        "Your changes have not been saved. Please retry."
      );
    } finally {
      setIsSaving(false);
    }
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
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder="Enter note title"
              maxLength={150}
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
                errors.content
                  ? "content-error"
                  : undefined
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

export default NoteEditor;