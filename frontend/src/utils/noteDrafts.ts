export type Draft = { title: string; content: string; revision: number };

export const drafts = new Map<string, Draft>();
