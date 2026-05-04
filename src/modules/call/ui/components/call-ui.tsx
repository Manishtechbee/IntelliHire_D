"use client";

import { useEffect, useState, useCallback } from "react";
import { useCall, CallingState, StreamTheme, useCallStateHooks, StreamVideoParticipant } from "@stream-io/video-react-sdk";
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

export const CallUI = ({ meetingId, meetingName, isHost, autoJoin, sharedStream, chatClient, channel, onJoined, participantAdmitted: admittedProp }: Props & { participantAdmitted?: boolean }) => {
  const trpc = useTRPC();
  const call = useCall();
  const [show, setShow] = useState<"lobby" | "waiting" | "call" | "ended">("lobby");

  const { useParticipants } = useCallStateHooks();
  const participants = useParticipants();
  
  const { data: meeting } = useQuery(trpc.meetings.getOne.queryOptions({ id: meetingId }));
  const participantAdmitted = meeting?.participantAdmitted ?? admittedProp ?? false;
  
  // Real-time host presence check: Is the meeting creator currently in the call?
  const hostJoined = participants.some((p: StreamVideoParticipant) => p.userId === meeting?.userId);

  console.log("[CallUI] Live Presence Check:", { 
    show, 
    isHost, 
    isHostPresentInCall: hostJoined, 
    dbAdmitted: participantAdmitted 
  });

  const completeMutation = useMutation(trpc.meetings.complete.mutationOptions());

  const handleJoin = useCallback(async () => {
    if (!call) return;

    if (call.state.callingState === CallingState.IDLE) {
      // 1. Release proctoring stream if it exists to avoid hardware collision
      if (sharedStream) {
        console.log("[CallUI] Releasing proctoring stream for call join...");
        sharedStream.getTracks().forEach(track => track.stop());
      }
      
      // 2. Enable devices
      console.log("[CallUI] Enabling camera and microphone...");
      await Promise.all([
        call.camera.enable().catch((e) => console.error("[CallUI] Camera failed:", e)),
        call.microphone.enable().catch((e) => console.error("[CallUI] Mic failed:", e))
      ]);

      try {
        await call.join();
        console.log("[CallUI] Successfully joined call");
        
        // 3. Auto-start recording for hosts (Interviews only)
        if (isHost) {
          console.log("[CallUI] Host joined, starting recording...");
          await call.startRecording().catch(e => console.warn("[CallUI] Auto-recording failed:", e));
        }
      } catch (err) {
        console.error("[CallUI] Join failed:", err);
      }
    }

    // Determine state after join
    if (!isHost) {
      if (!hostJoined || !participantAdmitted) {
        setShow("waiting");
      } else {
        setShow("call");
        onJoined?.(); 
      }
    } else {
      setShow("call");
      onJoined?.();
    }
  }, [call, sharedStream, participantAdmitted, hostJoined, isHost, onJoined]);

  // Switch from waiting room to call automatically when both conditions are met
  useEffect(() => {
    if (show === "waiting" && participantAdmitted && hostJoined) {
      setShow("call");
      onJoined?.();
    }
  }, [show, participantAdmitted, hostJoined, onJoined]);

  // Auto-join logic (primarily for candidates after admission)
  useEffect(() => {
    if (autoJoin && show === "lobby" && call) {
      handleJoin();
    }
  }, [autoJoin, show, call, handleJoin]);

  const handleLeave = async () => {
    if (!call) return;

    try {
      // 1. Explicitly stop recording before leaving
      if (isHost) {
        console.log("[CallUI] Host leaving, stopping recording...");
        await call.stopRecording().catch(e => console.warn("[CallUI] Stop recording failed:", e));
      }
      
      // 2. End the call session
      await call.endCall();
      console.log("[CallUI] Call ended successfully");
    } catch (err) {
      console.error("[CallUI] Error during leave:", err);
    }

    // 3. Mark in DB and switch UI
    completeMutation.mutate({ id: meetingId });
    setShow("ended");
  };

  return (
    <StreamTheme className="h-full">
      {show === "lobby" && <CallLobby isHost={isHost} onJoin={handleJoin} />}
      {show === "waiting" && <WaitingRoom meetingName={meetingName} hostJoined={hostJoined} />}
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
