"use client";

import { useEffect, Suspense } from "react";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { authClient } from "@/lib/auth-client";

import dynamic from "next/dynamic";
import { CallProvider } from "../components/call-provider";
import { WaitingRoom } from "../components/waiting-room";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// No top-level dynamic import of ProctoringWrapper to avoid resolution issues for mock interviews
const InterviewView = dynamic(() => import("../components/interview-view").then(mod => mod.InterviewView), {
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
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  
  // Use a standard query here to handle conditional logic more easily, 
  // or use suspense for the "original" feel when it's a mock.
  // Using useSuspenseQuery to match original project's stable behavior
  const { data: meeting } = useSuspenseQuery(trpc.meetings.getOne.queryOptions({ id: meetingId }));

  const joinMutation = useMutation(trpc.meetings.join.mutationOptions());
  const admitMutation = useMutation(trpc.meetings.admit.mutationOptions());

  useEffect(() => {
    // Only auto-join/mark host joined for interviews if user is host
    if (meeting?.type === "interview" && meeting.userId === session?.user?.id && !meeting.hostJoined && joinMutation.isIdle) {
      joinMutation.mutate({ id: meetingId });
    }
  }, [meetingId, meeting?.type, meeting?.userId, meeting?.hostJoined, session?.user?.id, joinMutation.isIdle, joinMutation.mutate]);

  // Polling for host joined status if user is a participant (only for interviews)
  useEffect(() => {
    if (!meeting || meeting.type !== "interview" || meeting.userId === session?.user?.id || meeting.hostJoined) return;

    const interval = setInterval(() => {
      queryClient.invalidateQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
    }, 5000);

    return () => clearInterval(interval);
  }, [meeting, session?.user?.id, meetingId, queryClient, trpc.meetings]);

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
      <CallProvider meetingId={meetingId} meetingName={meeting.name} />
    );
  }

  // --- SCHEDULING CHECK ---
  const isHost = meeting.userId === session?.user?.id;
  const isScheduledTime = meeting.scheduledAt ? new Date() >= new Date(meeting.scheduledAt) : true;

  if (!isHost && !isScheduledTime) {
    return (
      <ErrorState 
        title="Too Early" 
        description={`This interview is scheduled for ${new Date(meeting.scheduledAt!).toLocaleString()}. Please join at the scheduled time.`} 
      />
    );
  }

  // --- ADMITTANCE CHECK ---
  // If participant joins before host admits them
  if (!isHost && !meeting.participantAdmitted) {
    return <WaitingRoom meetingName={meeting.name} />;
  }

  // --- INTERVIEW LOGIC ---
  return (
    <div className="flex flex-col h-screen overflow-hidden">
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
                  queryClient.invalidateQueries(trpc.meetings.getOne.queryOptions({ id: meetingId }));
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
        problemIds={(meeting as any).problemIds || (meeting as any).problem_id}
        isHost={isHost}
      />
    </div>
  );
};
