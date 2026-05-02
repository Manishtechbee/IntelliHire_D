"use client";

import { useState, useEffect } from "react";
import { 
  Panel, 
  PanelGroup, 
  PanelResizeHandle 
} from "react-resizable-panels";
import { 
  Loader2Icon, 
  TrophyIcon, 
  PlayIcon,
  MessageSquareIcon,
  UsersIcon
} from "lucide-react";
import Editor from "@monaco-editor/react";
import { toast } from "sonner";
import confetti from "canvas-confetti";

import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CallProvider } from "./call-provider";
import { executeCode } from "@/modules/code-editor/lib/judge0";
import { LANGUAGE_CONFIG } from "@/modules/code-editor/constants/problems";

interface Props {
  meetingId: string;
  meetingName: string;
  problemIds?: string | null;
}

export const InterviewSession = ({ meetingId, meetingName, problemIds }: Props) => {
  const trpc = useTRPC();
  const { data: problems, isLoading: loadingProblems } = useQuery(
    trpc.meetings.getProblems.queryOptions({ ids: problemIds || "two-sum" })
  );

  const [activeProblemIndex, setActiveProblemIndex] = useState(0);
  const problem = problems?.[activeProblemIndex];

  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [problemCode, setProblemCode] = useState<Record<string, Record<string, string>>>({}); // { problemId: { lang: code } }
  const [output, setOutput] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const currentCode = problem ? (problemCode[problem.id]?.[selectedLanguage] || problem.starterCode[selectedLanguage]) : "";

  // --- REAL-TIME SYNC ---
  useEffect(() => {
    const handleRemoteUpdate = (e: any) => {
      const { code, problemId, language } = e.detail;
      setProblemCode(prev => ({
        ...prev,
        [problemId]: {
          ...(prev[problemId] || {}),
          [language]: code
        }
      }));
    };

    window.addEventListener("remote-code-update", handleRemoteUpdate);
    return () => window.removeEventListener("remote-code-update", handleRemoteUpdate);
  }, []);

  const handleRunCode = async () => {
    if (!problem) return;
    setIsRunning(true);
    setOutput(null);
    setIsSuccess(false);

    try {
      const result = await executeCode(selectedLanguage, currentCode);
      setOutput(result);

      if (result.success) {
        const normalize = (str: string) => str.replace(/\s+/g, " ").trim().toLowerCase();
        const cleanOutput = normalize(result.output || "");
        const expected = normalize(problem.expectedOutput[selectedLanguage] || "");

        if (cleanOutput === expected) {
          setIsSuccess(true);
          toast.success(`Test cases passed for ${problem.title}!`);
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        }
      }
    } catch (error) {
      toast.error("Failed to run code");
    } finally {
      setIsRunning(false);
    }
  };

  if (loadingProblems) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0A0C10]">
        <Loader2Icon className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0A0C10] text-white flex flex-col overflow-hidden">
      <PanelGroup direction="horizontal">
        {/* LEFT: CONTENT AREA (Problem, Editor, Output) */}
        <Panel defaultSize={65} minSize={40} className="flex flex-col">
          <PanelGroup direction="vertical">
            {/* TOP: PROBLEM DESCRIPTION */}
            <Panel defaultSize={40} minSize={20} className="bg-[#0D1117] border-b border-white/5 flex flex-col">
              {/* Problem Selector Tabs - Professional Segmented Control */}
              {problems && problems.length > 1 && (
                <div className="flex items-center gap-2 bg-[#0A0C10] p-3 border-b border-white/5 overflow-x-auto no-scrollbar">
                  <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                    {problems.map((p: any, idx: number) => (
                      <button
                        key={p.id}
                        onClick={() => setActiveProblemIndex(idx)}
                        className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                          activeProblemIndex === idx 
                            ? "bg-primary text-primary-foreground shadow-lg scale-105" 
                            : "text-white/40 hover:text-white/60 hover:bg-white/5"
                        }`}
                      >
                        Challenge {idx + 1}
                      </button>
                    ))}
                  </div>
                  <div className="h-4 w-[1px] bg-white/10 mx-2" />
                  <span className="text-[9px] font-black text-primary uppercase tracking-[0.2em] whitespace-nowrap">
                    Task Selection
                  </span>
                </div>
              )}

              <div className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <style dangerouslySetInnerHTML={{ __html: `
                  .scrollbar-hide::-webkit-scrollbar { display: none; }
                `}} />
                <div className="p-8 space-y-8">
                  <div className="flex items-start justify-between">
                    <div>
                      <h1 className="text-3xl font-black tracking-tighter mb-3 bg-gradient-to-r from-white to-white/40 bg-clip-text text-transparent italic uppercase">
                        {problem?.title || "Technical Challenge"}
                      </h1>
                      <div className="flex items-center gap-3">
                        <Badge className="bg-primary text-primary-foreground border-none font-black uppercase text-[10px] px-3 py-1 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.2)]">
                          {problem?.difficulty || "Medium"}
                        </Badge>
                        <div className="h-1 w-1 rounded-full bg-white/20" />
                        <span className="text-[10px] text-white/40 font-black uppercase tracking-[0.2em]">
                          Phase 0{activeProblemIndex + 1}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h2 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] flex items-center gap-2">
                      <div className="h-[1px] w-4 bg-primary" />
                      Problem Statement
                    </h2>
                    <p className="text-sm text-white/80 leading-relaxed font-medium selection:bg-primary/30">
                      {problem?.description.text}
                    </p>
                  </div>
                  
                  {problem?.examples && (
                    <div className="space-y-4">
                      <h2 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] flex items-center gap-2">
                        <div className="h-[1px] w-4 bg-primary" />
                        Test Cases
                      </h2>
                      <div className="grid grid-cols-1 gap-4">
                        {problem.examples.map((ex: any, i: number) => (
                          <div key={i} className="bg-white/[0.02] rounded-2xl p-6 border border-white/5 relative group transition-all hover:bg-white/[0.04] hover:border-white/10">
                            <div className="flex flex-col gap-3">
                              <div className="flex items-center gap-4">
                                <span className="text-[10px] font-black text-white/20 uppercase w-12">Input</span>
                                <code className="text-sm text-white/90 font-mono bg-white/5 px-3 py-1 rounded-lg flex-1 border border-white/5">{ex.input}</code>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-[10px] font-black text-primary/40 uppercase w-12">Output</span>
                                <code className="text-sm text-primary font-mono bg-primary/5 px-3 py-1 rounded-lg flex-1 border border-primary/10">{ex.output}</code>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Panel>

            <PanelResizeHandle className="h-1 bg-black/40 hover:bg-primary/40 transition-colors cursor-row-resize" />

            {/* BOTTOM: EDITOR & OUTPUT */}
            <Panel defaultSize={60} minSize={30}>
              <PanelGroup direction="vertical">
                {/* EDITOR */}
                <Panel defaultSize={70} minSize={30} className="flex flex-col bg-[#0D1117]">
                  <div className="h-12 bg-[#0A0C10] border-b border-white/5 flex items-center justify-between px-6">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className="size-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Main.ts</span>
                      </div>
                      <Separator orientation="vertical" className="h-4 bg-white/10" />
                      <select 
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                        className="bg-white/5 text-[10px] font-bold uppercase px-3 py-1.5 rounded-full border border-white/10 outline-none text-primary hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {Object.keys(LANGUAGE_CONFIG).map(lang => (
                          <option key={lang} value={lang} className="bg-[#0D1117] text-white">
                            {(LANGUAGE_CONFIG as any)[lang].name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button 
                      size="sm" 
                      onClick={handleRunCode} 
                      disabled={isRunning} 
                      className="h-8 gap-2 px-6 font-black uppercase text-[10px] tracking-widest rounded-full shadow-[0_0_15px_rgba(59,130,246,0.3)] hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] transition-all"
                    >
                      {isRunning ? <Loader2Icon className="size-3 animate-spin" /> : <PlayIcon className="size-3 fill-current" />}
                      Run Code
                    </Button>
                  </div>
                  
                  <div className="flex-1">
                    <Editor
                      height="100%"
                      language={(LANGUAGE_CONFIG as any)[selectedLanguage].monacoLang}
                      value={currentCode}
                      theme="vs-dark"
                      onChange={(val) => {
                        if (problem) {
                          const newCode = val || "";
                          setProblemCode(prev => ({
                            ...prev,
                            [problem.id]: {
                              ...(prev[problem.id] || {}),
                              [selectedLanguage]: newCode
                            }
                          }));

                          // Dispatch local change for sync
                          window.dispatchEvent(new CustomEvent("local-code-change", {
                            detail: {
                              code: newCode,
                              problemId: problem.id,
                              language: selectedLanguage
                            }
                          }));
                        }
                      }}
                      options={{
                        fontSize: 15,
                        minimap: { enabled: false },
                        automaticLayout: true,
                        padding: { top: 20, bottom: 20 },
                        fontFamily: "'JetBrains Mono', monospace",
                        fontLigatures: true,
                        cursorBlinking: "smooth",
                        smoothScrolling: true,
                        lineNumbersMinChars: 3,
                      }}
                    />
                  </div>
                </Panel>

                <PanelResizeHandle className="h-1 bg-black/40 hover:bg-primary/40 transition-colors cursor-row-resize" />

                {/* OUTPUT */}
                <Panel defaultSize={30} minSize={15} className="bg-[#0A0C10] p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Console Output</h2>
                    {output && (
                      <Badge variant={output.success ? "default" : "destructive"} className="text-[9px] font-bold uppercase">
                        {output.success ? "Success" : "Error"}
                      </Badge>
                    )}
                  </div>
                  <ScrollArea className="flex-1">
                    {output ? (
                      <div className="space-y-4">
                        <pre className={`text-sm font-mono p-4 rounded-xl bg-white/[0.02] border border-white/5 ${output.success ? 'text-green-400' : 'text-red-400'}`}>
                          {output.output || output.error}
                        </pre>
                        {isSuccess && (
                          <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-xl text-green-400 animate-in zoom-in-95 duration-300">
                            <TrophyIcon className="size-5" />
                            <p className="text-sm font-bold">Excellent! All test cases passed.</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center py-8 opacity-20">
                         <PlayIcon className="size-12 mb-4" />
                         <p className="text-xs font-mono italic">Run your code to see the output here...</p>
                      </div>
                    )}
                  </ScrollArea>
                </Panel>
              </PanelGroup>
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle className="w-1 bg-black/40 hover:bg-primary/40 transition-colors cursor-col-resize" />

        {/* RIGHT: VIDEO CALL */}
        <Panel defaultSize={35} minSize={25} className="bg-[#0D1117] border-l border-white/5">
          <div className="h-full">
            <CallProvider meetingId={meetingId} meetingName={meetingName} />
          </div>
        </Panel>
      </PanelGroup>
    </div>
  );
};
