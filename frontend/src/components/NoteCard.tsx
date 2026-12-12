import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import type { Note } from "../types/note";

interface NoteCardProps {
  note: Note;
  onDelete: (id: string) => void;
}

function NoteCard({
  note,
  onDelete,
}: NoteCardProps): ReactElement {
  const plainText: string =
    new DOMParser()
      .parseFromString(note.content, "text/html")
      .body.textContent ?? "";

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
          >
            Edit
          </Link>

          <button
            type="button"
            className="delete-button"
            onClick={() => onDelete(note.id)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default NoteCard;