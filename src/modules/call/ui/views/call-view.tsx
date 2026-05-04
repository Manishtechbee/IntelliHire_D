"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { authClient } from "@/lib/auth-client";

import dynamic from "next/dynamic";
import { MockCallProvider } from "../components/mock/call-provider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// No top-level dynamic import of ProctoringWrapper to avoid resolution issues for mock interviews
const InterviewView = dynamic<{
  meetingId: string;
  meetingName: string;
  problemIds?: string | null;
  isHost?: boolean;
  participantAdmitted?: boolean;
}>(() => import("../components/interview-view").then(mod => mod.InterviewView), {
  ssr: false,
  loading: () => <LoadingState title="Preparing Proctoring..." description="Securing your interview environment..." />
});

interface Props {
  meetingId: string;
};

export const CallView = ({
  meetingId
}: Props) => {
  const trpc = useTRPC();
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => {
    setHasMounted(true);
  }, []);

  const { data: meeting, isLoading: isMeetingLoading } = useQuery(trpc.meetings.getOne.queryOptions({ id: meetingId }));

  const queryClient = useQueryClient();
  const { data: session, isPending: isSessionPending } = authClient.useSession();


  const joinOptions = useMemo(() => trpc.meetings.join.mutationOptions(), [trpc]);
  const joinMutation = useMutation(joinOptions);

  const admitOptions = useMemo(() => trpc.meetings.admit.mutationOptions(), [trpc]);
  const admitMutation = useMutation(admitOptions);

  const { mutate: join } = joinMutation;
  const isJoinIdle = joinMutation.isIdle;

  // --- SCHEDULING & ROLE CHECK ---
  // A user is a host ONLY if they are logged in AND their ID matches the meeting creator's ID
  const isHost = !!session?.user?.id && meeting?.userId === session.user.id;
  const isScheduledTime = meeting?.scheduledAt ? new Date() >= new Date(meeting.scheduledAt) : true;

  const resetMutation = useMutation(trpc.meetings.update.mutationOptions());
  const resetAdmittance = () => {
    resetMutation.mutate({ id: meetingId, participantAdmitted: false }, {
      onSuccess: () => {
        toast.success("Admittance reset. Refresh candidate window to test waiting room.");
        queryClient.invalidateQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
      }
    });
  };

  console.log("[CallView] ID Comparison:", {
    currentUserId: session?.user?.id,
    meetingCreatorId: meeting?.userId,
    match: session?.user?.id === meeting?.userId,
    userEmail: session?.user?.email,
    meetingCreatorEmail: meeting?.userId // meeting doesn't have creator email, but we have userId
  });

  console.log("[CallView] Auth Check:", {
    isHost,
    participantAdmitted: meeting?.participantAdmitted,
    meetingType: meeting?.type
  });

  const resetAdmitMutation = useMutation(trpc.meetings.update.mutationOptions());

  useEffect(() => {
    // Only auto-join/mark host joined for interviews if user is host
    if (meeting?.type === "interview" && meeting.userId === session?.user?.id && !meeting.hostJoined && isJoinIdle) {
      join({ id: meetingId }, {
        onSuccess: () => {
          queryClient.invalidateQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
        }
      });
    }
  }, [meetingId, meeting?.type, meeting?.userId, meeting?.hostJoined, session?.user?.id, isJoinIdle, join, queryClient, trpc.meetings]);

  // Polling for status updates (host presence and admittance) if user is a participant
  useEffect(() => {
    if (!meeting || meeting.type !== "interview" || isHost || (meeting.hostJoined && meeting.participantAdmitted)) return;

    const interval = setInterval(() => {
      queryClient.invalidateQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
    }, 3000);

    return () => clearInterval(interval);
  }, [meeting, isHost, meetingId, queryClient, trpc.meetings]);

  if (!hasMounted || isSessionPending || isMeetingLoading) {
    return <LoadingState title="Identifying..." description="Verifying your role in this session..." />;
  }

  if (!meeting) {
    return <ErrorState title="Not found" description="Meeting not found" />;
  }

  if (meeting.status === "completed") {
    return (
      <div className="flex h-screen items-center justify-center">
        <ErrorState
          title="Meeting has ended"
          description="You can no longer join this meeting"
        />
      </div>
    );
  }

  // --- MOCK INTERVIEW LOGIC  ---
  if (meeting.type === "mock") {
    return (
      <MockCallProvider meetingId={meetingId} meetingName={meeting.name} />
    );
  }

  // Recruiters (Hosts) skip scheduling and admittance checks
  if (!isHost && !isScheduledTime) {
    return (
      <ErrorState
        title="Too Early"
        description={`This interview is scheduled for ${new Date(meeting.scheduledAt!).toLocaleString()}. Please join at the scheduled time.`}
      />
    );
  }

  // --- INTERVIEW LOGIC ---

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* DEV DEBUG BAR - Visible only in localhost */}
      {process.env.NODE_ENV === "development" && (
        <div className="bg-zinc-900 text-[10px] text-zinc-500 p-1.5 flex gap-6 justify-center items-center font-mono border-b border-white/5 shrink-0">
          <div className="flex items-center gap-2">
            <span className="opacity-50">ROLE:</span>
            <span className={isHost ? "text-blue-400 font-bold" : "text-green-400 font-bold"}>
              {isHost ? "RECRUITER (HOST)" : "CANDIDATE"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="opacity-50">DB_ADMITTED:</span>
            <span className={meeting.participantAdmitted ? "text-red-400" : "text-zinc-300"}>
              {meeting.participantAdmitted ? "TRUE" : "FALSE"}
            </span>
          </div>
          <button 
            onClick={resetAdmittance}
            className="bg-white/5 hover:bg-white/10 px-2 py-0.5 rounded border border-white/10 text-zinc-300 transition-colors"
          >
            RESET_ADMISSION_STATE
          </button>
        </div>
      )}

      {isHost && !meeting.participantAdmitted && (
        <div className="bg-primary/10 border-b border-primary/20 p-4 flex items-center justify-between animate-in slide-in-from-top">
          <div className="flex items-center gap-3">
            <div className="size-2 rounded-full bg-primary animate-pulse" />
            <p className="text-sm font-bold text-primary">Candidate is waiting for your permission to join.</p>
          </div>
          <Button
            size="sm"
            onClick={() => {
              admitMutation.mutate({ id: meetingId }, {
                onSuccess: () => {
                  toast.success("Candidate admitted to the session.");
                  // Invalidate AND refetch to ensure immediate transition
                  queryClient.invalidateQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
                  queryClient.refetchQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
                },
                onError: (err) => {
                  toast.error("Failed to admit candidate", {
                    description: err.message
                  });
                }
              });
            }}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={admitMutation.isPending}
          >
            {admitMutation.isPending ? "Admitting..." : "Admit Candidate"}
          </Button>
        </div>
      )}
      <InterviewView
        meetingId={meetingId}
        meetingName={meeting.name}
        problemIds={meeting.problemIds || (meeting as unknown as Record<string, string>).problem_id}
        isHost={isHost}
        participantAdmitted={meeting.participantAdmitted}
      />
    </div>
  );
};
