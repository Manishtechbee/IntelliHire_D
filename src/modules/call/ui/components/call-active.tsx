import { useEffect, useState } from "react";
import {
  CallControls,
  SpeakerLayout,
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

export const CallActive = ({ onLeave, meetingName, chatClient, channel }: Props) => {
  const { useParticipantCount } = useCallStateHooks();
  const participantCount = useParticipantCount();
  const [isChatOpen, setIsChatOpen] = useState(false);

  // --- REAL-TIME CODE SYNC LOGIC ---
  useEffect(() => {
    // 1. Listen for code updates from other participants
    const handleChannelEvent = (event: any) => {
      if (event.type === "code_update") {
        window.dispatchEvent(new CustomEvent("remote-code-update", { 
          detail: { 
            code: event.code, 
            problemId: event.problemId,
            language: event.language 
          } 
        }));
      }
    };

    channel.on("code_update" as any, handleChannelEvent);

    // 2. Listen for local code changes to send to others
    const handleLocalCodeChange = (e: any) => {
      channel.sendEvent({
        type: "code_update",
        code: e.detail.code,
        problemId: e.detail.problemId,
        language: e.detail.language
      } as any);
    };

    window.addEventListener("local-code-change", handleLocalCodeChange);

    return () => {
      channel.off("code_update" as any, handleChannelEvent);
      window.removeEventListener("local-code-change", handleLocalCodeChange);
    };
  }, [channel]);

  return (
    <div className="flex gap-2 h-full text-white overflow-hidden p-2">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-[#101213]/80 backdrop-blur-md rounded-xl p-3 flex items-center justify-between mb-2 border border-white/5">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
              <CodeIcon className="size-4 text-primary" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-widest truncate max-w-[150px]">
                {meetingName}
              </h4>
              <div className="flex items-center gap-1.5 text-[9px] text-white/40 font-bold uppercase">
                <UsersIcon className="size-2.5" />
                {participantCount} Active
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`group relative flex items-center gap-2 px-6 py-2.5 rounded-full font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 overflow-hidden ${
              isChatOpen 
                ? "bg-primary text-primary-foreground shadow-[0_0_30px_rgba(59,130,246,0.6)]" 
                : "bg-white/5 hover:bg-white/10 text-white/80 border border-white/10"
            }`}
          >
            <div className={`absolute inset-0 bg-gradient-to-r from-primary/0 via-white/10 to-primary/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000`} />
            <MessageSquareIcon className={`size-4 ${isChatOpen ? "animate-bounce" : ""}`} />
            <span className="relative z-10">{isChatOpen ? "Hide Discussion" : "Show Chat"}</span>
            {!isChatOpen && (
              <span className="absolute top-2 right-4 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
            )}
          </button>
        </div>

        <div className="flex-1 bg-black/40 rounded-xl overflow-hidden relative border border-white/5">
          <SpeakerLayout />
        </div>

        <div className="mt-2 bg-[#101213] rounded-xl p-1 flex justify-center">
          <CallControls onLeave={onLeave} />
        </div>
      </div>

      {/* CHAT PANEL */}
      {isChatOpen && (
        <div className="w-80 flex flex-col rounded-xl overflow-hidden bg-[#101213] border border-white/5 shadow-2xl">
          <div className="p-3 border-b border-white/5 flex items-center justify-between bg-white/5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">Chat</h3>
            <button onClick={() => setIsChatOpen(false)} className="text-white/40 hover:text-white transition-colors">
              <XIcon className="size-4" />
            </button>
          </div>
          
          <div className="flex-1 overflow-hidden stream-chat-dark text-xs">
            <Chat client={chatClient} theme="str-chat__theme-dark">
              <Channel channel={channel}>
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
