"use client";

import { useState } from "react";
import { StreamTheme, useCall } from "@stream-io/video-react-sdk";
import { useMutation } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { MockCallLobby } from "./call-lobby";
import { MockCallActive } from "./call-active";
import { MockCallEnded } from "./call-ended";

interface Props {
  meetingId: string;
  meetingName: string;
};

export const MockCallUI = ({ meetingId, meetingName }: Props) => {
  const trpc = useTRPC();
  const call = useCall();
  const [show, setShow] = useState<"lobby" | "call" | "ended">("lobby");

  const joinMutation = useMutation(trpc.meetings.join.mutationOptions());
  const completeMutation = useMutation(trpc.meetings.complete.mutationOptions());

  const handleJoin = async () => {
    if (!call) return;

    await call.join();
    joinMutation.mutate({ id: meetingId });

    setShow("call");
  };

  const handleLeave = () => {
    if (!call) return;

    call.endCall();
    completeMutation.mutate({ id: meetingId });
    setShow("ended");
  };

  return (
    <StreamTheme className="h-full">
      {show === "lobby" && <MockCallLobby onJoin={handleJoin} />}
      {show === "call" && <MockCallActive onLeave={handleLeave} meetingName={meetingName} />}
      {show === "ended" && <MockCallEnded />}
    </StreamTheme>
  )
};
