"use client";

import { Loader2Icon, ClockIcon, ShieldCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface WaitingRoomProps {
  meetingName: string;
  hostJoined?: boolean;
}

export const WaitingRoom = ({ meetingName, hostJoined = false }: WaitingRoomProps) => {
  const router = useRouter();

  const title = hostJoined ? "Waiting for Admission" : "Waiting for Host";
  const description = hostJoined 
    ? "The host has joined. Please wait while they review your proctoring status to permit your entry."
    : "The host has not joined the session yet. Please stay on this page; the interview will begin as soon as they arrive.";

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0A0C10] text-white p-6 text-center">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full animate-pulse" />
        <div className="relative bg-[#11141A] border border-white/10 p-8 rounded-full shadow-2xl">
          <Loader2Icon className="size-16 text-primary animate-spin" />
        </div>
      </div>

      <h1 className="text-3xl font-black mb-4 tracking-tight">{title}</h1>
      <p className="text-white/60 max-w-md mb-8 leading-relaxed">
        You have successfully joined the secure session for <span className="text-white font-bold italic">&quot;{meetingName}&quot;</span>.
        {description}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-lg mb-10">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
          <ClockIcon className="size-5 text-blue-400" />
          <div className="text-left">
            <p className="text-xs font-bold text-white/40 uppercase tracking-widest">Status</p>
            <p className="text-sm font-bold">In Waiting Room</p>
          </div>
        </div>
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
          <ShieldCheckIcon className="size-5 text-green-400" />
          <div className="text-left">
            <p className="text-xs font-bold text-white/40 uppercase tracking-widest">Security</p>
            <p className="text-sm font-bold">Encrypted Link</p>
          </div>
        </div>
      </div>

      <Button
        variant="ghost"
        onClick={() => router.push("/interviews")}
        className="text-white/40 hover:text-white hover:bg-white/5"
      >
        Leave Waiting Room
      </Button>

      <div className="mt-12 p-1 px-3 rounded-full bg-white/5 border border-white/10 flex items-center gap-2">
        <div className="size-1.5 rounded-full bg-green-500 animate-pulse" />
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Connection Stable</span>
      </div>
    </div>
  );
};
