import { DEFAULT_SCHOOL_SETTINGS, EMPTY_STUDENT_DRAFT } from '../data/defaults';
import type { SchoolSettings, StudentDraft } from '../types/rapor';

const SETTINGS_KEY = 'raportkth_school_settings_v1';
const DRAFT_FALLBACK_KEY = 'raportkth_student_draft_v1';
const DB_NAME = 'raportkth_db';
const STORE_NAME = 'drafts';
const DRAFT_KEY = 'current';

export function loadSchoolSettings(): SchoolSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SCHOOL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SchoolSettings>;
    return { ...DEFAULT_SCHOOL_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SCHOOL_SETTINGS };
  }
}

export function saveSchoolSettings(settings: SchoolSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function mergeDraft(parsed: Partial<StudentDraft> | null | undefined): StudentDraft {
  if (!parsed) return structuredClone(EMPTY_STUDENT_DRAFT);
  return {
    ...structuredClone(EMPTY_STUDENT_DRAFT),
    ...parsed,
    narasi: {
      ...EMPTY_STUDENT_DRAFT.narasi,
      ...(parsed.narasi ?? {}),
    },
    fotos: {
      ...EMPTY_STUDENT_DRAFT.fotos,
      ...(parsed.fotos ?? {}),
    },
  };
}

export async function loadStudentDraft(): Promise<StudentDraft> {
  try {
    const db = await openDraftDb();
    const data = await new Promise<StudentDraft | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(DRAFT_KEY);
      req.onsuccess = () => resolve(req.result as StudentDraft | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (data) return mergeDraft(data);
  } catch {
    // Fall back to localStorage below
  }

  try {
    const raw = localStorage.getItem(DRAFT_FALLBACK_KEY);
    if (raw) return mergeDraft(JSON.parse(raw) as Partial<StudentDraft>);
  } catch {
    // Ignore
  }
  return structuredClone(EMPTY_STUDENT_DRAFT);
}

export async function saveStudentDraft(draft: StudentDraft): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(draft, DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return;
  } catch {
    // Fall back to localStorage (text only if quota exceeded)
  }

  try {
    localStorage.setItem(DRAFT_FALLBACK_KEY, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export async function clearStudentDraft(): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(DRAFT_FALLBACK_KEY);
  } catch {
    // Ignore
  }
}
