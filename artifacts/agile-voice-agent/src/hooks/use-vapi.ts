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

export function useVapi() {
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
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
      toast({
        title: "Connection Error",
        description: "Could not connect to the coach. Please try again.",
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

  const startCall = useCallback(async () => {
    const assistantId = import.meta.env.VITE_VAPI_ASSISTANT_ID;
    if (!assistantId) {
      toast({
        title: "Configuration Error",
        description: "Assistant ID is missing in environment variables.",
        variant: "destructive",
      });
      return;
    }

    if (!vapiRef.current) {
      toast({
        title: "Error",
        description: "Vapi client not initialized.",
        variant: "destructive",
      });
      return;
    }

    try {
      setCallStatus("connecting");
      setTranscripts([]);
      await vapiRef.current.start(assistantId);
    } catch (error) {
      console.error("Failed to start call:", error);
      setCallStatus("idle");
      toast({
        title: "Failed to connect",
        description: "There was an error connecting to the voice coach.",
        variant: "destructive",
      });
    }
  }, [toast]);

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
    startCall,
    stopCall,
  };
}
