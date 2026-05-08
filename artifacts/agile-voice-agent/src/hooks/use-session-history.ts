import { useState, useCallback } from "react";
import type { TranscriptEntry } from "@/hooks/use-vapi";

export interface Session {
  id: string;
  startTime: number;
  endTime: number;
  duration: number;
  transcripts: TranscriptEntry[];
  messageCount: number;
}

const STORAGE_KEY = "agile-guru-sessions";
const MAX_SESSIONS = 50;

function loadSessions(): Session[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Session[];
  } catch {
    return [];
  }
}

function persistSessions(sessions: Session[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
  }
}

export function useSessionHistory() {
  const [sessions, setSessions] = useState<Session[]>(() => loadSessions());

  const saveSession = useCallback(
    (startTime: number, endTime: number, transcripts: TranscriptEntry[]) => {
      if (transcripts.length === 0) return;
      const session: Session = {
        id: `session-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        startTime,
        endTime,
        duration: Math.round((endTime - startTime) / 1000),
        transcripts,
        messageCount: transcripts.length,
      };
      setSessions((prev) => {
        const updated = [session, ...prev].slice(0, MAX_SESSIONS);
        persistSessions(updated);
        return updated;
      });
    },
    []
  );

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      persistSessions(updated);
      return updated;
    });
  }, []);

  const clearAll = useCallback(() => {
    setSessions([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { sessions, saveSession, deleteSession, clearAll };
}
