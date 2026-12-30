export interface Note {
  id: number;
  user_id: number;
  revision: number;
  title: string;
  content: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateNoteInput {
  title: string;
  content: string;
}

export interface UpdateNoteInput {
  revision: number;
  title: string;
  content: string;
}

export interface NotesPagination {
  page: number;
  limit: number;
}

export interface NotesPage {
  notes: Note[];
  pagination: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
}
