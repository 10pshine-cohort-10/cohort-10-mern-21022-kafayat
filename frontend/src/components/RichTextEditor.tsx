import { useEffect } from "react";
import type { ReactElement } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}

function RichTextEditor({
  content,
  onChange,
  invalid = false,
  describedBy,
  disabled = false,
}: Readonly<RichTextEditorProps>): ReactElement {
  const editor = useEditor({
    extensions: [StarterKit],
    content,
    editable: !disabled,
    onUpdate: ({ editor }): void => {
      onChange(editor.getHTML());
    },
  });

  useEffect((): void => {
    if (!editor || editor.isDestroyed) {
      return;
    }

    const attributes: Record<string, string> = {
      "aria-label": "Note content",
      role: "textbox",
      "aria-multiline": "true",
      "aria-required": "true",
      "aria-invalid": String(invalid),
      "aria-readonly": String(disabled),
    };

    if (describedBy) {
      attributes["aria-describedby"] = describedBy;
    }

    editor.setOptions({
      editorProps: { attributes },
    });
  }, [editor, invalid, describedBy, disabled]);

  useEffect((): void => {
    if (!editor || editor.isDestroyed) {
      return;
    }

    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  if (!editor) {
    return <p>Loading editor...</p>;
  }

  return (
    <div className="rich-text-editor">
      <div className="editor-toolbar">
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleBold().run()
          }
        >
          Bold
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleItalic().run()
          }
        >
          Italic
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleStrike().run()
          }
        >
          Strike
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        >
          H1
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          H2
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleBulletList().run()
          }
        >
          Bullet List
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().toggleOrderedList().run()
          }
        >
          Numbered List
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().undo().run()
          }
        >
          Undo
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().redo().run()
          }
        >
          Redo
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}

export default RichTextEditor;
