"use client";

import dynamic from "next/dynamic";
import { InterviewSession } from "./interview-session";

const ProctoringWrapper = dynamic(() => import("./proctoring-wrapper").then(mod => mod.ProctoringWrapper), {
  ssr: false,
});

import { useEffect, useState } from "react";

interface Props {
  meetingId: string;
  meetingName: string;
  problemIds?: string | null;
  isHost?: boolean;
  participantAdmitted?: boolean;
}

export const InterviewView = ({ meetingId, meetingName, problemIds, isHost, participantAdmitted }: Props) => {
  const [hasMounted, setHasMounted] = useState(false);
  const [sharedStream, setSharedStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const content = (
    <InterviewSession
      meetingId={meetingId}
      meetingName={meetingName}
      problemIds={problemIds}
      isHost={!!isHost}
      participantAdmitted={participantAdmitted}
      sharedStream={sharedStream}
    />
  );

  if (!hasMounted) return null;

  if (isHost) {
    return (
      <div className="flex flex-col h-screen overflow-hidden">
        {content}
      </div>
    );
  }

  // Candidates go through proctoring first
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <ProctoringWrapper
        durationMinutes={30}
        onStreamAcquired={setSharedStream}
      >
        {content}
      </ProctoringWrapper>
    </div>
  );
};
