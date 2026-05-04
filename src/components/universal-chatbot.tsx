"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageSquareIcon, 
  XIcon, 
  SendIcon, 
  Volume2Icon, 
  VolumeXIcon,
  BotIcon,
  Loader2Icon,
  Trash2Icon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";

interface Message {
  role: "assistant" | "user";
  content: string;
}

const VoiceWaveform = ({ isSpeaking }: { isSpeaking: boolean }) => {
  return (
    <div className="flex items-center gap-[2px] h-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.div
          key={i}
          animate={isSpeaking ? {
            height: [4, 12, 4],
          } : { height: 4 }}
          transition={{
            repeat: Infinity,
            duration: 0.5,
            delay: i * 0.1,
          }}
          className="w-[2px] bg-primary rounded-full"
        />
      ))}
    </div>
  );
};

export const UniversalChatbot = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  
  const [isOpen, setIsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [botSpeaking, setBotSpeaking] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Disable chatbot during interviews/calls
  const isDisabled = pathname?.includes("/meetings") || pathname?.includes("/call");

  // Load voices for TTS
  useEffect(() => {
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (isMuted || !window.speechSynthesis) return;
    
    window.speechSynthesis.cancel();
    
    const cleanText = text.replace(/NAVIGATE:[\/\w-]+/g, "").trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    const voice = voicesRef.current.find(v => 
      v.name.includes("Google") || v.name.includes("Female") || v.name.includes("Samantha")
    ) || voicesRef.current[0];
    
    if (voice) utterance.voice = voice;

    utterance.onstart = () => setBotSpeaking(true);
    utterance.onend = () => setBotSpeaking(false);
    utterance.onerror = () => setBotSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, [isMuted]);

  // Load messages from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem("intellibot_messages");
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        if (Array.isArray(parsed)) {
          setMessages(parsed);
        }
      } catch (e) {
        console.error("Failed to load messages", e);
      }
    }
  }, []);

  // Save messages to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("intellibot_messages", JSON.stringify(messages));
    }
  }, [messages]);

  // Voice Activation
  useEffect(() => {
    const win = window as unknown as { 
      SpeechRecognition: new () => SpeechRecognition; 
      webkitSpeechRecognition: new () => SpeechRecognition; 
    };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
      if (transcript.includes("activate bot") || transcript.includes("hello bot")) {
        setIsOpen(true);
        speak("I'm here! How can I assist you today?");
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error("Speech recognition already started", e);
    }

    return () => {
      try { recognition.stop(); } catch { }
    };
  }, [speak]);

  // Handle automatic activation and greeting
  useEffect(() => {
    if (session?.user && !sessionStorage.getItem("intellibot_greeted")) {
      const userName = session.user.name || "there";
      const greeting = `Hello ${userName}! I'm IntelliBot. You can say 'Activate Bot' to call me anytime. How can I assist you today?`;
      
      setIsOpen(true);
      setMessages(prev => {
        if (prev.some(m => m.content === greeting)) return prev;
        return [...prev, { role: "assistant", content: greeting }];
      });
      
      setTimeout(() => speak(greeting), 1500);
      sessionStorage.setItem("intellibot_greeted", "true");
    }
  }, [session, speak]);

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (newMuted) {
      window.speechSynthesis.cancel();
      setBotSpeaking(false);
    } else {
      // If unmuting, speak the last message if it was from assistant
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && lastMsg.role === "assistant") {
        speak(lastMsg.content);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    const newMessages: Message[] = [...messages, { role: "user", content: userMessage }];
    setMessages(newMessages);
    setInputValue("");
    const user = session?.user as { role?: string; name?: string | null } | undefined;
    const role = user?.role || "participant";

    try {
      // @ts-expect-error - puter is global
      if (!window.puter) throw new Error("Puter AI missing");

      // @ts-expect-error - puter is global
      const response = await window.puter.ai.chat(
        [
          { role: "system", content: `
            You are IntelliBot, a highly professional AI assistant.
            Help users navigate and answer questions.
            Current user: ${user?.name || 'Guest'} (${role}).
            Available modules: / (Home), ${role === "recruiter" ? "/interviews (Dashboard/Interviews)" : "/meetings (Dashboard/Mock Interviews)"}, /resume-analyzer (Resume Analysis), /code-editor (Coding Lab).
            
            STRICT NAVIGATION RULE:
            - ONLY navigate if the user explicitly asks to go somewhere or see a specific feature.
            - To navigate, start your response with "NAVIGATE:path".
            - Do NOT include "NAVIGATE:" in your regular conversational response if you aren't actually switching pages.
          `},
          ...newMessages.slice(-10)
        ],
        { model: 'gpt-4o-mini' }
      );

      const botContent = response?.message?.content || "I'm here to help!";
      setMessages(prev => [...prev, { role: "assistant", content: botContent }]);
      
      const navigateMatch = botContent.match(/NAVIGATE:([\/\w-]+)/);
      if (navigateMatch && navigateMatch[1]) {
        setIsNavigating(true);
        const path = navigateMatch[1];
        setTimeout(() => {
          router.push(path);
          setTimeout(() => setIsNavigating(false), 2000);
        }, 2000);
      }

      speak(botContent);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: "assistant", content: "AI Brain Error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isDisabled) return null;

  return (
    <>
      {/* Professional Navigation Portal Overlay */}
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000000] bg-zinc-950/90 backdrop-blur-3xl flex flex-col items-center justify-center"
          >
            <div className="relative flex flex-col items-center">
              {/* Cinematic Glow */}
              <motion.div
                animate={{ 
                  scale: [1, 1.5, 1],
                  opacity: [0.3, 0.6, 0.3]
                }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="absolute inset-0 bg-primary/20 blur-[120px] rounded-full"
              />
              
              <div className="relative size-32 mb-12">
                {/* Rotating Rings */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                  className="absolute inset-0 border-t-2 border-primary/40 rounded-full"
                />
                <motion.div
                  animate={{ rotate: -360 }}
                  transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
                  className="absolute inset-4 border-b-2 border-primary/20 rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  >
                    <BotIcon className="size-12 text-primary" />
                  </motion.div>
                </div>
              </div>

              <div className="text-center space-y-4">
                <motion.h2 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-2xl font-bold tracking-tighter text-white"
                >
                  Synthesizing Environment
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="text-[10px] font-black uppercase tracking-[0.5em] text-primary/60"
                >
                  Neural Link Established
                </motion.p>
              </div>

              {/* Progress Bar */}
              <div className="mt-12 w-64 h-[1px] bg-white/5 relative overflow-hidden">
                <motion.div
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-primary to-transparent"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div 
        style={{ 
          position: 'fixed', 
          bottom: '30px', 
          right: '30px', 
          zIndex: 2147483647, 
          pointerEvents: 'auto'
        }}
        className="flex flex-col items-end gap-4"
      >
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              className="w-[380px] h-[550px] shadow-2xl relative rounded-2xl overflow-hidden border border-border"
            >
              <Card className="h-full border-none flex flex-col bg-background/95 backdrop-blur-xl">
                <CardHeader className="bg-muted/50 px-4 py-3 border-b border-border flex flex-row items-center justify-between space-y-0">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/20 p-1.5 rounded-lg text-primary relative">
                      <BotIcon className="size-5" />
                      {botSpeaking && (
                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-sm font-bold">IntelliBot</CardTitle>
                        <VoiceWaveform isSpeaking={botSpeaking} />
                      </div>
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest leading-none mt-1">AI Assistant</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className={cn("size-8 rounded-lg transition-colors", isMuted ? "text-destructive" : "text-muted-foreground")}
                      onClick={toggleMute}
                    >
                      {isMuted ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="size-8 rounded-lg hover:bg-muted"
                      onClick={() => setIsOpen(false)}
                    >
                      <XIcon className="size-4" />
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent className="flex-1 overflow-hidden p-0">
                  <ScrollArea className="h-full px-4 py-4">
                    <div className="space-y-4">
                      {messages?.map((msg, idx) => (
                        <div 
                          key={idx} 
                          className={cn(
                            "flex flex-col max-w-[85%] space-y-1",
                            msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                          )}
                        >
                          <div 
                            className={cn(
                              "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                              msg.role === "user" 
                                ? "bg-primary text-primary-foreground rounded-tr-none" 
                                : "bg-muted text-foreground rounded-tl-none border border-border/50"
                            )}
                          >
                            {msg.content.replace(/NAVIGATE:[\/\w-]+/g, "").trim()}
                          </div>
                          <span className="text-[9px] text-muted-foreground font-medium uppercase px-1">
                            {msg.role === "user" ? "You" : "IntelliBot"}
                          </span>
                        </div>
                      ))}
                      {isLoading && (
                        <div className="flex flex-col mr-auto items-start space-y-1">
                          <div className="bg-muted/50 px-4 py-2.5 rounded-2xl rounded-tl-none flex items-center gap-2">
                            <Loader2Icon className="size-3 animate-spin text-primary" />
                            <span className="text-xs text-muted-foreground">Synthesizing...</span>
                          </div>
                        </div>
                      )}
                      <div ref={scrollRef} />
                    </div>
                  </ScrollArea>
                </CardContent>
                
                <CardFooter className="p-3 border-t border-border bg-muted/20">
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                    className="w-full flex items-center gap-2"
                  >
                    <Input 
                      placeholder="Ask IntelliBot..." 
                      className="bg-background border-border text-sm h-10 rounded-xl w-[250px]"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                    />
                    <Button 
                      type="submit" 
                      size="icon" 
                      className="shrink-0 size-10 rounded-xl shadow-lg"
                      disabled={!inputValue.trim() || isLoading}
                    >
                      <SendIcon className="size-4" />
                    </Button>
                    <div className="w-full flex items-center justify-between mt-2 px-1">
                    <button 
                      onClick={() => { setMessages([]); localStorage.removeItem("intellibot_messages"); }}
                      className="text-[11px] font-bold text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
                    >
                      <Trash2Icon className="size-3" /> Reset Brain
                    </button>
                    
                  </div>
                  </form>
                  
                </CardFooter>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            size="lg"
            className="size-14 rounded-full shadow-2xl relative group overflow-hidden"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? (
              <XIcon className="size-6 relative z-10" />
            ) : (
              <MessageSquareIcon className="size-6 relative z-10" />
            )}
            {!isOpen && botSpeaking && (
              <div className="absolute inset-0 bg-primary/20 animate-pulse" />
            )}
            {!isOpen && (
               <span className="absolute -top-1 -right-1 size-4 bg-emerald-500 border-2 border-background rounded-full z-20" />
            )}
          </Button>
        </motion.div>
      </div>
    </>
  );
};
// --- TYPES FOR LINTING ---
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEvent) => void;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEvent {
  results: {
    [key: number]: {
      [key: number]: {
        transcript: string;
      };
      length: number;
    };
    length: number;
  };
}
