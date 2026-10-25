export type StudyArtifactKind = 'answer' | 'note';
export type StudyArtifact = {
  id: string; kind: StudyArtifactKind; title: string; content: string; createdAt: number;
};
export type StudyNotebook = { pinnedContext: string; artifacts: StudyArtifact[] };

const MAX_ITEMS = 50;
const MAX_CONTENT = 20_000;
const MAX_CONTEXT = 600;
export const STUDY_CONTEXT_LIMIT = MAX_CONTEXT;
export const emptyStudyNotebook = (): StudyNotebook => ({ pinnedContext: '', artifacts: [] });
export const studyStorageKey = (clerkUserId: string) => 'dc-study-notebook:v1:' + encodeURIComponent(clerkUserId);

export const validateStudyNotebook = (value: unknown): StudyNotebook => {
  if (!value || typeof value !== 'object') return emptyStudyNotebook();
  const raw = value as Record<string, unknown>;
  const pinnedContext = typeof raw.pinnedContext === 'string' ? raw.pinnedContext.slice(0, MAX_CONTEXT) : '';
  const artifacts = Array.isArray(raw.artifacts) ? raw.artifacts.filter((item): item is StudyArtifact => {
    if (!item || typeof item !== 'object') return false;
    const v = item as Record<string, unknown>;
    return typeof v.id === 'string' && v.id.length <= 100
      && (v.kind === 'note' || v.kind === 'answer')
      && typeof v.title === 'string' && typeof v.content === 'string'
      && typeof v.createdAt === 'number' && Number.isFinite(v.createdAt);
  }).slice(0, MAX_ITEMS).map(item => ({
    id: item.id, kind: item.kind, title: item.title.slice(0, 120),
    content: item.content.slice(0, MAX_CONTENT), createdAt: item.createdAt,
  })) : [];
  return { pinnedContext, artifacts };
};

export const readStudyNotebook = (storage: Pick<Storage, 'getItem'>, clerkUserId: string): StudyNotebook => {
  if (!clerkUserId) return emptyStudyNotebook();
  try {
    const value = storage.getItem(studyStorageKey(clerkUserId));
    return value ? validateStudyNotebook(JSON.parse(value)) : emptyStudyNotebook();
  } catch { return emptyStudyNotebook(); }
};
export const writeStudyNotebook = (storage: Pick<Storage, 'setItem'>, clerkUserId: string, notebook: StudyNotebook): boolean => {
  if (!clerkUserId) return false;
  try {
    storage.setItem(studyStorageKey(clerkUserId), JSON.stringify(validateStudyNotebook(notebook)));
    return true;
  } catch { return false; }
};
export const addStudyArtifact = (notebook: StudyNotebook, artifact: StudyArtifact): StudyNotebook =>
  validateStudyNotebook({ ...notebook, artifacts: [artifact, ...notebook.artifacts.filter(item => item.id !== artifact.id)] });
export const studyPromptWithContext = (prompt: string, pinnedContext: string): string =>
  pinnedContext.trim()
    ? '[Pinned study context — user provided]\n' + pinnedContext.trim().slice(0, MAX_CONTEXT)
      + '\n[End pinned context]\n\n' + prompt.trim()
    : prompt.trim();
export const makeStudyActionPrompt = (action: 'simplify' | 'summarize' | 'quiz' | 'notes' | 'practice' | 'followup', text: string): string => {
  const instructions: Record<typeof action, string> = {
    simplify: 'Explain the following answer more simply, using clear examples:',
    summarize: 'Summarize the following answer into concise key takeaways:',
    quiz: 'Act as a viva examiner. Quiz me on the following answer one question at a time. Start with question 1, wait for my reply, then provide feedback and ask the next question. Do not reveal the answer key upfront:',
    notes: 'Turn the following answer into structured study notes with headings, bullets, key terms and a brief recap:',
    practice: 'Create practical exercises with progressively harder questions based on this answer:',
    followup: 'Go one level deeper on the most important concept in this answer and give an example:',
  };
  return instructions[action] + '\n\n' + text.trim().slice(0, 2100);
};

/** Keep study conversations under server history limits (3k/message, 16k total). */
export const compactStudyHistory = <T extends { role: 'user' | 'model'; text: string }>(messages: T[]) =>
  messages.slice(-8).map(item => ({ role: item.role, text: item.text.trim().slice(0, 1800).trim() }))
    .filter(item => item.text.length > 0);
