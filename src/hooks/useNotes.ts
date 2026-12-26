"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { Note, stripHtml } from "@/lib/types";

const STORAGE_KEY = "marginalia-notes";
const SAVE_DELAY = 600;
const UNDO_TIMEOUT = 7000;

const defaultNotes: Note[] = [
  {
    id: "welcome",
    title: "Welcome to Marginalia",
    body: "This is your space for thinking. A quiet corner where ideas can grow, evolve, and connect.\n\nTry creating a new note with the button below, or press \u2318N. Search your notes with \u2318K.\n\nEvery interaction in this app is animated with spring physics and careful easing \u2014 notice how things move with weight and intention.",
    createdAt: Date.now() - 172800000,
    updatedAt: Date.now() - 172800000,
  },
  {
    id: "notation",
    title: "On the Art of Notation",
    body: "The best notes aren\u2019t transcriptions \u2014 they\u2019re translations. You take a raw thought and give it just enough structure to survive the passage of time.\n\nMarginal notes, or marginalia, were how the greatest thinkers processed ideas. They read, they reacted, they wrote in the margins. This app is built in that spirit.\n\nWrite freely. Edit ruthlessly. Let your ideas breathe.",
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: "spring",
    title: "Spring Physics",
    body: "Notice how elements in this app move. Nothing stops abruptly. Nothing starts from zero.\n\nEvery animation uses spring physics \u2014 slight overshoot, natural settling, like objects with mass. The sidebar slides in with weight. Cards lift with intention. Transitions breathe.\n\nGood animation is invisible. You don\u2019t see it \u2014 you feel it.",
    createdAt: Date.now() - 43200000,
    updatedAt: Date.now() - 43200000,
  },
];

interface PendingDelete {
  note: Note;
  index: number;
}

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null
  );
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      let loaded: Note[] | null = null;

      if (window.electron) {
        loaded = await window.electron.loadNotes();

        // One-time migration from localStorage
        if (!loaded) {
          try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
              loaded = JSON.parse(stored);
              if (loaded) {
                await window.electron.saveNotes(loaded);
                localStorage.removeItem(STORAGE_KEY);
              }
            }
          } catch {
            // Migration failed — fall through to defaults
          }
        }
      } else {
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) loaded = JSON.parse(stored);
        } catch {
          // Corrupt localStorage — fall through to defaults
        }
      }

      if (cancelled) return;

      const result = loaded ?? defaultNotes;
      setNotes(result);
      if (result.length > 0) setSelectedId(result[0].id);
      setIsLoaded(true);
    }

    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    };
  }, []);

  // Reload notes when quick-capture saves externally
  const loadNotes = useCallback(async () => {
    if (!window.electron) return;
    const loaded = await window.electron.loadNotes();
    if (loaded) {
      setNotes(loaded);
    }
  }, []);

  useEffect(() => {
    if (!window.electron?.onNotesChangedExternally) return;
    return window.electron.onNotesChangedExternally(() => {
      loadNotes();
    });
  }, [loadNotes]);

  const persist = useCallback((updated: Note[]) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setIsSaving(true);
    saveTimeoutRef.current = setTimeout(async () => {
      if (window.electron) {
        await window.electron.saveNotes(updated);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
      setIsSaving(false);
    }, SAVE_DELAY);
  }, []);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  const filteredNotes = useMemo(() => {
    const filtered = searchQuery
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            stripHtml(n.body).toLowerCase().includes(searchQuery.toLowerCase())
        )
      : notes;

    const pinned = filtered.filter((n) => n.pinned);
    const unpinned = filtered.filter((n) => !n.pinned);
    return [...pinned, ...unpinned];
  }, [notes, searchQuery]);

  const createNote = useCallback(() => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: "",
      body: "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    let created: Note[] = [];
    setNotes((prev) => {
      created = [newNote, ...prev];
      return created;
    });
    persist(created);
    setSelectedId(newNote.id);
    setSearchQuery("");
  }, [persist]);

  const updateNote = useCallback(
    (id: string, updates: Partial<Pick<Note, "title" | "body">>) => {
      setNotes((prev) => {
        const updated = prev.map((n) =>
          n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n
        );
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const deleteNote = useCallback(
    (id: string) => {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
      setPendingDelete(null);

      let deletedNote: Note | null = null;
      let deletedIdx = -1;
      let remaining: Note[] = [];

      setNotes((prev) => {
        const idx = prev.findIndex((n) => n.id === id);
        if (idx === -1) return prev;

        deletedNote = prev[idx];
        deletedIdx = idx;
        remaining = prev.filter((n) => n.id !== id);
        return remaining;
      });

      if (!deletedNote) return;

      persist(remaining);

      setSelectedId((currentSelectedId) => {
        if (currentSelectedId !== id) return currentSelectedId;
        const newIdx = Math.min(deletedIdx, remaining.length - 1);
        return remaining[newIdx]?.id ?? null;
      });

      setPendingDelete({ note: deletedNote, index: deletedIdx });
      deleteTimerRef.current = setTimeout(() => {
        setPendingDelete(null);
      }, UNDO_TIMEOUT);
    },
    [persist]
  );

  const undoDelete = useCallback(() => {
    if (!pendingDelete) return;
    if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);

    const { note, index } = pendingDelete;
    setNotes((prev) => {
      const clampedIdx = Math.min(index, prev.length);
      const updated = [...prev];
      updated.splice(clampedIdx, 0, note);
      persist(updated);
      return updated;
    });
    setSelectedId(note.id);
    setPendingDelete(null);
  }, [pendingDelete, persist]);

  const dismissDelete = useCallback(() => {
    if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    setPendingDelete(null);
  }, []);

  const togglePin = useCallback(
    (id: string) => {
      setNotes((prev) => {
        const updated = prev.map((n) =>
          n.id === id ? { ...n, pinned: !n.pinned } : n
        );
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const importNotes = useCallback(
    (incoming: Array<{ title: string; body: string }>) => {
      const newNotes: Note[] = incoming.map((n) => ({
        id: crypto.randomUUID(),
        title: n.title,
        body: n.body,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }));
      let imported: Note[] = [];
      setNotes((prev) => {
        imported = [...newNotes, ...prev];
        return imported;
      });
      persist(imported);
      if (newNotes.length > 0) {
        setSelectedId(newNotes[0].id);
      }
      setSearchQuery("");
    },
    [persist]
  );

  const reorderNotes = useCallback(
    (reordered: Note[]) => {
      setNotes(reordered);
      persist(reordered);
    },
    [persist]
  );

  return {
    notes,
    selectedNote,
    selectedId,
    filteredNotes,
    searchQuery,
    isSaving,
    isLoaded,
    pendingDelete,
    selectNote: setSelectedId,
    createNote,
    updateNote,
    deleteNote,
    undoDelete,
    dismissDelete,
    togglePin,
    reorderNotes,
    importNotes,
    setSearchQuery,
  };
}
