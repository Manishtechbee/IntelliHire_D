"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CallControls,
  SpeakerLayout,
  useCall,
  useCallStateHooks,
} from "@stream-io/video-react-sdk";
import { 
  MessageSquareIcon, 
  UsersIcon, 
  XIcon,
  CodeIcon
} from "lucide-react";
import { StreamChat, Channel as StreamChannel } from "stream-chat";
import { 
  Channel, 
  Chat, 
  MessageInput, 
  MessageList, 
  Thread, 
  Window 
} from "stream-chat-react";

interface Props {
  onLeave: () => void;
  meetingName: string;
  chatClient: StreamChat;
  channel: StreamChannel;
};

interface CodeUpdateEvent {
  type: string;
  code: string;
  problemId: string;
  language: string;
}

export const CallActive = ({ onLeave, meetingName, chatClient, channel }: Props) => {
  const call = useCall();
  const { useParticipantCount, useParticipants, useCallCreatedBy } = useCallStateHooks();
  const participantCount = useParticipantCount();
  const participants = useParticipants();
  const createdBy = useCallCreatedBy();
  const [isChatOpen, setIsChatOpen] = useState(true);

  // --- AUTO-LEAVE IF HOST LEAVES ---
  useEffect(() => {
    if (!call || !createdBy || !chatClient.userID) return;

    // Only apply to candidates
    if (chatClient.userID !== createdBy.id) {
      const isHostPresent = participants.some(p => p.userId === createdBy.id);
      
      // If host is not in the call, candidate must leave
      if (!isHostPresent && participants.length > 0) {
        toast.info("Host has left the session. Meeting ended.");
        onLeave();
      }
    }
  }, [participants, createdBy, chatClient.userID, call, onLeave]);

  // --- CAMERA TURN OFF WARNING ---
  const { useCameraState } = useCallStateHooks();
  const cameraState = useCameraState();
  const isCamMuted = cameraState.isMute;

  useEffect(() => {
    if (isCamMuted && chatClient.userID !== createdBy?.id) {
      toast.error("Warning: Camera is turned off. Please keep your camera on during the interview.", {
        id: "cam-muted-warning"
      });
    }
  }, [isCamMuted, chatClient.userID, createdBy?.id]);

  // --- REAL-TIME CODE SYNC LOGIC ---
  useEffect(() => {
    // 1. Listen for code updates from other participants
    const handleChannelEvent = (event: unknown) => {
      const data = event as CodeUpdateEvent;
      if (data.type === "code_update") {
        window.dispatchEvent(new CustomEvent("remote-code-update", { 
          detail: { 
            code: data.code, 
            problemId: data.problemId,
            language: data.language 
          } 
        }));
      }
    };

    // @ts-expect-error - custom event type
    channel.on("code_update", handleChannelEvent);

    // 2. Listen for local code changes to send to others
    const handleLocalCodeChange = (e: Event) => {
      const customEvent = e as CustomEvent<CodeUpdateEvent>;
      channel.sendEvent({
        // @ts-expect-error - custom event type
        type: "code_update",
        code: customEvent.detail.code,
        problemId: customEvent.detail.problemId,
        language: customEvent.detail.language
      });
    };

    window.addEventListener("local-code-change", handleLocalCodeChange);

    return () => {
      // @ts-expect-error - custom event type
      channel.off("code_update", handleChannelEvent);
      window.removeEventListener("local-code-change", handleLocalCodeChange);
    };
  }, [channel]);

  return (
    <div className="flex gap-2 h-full text-white overflow-hidden p-2 bg-[#1e1e1e]">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-[#252526] rounded-lg p-3 flex items-center justify-between mb-2 border border-white/5 relative z-[200]">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
              <CodeIcon className="size-4 text-primary" />
            </div>
            <div>
              <h4 className="text-sm font-semibold truncate max-w-[150px]">
                {meetingName}
              </h4>
              <div className="flex items-center gap-1.5 text-[10px] text-white/40">
                <UsersIcon className="size-3" />
                {participantCount} Active
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium transition-all ${
              isChatOpen 
                ? "bg-primary text-primary-foreground shadow-sm" 
                : "bg-white/5 hover:bg-white/10 text-white/80 border border-white/10"
            }`}
          >
            <MessageSquareIcon className="size-4" />
            <span>{isChatOpen ? "Hide Chat" : "Show Chat"}</span>
          </button>
        </div>

        <div className="flex-1 bg-black/20 rounded-lg overflow-hidden relative border border-white/5">
          <SpeakerLayout />
        </div>

        <div className="mt-2 bg-[#252526] rounded-lg p-1 flex justify-center border border-white/5">
          <CallControls onLeave={onLeave} />
        </div>
      </div>

      {/* CHAT PANEL */}
      {isChatOpen && (
        <div className="w-80 flex flex-col rounded-lg overflow-hidden bg-[#252526] border border-white/5 shadow-xl">
          <div className="p-3 border-b border-white/5 flex items-center justify-between bg-white/5">
            <h3 className="text-xs font-semibold text-white/60">Chat</h3>
            <button onClick={() => setIsChatOpen(false)} className="text-white/40 hover:text-white transition-colors">
              <XIcon className="size-4" />
            </button>
          </div>
          
          <div className="flex-1 overflow-hidden stream-chat-dark text-xs">
            <Chat client={chatClient} theme="str-chat__theme-dark">
              <Channel 
                channel={channel} 
                markReadOnMount={false}
                doMarkReadRequest={() => {}}
              >
                <Window>
                  <MessageList />
                  <MessageInput />
                </Window>
                <Thread />
              </Channel>
            </Chat>
          </div>
        </div>
      )}
    </div>
  );
};
