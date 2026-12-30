import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import type { Note } from "../types/note";

interface NoteCardProps {
  note: Note;
  disabled?: boolean;
  onDelete: (id: string, revision: number) => void;
}

function extractPlainText(content: string): string {
  const document: Document = new DOMParser()
    .parseFromString(content, "text/html");

  document.body
    .querySelectorAll("br")
    .forEach((element: Element): void => {
      element.replaceWith(" ");
    });

  document.body
    .querySelectorAll(
      "p, div, li, h1, h2, h3, h4, h5, h6, blockquote, pre"
    )
    .forEach((element: Element): void => {
      element.append(" ");
    });

  return (document.body.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function NoteCard({
  note,
  onDelete,
  disabled = false,
}: NoteCardProps): ReactElement {
  const plainText: string = extractPlainText(note.content);

  return (
    <article className="note-card">
      <h2 className="note-title">{note.title}</h2>

      <p className="note-content">{plainText}</p>

      <div className="note-footer">
        <time dateTime={note.updatedAt}>
          {new Date(note.updatedAt).toLocaleDateString()}
        </time>

        <div className="note-actions">
          <Link
            to={`/notes/${note.id}/edit`}
            className="edit-button"
            aria-disabled={disabled}
            tabIndex={disabled ? -1 : undefined}
            onClick={(event) => {
              if (disabled) {
                event.preventDefault();
              }
            }}
          >
            Edit
          </Link>

          <button
            type="button"
            className="delete-button"
            disabled={disabled}
            onClick={() => onDelete(note.id, note.revision)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default NoteCard;
