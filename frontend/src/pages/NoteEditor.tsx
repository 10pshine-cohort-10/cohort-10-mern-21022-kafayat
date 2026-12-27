import { useState, useEffect } from "react";
import type { ReactElement, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import RichTextEditor from "../components/RichTextEditor";
import { useNotes } from "../hooks/useNotes";
import { ApiError, getErrorMessage } from "../api/client";

import { useAuth } from "../hooks/useAuth";
import { getNote } from "../api/notes.api";

import type { Note } from "../types/note";
import "../styles/editor.css";

import { drafts } from "../utils/noteDrafts";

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
  const { user } = useAuth();
  const draftKey = `${user?.auth_id}:${existingNote?.id ?? "new"}`;
  const [initial] = useState(() => drafts.get(draftKey));
  const [revision] = useState(initial?.revision ?? existingNote?.revision ?? 0);
  const {
    addNote,
    updateNote,
    isMutating,
    hasPendingCreation,
    retryCreation,
  } = useNotes();

  const [title, setTitle] = useState(
    initial?.title ?? existingNote?.title ?? ""
  );

  const [content, setContent] = useState(
    initial?.content ?? existingNote?.content ?? ""
  );

  const [errors, setErrors] = useState<EditorErrors>({});
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isEditing = Boolean(existingNote);
  const isBusy = isSaving || isMutating;
  const creationPending = !isEditing && hasPendingCreation;

  async function handleRetryCreation(): Promise<void> {
    if (isBusy) {
      return;
    }

    setIsSaving(true);
    setSaveError("");

    try {
      const success = await retryCreation();

      if (!success) {
        throw new Error("Unable to recover the previous save.");
      }

      navigate("/dashboard");
    } catch (error: unknown) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isBusy || creationPending) {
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
            content,
            revision
          )
        : await addNote(title.trim(), content);

      if (!success) {
        throw new Error(
          "Your changes could not be saved. Please retry."
        );
      }

      if (existingNote) drafts.delete(draftKey);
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
        aria-disabled={isBusy}
        onClick={(event) => {
          if (isBusy) {
            event.preventDefault();
          }
        }}
      >
        Back to Dashboard
      </Link>

      <section className="editor-card">
        <h1>{isEditing ? "Edit Note" : "Create Note"}</h1>
        {initial && <p role="status">Recovered unsaved draft.</p>}
        {existingNote && revision !== existingNote.revision && (
          <p role="alert">This draft is based on an older revision. Copy your changes before discarding the draft to load the latest version.</p>
        )}
        {existingNote && <button type="button" disabled={isBusy} onClick={() => {
          if (window.confirm("Discard unsaved changes and return to dashboard?")) {
            drafts.delete(draftKey);
            navigate("/dashboard");
          }
        }}>Discard draft and return</button>}


        <p role="status" aria-live="polite">{isBusy ? "Saving note..." : ""}</p>

        <form
          noValidate
          aria-busy={isBusy}
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="editor-field">
            <label htmlFor="title">Title</label>

            <input
              id="title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                drafts.set(draftKey, { title: event.target.value, content, revision });
              }}
              placeholder="Enter note title"
              maxLength={255}
              required
              disabled={isBusy || creationPending}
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
              onChange={(value) => {
                setContent(value);
                drafts.set(draftKey, { title, content: value, revision });
              }}
              disabled={isBusy || creationPending}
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

          {creationPending && (
            <div className="editor-error" role="alert">
              <p>
                A previous creation is unresolved.
                Retry the original save to avoid duplicates.
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleRetryCreation()}
              >
                Retry original save
              </button>
            </div>
          )}

          {saveError && (
            <p className="editor-error" role="alert">
              {saveError}
            </p>
          )}

          <div className="editor-actions">
            <Link
              to="/dashboard"
              className="cancel-button"
              aria-disabled={isBusy}
              onClick={(event) => {
                if (isBusy) {
                  event.preventDefault();
                }
              }}
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="save-button"
              disabled={isBusy || creationPending}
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
  const { user, sessionId, expireSession } = useAuth();
  const { isLoading, loadError, refreshNotes } = useNotes();
  const authId = user?.auth_id ?? "";
  const [result, setResult] = useState<{ id: string; note?: Note; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    void getNote(authId, id, controller.signal).then((note) => {
      if (!controller.signal.aborted) setResult({ id, note });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && (error.status === 401 || (error.status === 409 && error.message.startsWith("The active account has changed.")))) {
        expireSession(authId, sessionId ?? "");
      } else {
        setResult({ id, error: getErrorMessage(error) });
      }
    });
    return () => controller.abort();
  }, [id, authId, sessionId, expireSession, attempt]);
  if (isLoading || (id && result?.id !== id)) return <main className="editor-container"><p role="status">Loading note...</p></main>;
  const error = loadError || (id ? result?.error : undefined);
  if (error) return <main className="editor-container"><p role="alert">{error}</p><button type="button" onClick={() => { setResult(null); setAttempt(n => n + 1); refreshNotes(); }}>Retry loading</button><Link to="/dashboard">Back to Dashboard</Link></main>;
  return <EditorForm key={id ?? "new-note"} existingNote={id ? result?.note : undefined} />;
}

export default NoteEditor;
