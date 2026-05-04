"use client";

import { LoaderIcon } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { generateAvatarUri } from "@/lib/avatar";

import { CallConnect } from "./call-connect";

interface Props {
  meetingId: string;
  meetingName: string;
  isHost?: boolean;
  autoJoin?: boolean;
  sharedStream?: MediaStream | null;
  participantAdmitted?: boolean;
  onJoined?: () => void;
};

export const CallProvider = ({ meetingId, meetingName, isHost = false, autoJoin = false, sharedStream, onJoined, participantAdmitted }: Props) => {
  const { data, isPending } = authClient.useSession();

  if (!data || isPending) {
    return (
      <div className="flex h-screen items-center justify-center bg-radial from-sidebar-accent to-sidebar">
        <LoaderIcon className="size-6 animate-spin text-white" />
      </div>
    );
  }

  return (
    <CallConnect
      meetingId={meetingId}
      meetingName={meetingName}
      isHost={isHost}
      autoJoin={autoJoin}
      sharedStream={sharedStream}
      userId={data.user.id}
      userName={data.user.name}
      participantAdmitted={participantAdmitted}
      userImage={
        data.user.image ??
        generateAvatarUri({ seed: data.user.name, variant: "initials" })
      }
      onJoined={onJoined}
    />
  );
};
