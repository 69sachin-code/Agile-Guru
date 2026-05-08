import { useState } from "react";
import { useSessionHistory, type Session } from "@/hooks/use-session-history";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Trash2, Clock, MessageSquare, ChevronDown, ChevronUp, User, Volume2, Calendar } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

function SessionCard({ session, onDelete }: { session: Session; onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const preview = session.transcripts[0]?.text ?? "No transcript available";

  return (
    <Card className="border-border bg-card/60 backdrop-blur-sm overflow-hidden transition-all duration-200 hover:border-primary/30">
      <CardHeader className="px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatDate(session.startTime)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTime(session.startTime)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="text-xs gap-1">
                <Clock className="w-3 h-3" />
                {formatDuration(session.duration)}
              </Badge>
              <Badge variant="secondary" className="text-xs gap-1">
                <MessageSquare className="w-3 h-3" />
                {session.messageCount} {session.messageCount === 1 ? "message" : "messages"}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              data-testid={`button-expand-${session.id}`}
              onClick={() => setExpanded((v) => !v)}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  data-testid={`button-delete-${session.id}`}
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this session?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove the session from {formatDate(session.startTime)} at {formatTime(session.startTime)}. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(session.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {!expanded && (
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1 italic">
            "{preview}"
          </p>
        )}
      </CardHeader>

      {expanded && (
        <CardContent className="px-5 pb-5 pt-0">
          <div className="border-t border-border pt-4">
            <ScrollArea className="max-h-80">
              <div className="space-y-4 pr-2">
                {session.transcripts.map((entry) => (
                  <div
                    key={entry.id}
                    data-testid={`transcript-entry-${entry.id}`}
                    className={cn(
                      "flex flex-col max-w-[85%]",
                      entry.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                    )}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      {entry.role === "user" ? (
                        <>
                          <span className="text-xs font-medium text-muted-foreground">You</span>
                          <User className="w-3 h-3 text-muted-foreground" />
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-primary" />
                          <span className="text-xs font-medium text-primary">Guru</span>
                        </>
                      )}
                    </div>
                    <div
                      className={cn(
                        "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                        entry.role === "user"
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-secondary text-secondary-foreground border border-border rounded-tl-sm"
                      )}
                    >
                      {entry.text}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function History() {
  const { sessions, deleteSession, clearAll } = useSessionHistory();

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="container mx-auto px-4 py-8 max-w-3xl">

        <div className="flex items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button
                variant="ghost"
                size="sm"
                data-testid="button-back-home"
                className="gap-2 text-muted-foreground hover:text-foreground -ml-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Session History</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {sessions.length === 0
                  ? "No sessions yet"
                  : `${sessions.length} coaching ${sessions.length === 1 ? "session" : "sessions"} saved`}
              </p>
            </div>
          </div>

          {sessions.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="button-clear-all"
                  className="gap-2 text-muted-foreground border-border hover:text-destructive hover:border-destructive shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear all
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear all sessions?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete all {sessions.length} saved coaching sessions. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={clearAll}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Clear all
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center">
              <MessageSquare className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium text-muted-foreground">No sessions recorded yet</p>
            <p className="text-sm text-muted-foreground/70 max-w-sm">
              Start a coaching session with Sachin's Agile Guru and it will be automatically saved here when it ends.
            </p>
            <Link href="/">
              <Button data-testid="button-start-first-session" className="mt-2">Start your first session</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <SessionCard key={session.id} session={session} onDelete={deleteSession} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
