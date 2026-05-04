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
  PlayIcon
} from "lucide-react";
import Editor from "@monaco-editor/react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import type { Problem } from "@/modules/code-editor/constants/problems";

import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CallProvider } from "./call-provider";
import { executeCode, type ExecutionResult } from "@/modules/code-editor/lib/judge0";
import { LANGUAGE_CONFIG } from "@/modules/code-editor/constants/problems";

interface Props {
  meetingId: string;
  meetingName: string;
  isHost: boolean;
  problemIds?: string | null;
  participantAdmitted?: boolean;
  sharedStream?: MediaStream | null;
}

export const InterviewSession = ({ meetingId, meetingName, isHost, problemIds, sharedStream, participantAdmitted }: Props) => {
  const trpc = useTRPC();
  const { data, isLoading: loadingProblems } = useQuery(
    trpc.meetings.getProblems.queryOptions({ ids: problemIds || "two-sum" })
  );
  const problems = data as Problem[] | undefined;

  const [activeProblemIndex, setActiveProblemIndex] = useState(0);
  const problem = problems?.[activeProblemIndex];

  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [problemCode, setProblemCode] = useState<Record<string, Record<string, string>>>({}); // { problemId: { lang: code } }
  const [output, setOutput] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const currentCode = problem ? (problemCode[problem.id]?.[selectedLanguage] || problem.starterCode[selectedLanguage]) : "";

  // --- REAL-TIME SYNC ---
  useEffect(() => {
    const handleRemoteUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ code: string; problemId: string; language: string }>;
      const { code, problemId, language } = customEvent.detail;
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

      if (!problem) return;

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
    } catch {
      toast.error("Failed to run code");
    } finally {
      setIsRunning(false);
    }
  };

  const [hasJoined, setHasJoined] = useState(false);

  if (loadingProblems) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0A0C10]">
        <Loader2Icon className="size-8 animate-spin text-primary" />
      </div>
    );
  }



  return (
    <div className="h-screen bg-[#1e1e1e] text-white flex flex-col overflow-hidden">
      <PanelGroup direction="horizontal">
        {/* LEFT: CONTENT AREA (Problem, Editor, Output) */}
        {hasJoined && (
          <Panel key="content-panel" order={1} defaultSize={60} minSize={40} className="flex flex-col">
            <PanelGroup direction="vertical">
              {/* TOP: PROBLEM DESCRIPTION */}
              <Panel order={1} defaultSize={30} minSize={15} className="bg-[#1e1e1e] border-b border-white/5 flex flex-col">
                {/* Problem Selector Tabs */}
                {problems && problems.length > 0 && (
                  <div className="flex items-center gap-2 bg-[#1a1c1e] p-2 border-b border-white/5 overflow-x-auto no-scrollbar">
                    <div className="flex bg-white/5 p-1 rounded-lg gap-1">
                      {problems.map((p: Problem, idx) => (
                        <button
                          key={p.id}
                          onClick={() => setActiveProblemIndex(idx)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${activeProblemIndex === idx
                              ? "bg-primary text-primary-foreground shadow-md"
                              : "text-white/40 hover:text-white/70 hover:bg-white/5"
                            }`}
                        >
                          {p.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  <style dangerouslySetInnerHTML={{
                    __html: `
                    .scrollbar-hide::-webkit-scrollbar { display: none; }
                  `}} />
                  <div className="p-6 space-y-8">
                    <div>
                      <h1 className="text-2xl font-semibold mb-2 text-white">
                        {problem?.title || "Problem Description"}
                      </h1>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded text-primary border-primary/20">
                          {problem?.difficulty || "Medium"}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-white/40 border-none">
                          {problem?.category || "Algorithm"}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h2 className="text-xs font-semibold text-white/60">
                        Description
                      </h2>
                      <p className="text-sm text-white/80 leading-relaxed font-medium selection:bg-primary/30">
                        {problem?.description?.text}
                      </p>
                    </div>
    
                    {problem?.constraints && problem.constraints.length > 0 && (
                      <div className="space-y-3">
                        <h2 className="text-xs font-semibold text-white/60">
                          Constraints
                        </h2>
                        <ul className="list-disc list-inside space-y-1.5">
                          {problem.constraints.map((c: string, i: number) => (
                            <li key={i} className="text-xs text-white/50 font-mono bg-white/[0.02] w-fit px-2 py-1 rounded border border-white/5">
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {problem?.examples && (
                      <div className="space-y-4">
                        <h2 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] flex items-center gap-2">
                          <div className="h-[1px] w-4 bg-primary" />
                          Test Cases
                        </h2>
                        <div className="grid grid-cols-1 gap-4">
                          {problem.examples.map((ex, i) => (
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

              <PanelResizeHandle className="h-1.5 bg-[#0c0c0c] hover:bg-primary/30 transition-all cursor-row-resize border-y border-white/5 flex items-center justify-center">
                <div className="w-8 h-[1px] bg-white/10" />
              </PanelResizeHandle>

              {/* MIDDLE: EDITOR */}
              <Panel order={2} defaultSize={50} minSize={30} className="flex flex-col bg-[#1e1e1e]">
                {/* ... (editor header and component) ... */}
                <div className="h-10 bg-[#252526] border-b border-white/5 flex items-center justify-between px-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-white/60">Solution.ts</span>
                    </div>
                    <Separator orientation="vertical" className="h-4 bg-white/10" />
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="bg-white/5 text-xs font-medium px-2 py-1 rounded border border-white/10 outline-none text-primary"
                    >
                      {Object.keys(LANGUAGE_CONFIG).map(lang => (
                        <option key={lang} value={lang} className="bg-[#1e1e1e] text-white">
                          {(LANGUAGE_CONFIG as Record<string, { name: string }>)[lang].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    size="sm"
                    onClick={handleRunCode}
                    disabled={isRunning}
                    className="h-7 gap-2 px-4 text-xs font-medium rounded"
                  >
                    {isRunning ? <Loader2Icon className="size-3 animate-spin" /> : <PlayIcon className="size-3 fill-current" />}
                    Run
                  </Button>
                </div>

                <div className="flex-1">
                  <Editor
                    height="100%"
                    language={(LANGUAGE_CONFIG as Record<string, { monacoLang: string }>)[selectedLanguage].monacoLang}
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

              <PanelResizeHandle className="h-1.5 bg-[#0c0c0c] hover:bg-primary/30 transition-all cursor-row-resize border-y border-white/5 flex items-center justify-center">
                <div className="w-8 h-[1px] bg-white/10" />
              </PanelResizeHandle>

              {/* BOTTOM: OUTPUT */}
              <Panel order={3} defaultSize={20} minSize={10} className="bg-[#1e1e1e] p-4 flex flex-col">
                {/* ... (console content) ... */}
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xs font-semibold text-white/40">Console</h2>
                  {output && (
                    <Badge variant={output.success ? "default" : "destructive"} className="text-[10px] font-medium">
                      {output.success ? "Success" : "Error"}
                    </Badge>
                  )}
                </div>
                <ScrollArea className="flex-1">
                  {output ? (
                    <div className="space-y-4">
                      <pre className={`text-xs font-mono p-3 rounded-md bg-black/20 border border-white/5 ${output.success ? 'text-green-400' : 'text-red-400'}`}>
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
        )}

        {hasJoined && (
          <PanelResizeHandle className="w-1.5 bg-[#0c0c0c] hover:bg-primary/30 transition-all cursor-col-resize border-x border-white/5 flex items-center justify-center">
            <div className="w-[1px] h-12 bg-white/10" />
          </PanelResizeHandle>
        )}

        {/* RIGHT: VIDEO CALL */}
        <Panel
          key="video-call-panel"
          order={2}
          defaultSize={hasJoined ? 40 : 100}
          minSize={25}
          className="bg-[#0D1117] border-l border-white/5"
        >
          <div className="h-full">
            <CallProvider 
              meetingId={meetingId} 
              meetingName={meetingName} 
              isHost={isHost} 
              sharedStream={sharedStream}
              autoJoin={false}
              participantAdmitted={participantAdmitted}
              onJoined={() => setHasJoined(true)} 
            />
          </div>
        </Panel>
      </PanelGroup>
    </div>
  );
};
