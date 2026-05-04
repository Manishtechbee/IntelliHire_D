"use client";

import { useEffect, useState, useCallback } from "react";
import { useCall, CallingState, StreamTheme } from "@stream-io/video-react-sdk";
import { StreamChat, Channel as StreamChannel } from "stream-chat";
import { useQuery, useMutation } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { CallLobby } from "./call-lobby";
import { CallActive } from "./call-active";
import { CallEnded } from "./call-ended";
import { WaitingRoom } from "./waiting-room";

interface Props {
  meetingId: string;
  meetingName: string;
  isHost: boolean;
  autoJoin: boolean;
  sharedStream?: MediaStream | null;
  chatClient: StreamChat;
  channel: StreamChannel;
  onJoined?: () => void;
};

export const CallUI = ({ meetingId, meetingName, isHost, autoJoin, sharedStream, chatClient, channel, onJoined }: Props) => {
  const trpc = useTRPC();
  const call = useCall();
  const [show, setShow] = useState<"lobby" | "waiting" | "call" | "ended">("lobby");

  const { data: meeting } = useQuery(trpc.meetings.getOne.queryOptions({ id: meetingId }));
  const participantAdmitted = meeting?.participantAdmitted ?? false;

  const completeMutation = useMutation(trpc.meetings.complete.mutationOptions());

  const handleJoin = useCallback(async () => {
    if (!call) return;

    // 1. Only join if we are IDLE to prevent multiple join attempts
    if (call.state.callingState === CallingState.IDLE) {
      // 2. If we have a shared stream (from proctoring), we don't need to enable camera here
      // as it would cause a hardware lockup (NotReadableError).
      if (!sharedStream) {
        call.camera.enable().catch((e) => console.warn("[CallUI] Camera enablement deferred:", e));
      }
      
      call.microphone.enable().catch((e) => console.warn("[CallUI] Microphone enablement deferred:", e));

      try {
        await call.join();
      } catch (err) {
        console.error("[CallUI] Join failed:", err);
      }
    }

    if (!participantAdmitted && !isHost) {
      setShow("waiting");
    } else {
      setShow("call");
    }
    onJoined?.();
  }, [call, sharedStream, participantAdmitted, isHost, onJoined]);

  // Switch from waiting room to call automatically when admitted
  useEffect(() => {
    if (show === "waiting" && participantAdmitted) {
      setShow("call");
    }
  }, [show, participantAdmitted]);

  // Auto-join logic (primarily for candidates after admission)
  useEffect(() => {
    if (autoJoin && show === "lobby" && call) {
      handleJoin();
    }
  }, [autoJoin, show, call, handleJoin]);

  const handleLeave = () => {
    if (!call) return;

    call.endCall();
    completeMutation.mutate({ id: meetingId });
    setShow("ended");
  };

  return (
    <StreamTheme className="h-full">
      {show === "lobby" && <CallLobby isHost={isHost} onJoin={handleJoin} />}
      {show === "waiting" && <WaitingRoom meetingName={meetingName} />}
      {show === "call" && (
        <CallActive 
          onLeave={handleLeave} 
          meetingName={meetingName} 
          chatClient={chatClient}
          channel={channel}
        />
      )}
      {show === "ended" && <CallEnded />}
    </StreamTheme>
  )
};
