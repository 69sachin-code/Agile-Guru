import { useEffect, useRef, useState } from "react";
import { useVapi } from "@/hooks/use-vapi";
import { useSessionHistory } from "@/hooks/use-session-history";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Mic, Square, Loader2, Volume2, User, Activity, History, AlertTriangle, ExternalLink, MicOff } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export default function Home() {
  const { callStatus, isSpeaking, transcripts, micPermission, startCall, stopCall } = useVapi();
  const { sessions } = useSessionHistory();
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const [inIframe] = useState(() => isInIframe());

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [transcripts]);

  const toggleCall = () => {
    if (callStatus === "active" || callStatus === "connecting") {
      stopCall();
    } else {
      startCall();
    }
  };

  const currentUrl = window.location.href;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary selection:text-primary-foreground">
      <header className="container mx-auto px-4 pt-6 max-w-6xl flex justify-end">
        <Link href="/history">
          <Button
            variant="outline"
            size="sm"
            data-testid="button-view-history"
            className="gap-2 text-muted-foreground border-border hover:text-foreground hover:border-primary/40"
          >
            <History className="w-4 h-4" />
            Session History
            {sessions.length > 0 && (
              <span className="ml-1 bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 font-medium leading-none">
                {sessions.length}
              </span>
            )}
          </Button>
        </Link>
      </header>

      {/* Iframe / microphone warning banner */}
      {inIframe && (
        <div className="container mx-auto px-4 max-w-6xl mt-4">
          <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-medium">Microphone access is blocked in this preview.</span>
              {" "}To use the voice agent, open the app directly in your browser.{" "}
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-open-new-tab"
                className="inline-flex items-center gap-1 underline underline-offset-2 font-medium hover:text-yellow-300 transition-colors"
              >
                Open in new tab <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {micPermission === "denied" && !inIframe && (
        <div className="container mx-auto px-4 max-w-6xl mt-4">
          <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            <MicOff className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              <span className="font-medium">Microphone access denied.</span>{" "}
              Please allow microphone access in your browser address bar, then refresh the page.
            </span>
          </div>
        </div>
      )}

      <main className="flex-1 container mx-auto px-4 py-8 md:py-12 flex flex-col md:flex-row gap-8 lg:gap-16 max-w-6xl">

        {/* Left Column: Visuals & Controls */}
        <div className="flex-1 flex flex-col justify-center items-center md:items-start text-center md:text-left space-y-12">

          <div className="space-y-4 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/50 border border-secondary-border text-xs font-medium tracking-wide uppercase text-muted-foreground mb-4">
              <Activity className="w-3.5 h-3.5 text-primary" />
              <span>Voice AI Integration</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
              Sachin's <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">Agile Guru</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Your elite Agile coaching session. Discuss Scrum, Kanban, SAFe, and team dynamics with a world-class AI expert.
            </p>
          </div>

          {/* The Orb */}
          <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center mx-auto md:mx-0 my-8">
            {callStatus === "active" && (
              <>
                <div className="absolute inset-0 rounded-full bg-primary/20 animate-pulse-ring" />
                <div className="absolute inset-4 rounded-full bg-primary/30 animate-pulse-ring" style={{ animationDelay: "0.5s" }} />
              </>
            )}

            <div
              className={cn(
                "relative z-10 w-40 h-40 md:w-48 md:h-48 rounded-full flex items-center justify-center transition-all duration-700",
                callStatus === "idle" && "bg-secondary border-2 border-secondary-border",
                callStatus === "connecting" && "bg-secondary border-2 border-primary/50 animate-pulse",
                callStatus === "active" && !isSpeaking && "bg-primary/20 border-2 border-primary animate-breathe",
                callStatus === "active" && isSpeaking && "bg-primary/40 border-2 border-primary animate-glow"
              )}
            >
              <div className={cn(
                "w-24 h-24 rounded-full blur-2xl transition-all duration-500",
                callStatus === "idle" ? "bg-transparent" : "bg-primary/50",
                isSpeaking && "bg-primary"
              )} />
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center md:items-start space-y-6 w-full max-w-md">
            <Button
              size="lg"
              onClick={toggleCall}
              disabled={callStatus === "connecting" || callStatus === "ending" || micPermission === "denied"}
              data-testid="button-toggle-call"
              className={cn(
                "w-full sm:w-auto min-w-48 h-16 rounded-full text-lg font-medium transition-all",
                callStatus === "active"
                  ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-[0_0_20px_hsl(var(--destructive)/0.3)]"
                  : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.3)]"
              )}
            >
              {callStatus === "idle" && (
                <><Mic className="w-5 h-5 mr-3" /> Start Session</>
              )}
              {callStatus === "connecting" && (
                <><Loader2 className="w-5 h-5 mr-3 animate-spin" /> Connecting...</>
              )}
              {callStatus === "active" && (
                <><Square className="w-5 h-5 mr-3" /> End Session</>
              )}
              {callStatus === "ending" && (
                <><Loader2 className="w-5 h-5 mr-3 animate-spin" /> Disconnecting...</>
              )}
            </Button>

            <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono" data-testid="status-call">
              <span className="relative flex h-2 w-2">
                {(callStatus === "active" || callStatus === "connecting") && (
                  <span className={cn(
                    "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                    callStatus === "active" ? "bg-primary" : "bg-yellow-500"
                  )}></span>
                )}
                <span className={cn(
                  "relative inline-flex rounded-full h-2 w-2",
                  callStatus === "active" ? "bg-primary" : callStatus === "connecting" ? "bg-yellow-500" : "bg-muted-foreground"
                )}></span>
              </span>
              {callStatus === "idle" && "Status: Disconnected"}
              {callStatus === "connecting" && "Status: Connecting to Guru..."}
              {callStatus === "active" && (isSpeaking ? "Status: Guru is speaking" : "Status: Listening...")}
              {callStatus === "ending" && "Status: Ending session..."}
            </div>
          </div>

        </div>

        {/* Right Column: Transcript */}
        <div className="flex-1 flex flex-col h-[500px] md:h-auto max-h-[800px] pt-8 md:pt-0">
          <Card className="flex-1 flex flex-col border-border bg-card/50 backdrop-blur-sm overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-primary" />
                Live Transcript
              </h2>
              <span className="text-xs text-muted-foreground font-mono">
                {transcripts.length} entries
              </span>
            </div>

            <ScrollArea className="flex-1 p-6">
              <div className="space-y-6">
                {transcripts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 opacity-50 py-20">
                    <Mic className="w-12 h-12" />
                    <p>Your conversation transcript will appear here.</p>
                  </div>
                ) : (
                  transcripts.map((entry) => (
                    <div
                      key={entry.id}
                      data-testid={`transcript-entry-${entry.id}`}
                      className={cn(
                        "flex flex-col max-w-[85%]",
                        entry.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1.5 px-1">
                        {entry.role === "user" ? (
                          <>
                            <span className="text-xs font-medium text-muted-foreground">You</span>
                            <User className="w-3.5 h-3.5 text-muted-foreground" />
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-primary" />
                            <span className="text-xs font-medium text-primary">Guru</span>
                          </>
                        )}
                      </div>
                      <div
                        className={cn(
                          "px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                          entry.role === "user"
                            ? "bg-primary text-primary-foreground rounded-tr-sm"
                            : "bg-secondary text-secondary-foreground border border-border rounded-tl-sm"
                        )}
                      >
                        {entry.text}
                      </div>
                    </div>
                  ))
                )}
                {callStatus === "active" && !isSpeaking && (
                  <div className="flex flex-col max-w-[85%] ml-auto items-end animate-pulse opacity-50">
                    <div className="px-4 py-3 rounded-2xl bg-primary/20 text-primary-foreground rounded-tr-sm border border-primary/30">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
                {isSpeaking && (
                  <div className="flex flex-col max-w-[85%] mr-auto items-start animate-pulse opacity-50">
                    <div className="px-4 py-3 rounded-2xl bg-secondary text-secondary-foreground rounded-tl-sm border border-border">
                      <div className="flex gap-1 items-center h-4">
                        <span className="w-1 bg-primary animate-pulse-ring h-full" />
                        <span className="w-1 bg-primary animate-pulse-ring h-2/3" style={{ animationDelay: "100ms" }} />
                        <span className="w-1 bg-primary animate-pulse-ring h-full" style={{ animationDelay: "200ms" }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>
            </ScrollArea>
          </Card>
        </div>

      </main>
    </div>
  );
}
