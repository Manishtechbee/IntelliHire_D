"use client";

import dynamic from "next/dynamic";
import { InterviewSession } from "./interview-session";

const ProctoringWrapper = dynamic(() => import("./proctoring-wrapper").then(mod => mod.ProctoringWrapper), {
  ssr: false,
});

interface Props {
  meetingId: string;
  meetingName: string;
  problemIds?: string | null;
  isHost?: boolean;
}

export const InterviewView = ({ meetingId, meetingName, problemIds, isHost }: Props) => {
  const content = (
    <InterviewSession 
      meetingId={meetingId} 
      meetingName={meetingName} 
      problemIds={problemIds} 
    />
  );

  if (isHost) {
    return (
      <div className="flex flex-col h-screen overflow-hidden">
        {content}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <ProctoringWrapper durationMinutes={30}>
        {content}
      </ProctoringWrapper>
    </div>
  );
};
