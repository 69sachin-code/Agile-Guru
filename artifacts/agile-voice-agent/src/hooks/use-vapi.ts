import { useState, useEffect, useRef, useCallback } from "react";
import Vapi from "@vapi-ai/web";
import { useToast } from "@/hooks/use-toast";
import { useSessionHistory } from "@/hooks/use-session-history";

export type CallStatus = "idle" | "connecting" | "active" | "ending";
export type TranscriptRole = "user" | "assistant";
export interface TranscriptEntry {
  id: string;
  role: TranscriptRole;
  text: string;
  isFinal: boolean;
  timestamp: number;
}

function extractErrorMessage(error: any): string {
  if (!error) return "Unknown error";
  if (typeof error === "string") return error;
  if (error?.error?.message) return error.error.message;
  if (error?.message) return error.message;
  if (error?.error && typeof error.error === "string") return error.error;
  if (error?.stage) return `Failed at stage: ${error.stage}`;
  return JSON.stringify(error);
}

export function useVapi() {
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [micPermission, setMicPermission] = useState<"unknown" | "granted" | "denied">("unknown");
  const vapiRef = useRef<Vapi | null>(null);
  const sessionStartRef = useRef<number>(0);
  const transcriptsRef = useRef<TranscriptEntry[]>([]);
  const { toast } = useToast();
  const { saveSession } = useSessionHistory();

  useEffect(() => {
    transcriptsRef.current = transcripts;
  }, [transcripts]);

  useEffect(() => {
    const publicKey = import.meta.env.VITE_VAPI_PUBLIC_KEY;
    if (!publicKey) {
      console.error("VITE_VAPI_PUBLIC_KEY is not set.");
      return;
    }

    const vapi = new Vapi(publicKey);
    vapiRef.current = vapi;

    vapi.on("call-start", () => {
      sessionStartRef.current = Date.now();
      setCallStatus("active");
    });

    vapi.on("call-end", () => {
      const endTime = Date.now();
      saveSession(sessionStartRef.current, endTime, transcriptsRef.current);
      setCallStatus("idle");
      setIsSpeaking(false);
      setTranscripts([]);
    });

    vapi.on("speech-start", () => {
      setIsSpeaking(true);
    });

    vapi.on("speech-end", () => {
      setIsSpeaking(false);
    });

    vapi.on("message", (message: any) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        setTranscripts((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).substring(7),
            role: message.role as TranscriptRole,
            text: message.transcript,
            isFinal: true,
            timestamp: Date.now(),
          },
        ]);
      }
    });

    vapi.on("error", (error: any) => {
      console.error("VAPI Error:", error);
      setCallStatus("idle");
      setIsSpeaking(false);
      const msg = extractErrorMessage(error);
      toast({
        title: "Connection Error",
        description: msg.length < 120 ? msg : "Could not connect to the coach. Please try again.",
        variant: "destructive",
      });
    });

    vapi.on("call-start-failed", (event: any) => {
      console.error("VAPI call-start-failed:", event);
      setCallStatus("idle");
      setIsSpeaking(false);
      const msg = event?.error ?? `Failed at: ${event?.stage ?? "unknown stage"}`;
      toast({
        title: "Session Failed to Start",
        description: msg.length < 120 ? msg : "Could not start the session. Check your microphone permissions and try again.",
        variant: "destructive",
      });
    });

    return () => {
      if (vapiRef.current) {
        vapiRef.current.stop();
        vapiRef.current = null;
      }
    };
  }, [toast, saveSession]);

  const requestMicPermission = useCallback(async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission("granted");
      return true;
    } catch (err: any) {
      console.error("Microphone permission denied:", err);
      setMicPermission("denied");
      const isDenied = err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError";
      toast({
        title: "Microphone Access Required",
        description: isDenied
          ? "Microphone permission was denied. Please allow microphone access in your browser settings and try again."
          : "Could not access your microphone. Please check that it is connected and not in use by another app.",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  const startCall = useCallback(async () => {
    const assistantId = import.meta.env.VITE_VAPI_ASSISTANT_ID;
    if (!assistantId) {
      toast({
        title: "Configuration Error",
        description: "Assistant ID is missing.",
        variant: "destructive",
      });
      return;
    }

    if (!vapiRef.current) {
      toast({
        title: "Error",
        description: "Voice client not initialized. Please refresh the page.",
        variant: "destructive",
      });
      return;
    }

    setCallStatus("connecting");

    const hasMic = await requestMicPermission();
    if (!hasMic) {
      setCallStatus("idle");
      return;
    }

    setTranscripts([]);

    try {
      await vapiRef.current.start(assistantId);
    } catch (error: any) {
      console.error("Failed to start call:", error);
      setCallStatus("idle");
      const msg = extractErrorMessage(error);
      toast({
        title: "Failed to Connect",
        description: msg.length < 120 ? msg : "There was an error connecting to the voice coach.",
        variant: "destructive",
      });
    }
  }, [toast, requestMicPermission]);

  const stopCall = useCallback(async () => {
    if (vapiRef.current && callStatus !== "idle") {
      setCallStatus("ending");
      try {
        await vapiRef.current.stop();
      } catch (error) {
        console.error("Failed to stop call:", error);
      } finally {
        setCallStatus("idle");
        setIsSpeaking(false);
      }
    }
  }, [callStatus]);

  return {
    callStatus,
    isSpeaking,
    transcripts,
    micPermission,
    startCall,
    stopCall,
  };
}
