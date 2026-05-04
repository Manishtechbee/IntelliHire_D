"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Editor from "@monaco-editor/react";
import { 
  PlayIcon, 
  XCircleIcon, 
  Loader2Icon,
  TrophyIcon,
  ChevronLeftIcon,
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { 
  Panel, 
  PanelGroup, 
  PanelResizeHandle 
} from "react-resizable-panels";

import { PROBLEMS, LANGUAGE_CONFIG } from "../../constants/problems";
import { executeCode, ExecutionResult } from "../../lib/judge0";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

export const ProblemDetailView = ({ id }: { id: string }) => {
  const router = useRouter();
  const problem = (PROBLEMS as Record<string, unknown>)[id] as unknown as {
    title: string;
    difficulty: string;
    category: string;
    description: { text: string; notes: string[] };
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
    starterCode: Record<string, string>;
    expectedOutput: Record<string, string>;
  };
  const allProblems = Object.values(PROBLEMS);
  
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [editorTheme] = useState("vs-dark");
  const [code, setCode] = useState("");
  const [output, setOutput] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (problem) {
      setCode(problem.starterCode[selectedLanguage]);
      setOutput(null);
      setIsSuccess(false);
    }
  }, [problem, selectedLanguage]);

  if (!problem) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <XCircleIcon className="size-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold">Problem Not Found</h2>
        <Button asChild className="mt-6">
          <Link href="/code-editor">Back to Problems</Link>
        </Button>
      </div>
    );
  }

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput(null);
    setIsSuccess(false);

    try {
      const result = await executeCode(selectedLanguage, code);
      setOutput(result);

      if (result.success) {
        // Normalize outputs for comparison
        const normalize = (str: string) => str.replace(/\s+/g, " ").trim().toLowerCase();
        const cleanOutput = normalize(result.output || "");
        const expected = normalize(problem.expectedOutput[selectedLanguage] || "");

        if (cleanOutput === expected) {
          setIsSuccess(true);
          toast.success("All test cases passed!", {
            icon: <TrophyIcon className="size-5 text-yellow-500" />
          });
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ["#3b82f6", "#10b981", "#f59e0b"]
          });
        } else {
          toast.error("Output mismatch. Try again!");
        }
      } else {
        toast.error("Execution Error");
      }
    } catch {
      toast.error("Failed to run code.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-[#0A0C10] text-white overflow-hidden">
      <div className="flex-1 min-h-0">
        <PanelGroup direction="horizontal">
          {/* Left Panel: Problem Description */}
          <Panel defaultSize={40} minSize={30} className="bg-[#161B22]">
            <div className="h-full flex flex-col">
              {/* Header Section */}
              <div className="p-6 border-b border-white/5 bg-[#0F1117]">
                <div className="mb-4">
                  <div className="flex items-center gap-4 mb-4">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="size-9 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                      onClick={() => router.push("/code-editor")}
                    >
                      <ChevronLeftIcon className="size-5" />
                    </Button>
                    <h1 className="text-xl font-bold tracking-tight">{problem.title}</h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <Badge variant={
                      problem.difficulty === "Easy" ? "success" : 
                      problem.difficulty === "Medium" ? "warning" : "destructive"
                    } className="rounded-md px-2 py-0.5 text-[10px] uppercase font-black">
                      {problem.difficulty}
                    </Badge>
                    {problem.category.split(" • ").map((tag: string) => (
                      <Badge key={tag} variant="outline" className="rounded-md px-2 py-0.5 text-[10px] uppercase font-bold bg-white/5 border-white/10 text-white/60">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                  </div>
                </div>

                <Select value={id} onValueChange={(val) => router.push(`/code-editor/${val}`)}>
                  <SelectTrigger className="w-full h-11 bg-white/5 border-white/10 text-sm font-bold hover:bg-white/10 transition-colors">
                    <SelectValue placeholder="Select Problem" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#161B22] border-white/10 text-white">
                    {allProblems.map((p: { id: string; title: string; difficulty: string }) => (
                      <SelectItem key={p.id} value={p.id} className="focus:bg-primary/20">
                        <div className="flex items-center justify-between w-full gap-4">
                          <span>{p.title}</span>
                          <span className={`text-[10px] font-bold ${
                            p.difficulty === "Easy" ? "text-green-500" : 
                            p.difficulty === "Medium" ? "text-yellow-500" : "text-red-500"
                          }`}>{p.difficulty}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto no-scrollbar bg-[#0D1117]">
                <div className="p-8 space-y-10 max-w-3xl mx-auto">
                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="size-1.5 rounded-full bg-primary" />
                      <h2 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">Problem Description</h2>
                    </div>
                    <div className="text-[16px] text-white/80 leading-relaxed space-y-5 font-medium">
                      <p>{problem.description.text}</p>
                      {problem.description.notes.map((note: string, idx: number) => (
                        <div key={idx} className="bg-blue-500/5 p-5 rounded-2xl border border-blue-500/10 flex gap-4 items-start">
                          <div className="size-5 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0 mt-0.5">
                            <span className="text-[10px] font-bold text-blue-400">i</span>
                          </div>
                          <p className="text-sm text-blue-100/60 leading-relaxed italic">
                            {note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="size-1.5 rounded-full bg-primary" />
                      <h2 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">Examples</h2>
                    </div>
                    <div className="space-y-8">
                      {problem.examples.map((ex: { input: string; output: string; explanation?: string }, idx: number) => (
                        <div key={idx} className="group space-y-4">
                          <div className="flex items-center gap-2">
                            <p className="text-[10px] font-black text-white/20 uppercase tracking-tighter group-hover:text-primary transition-colors">Example {idx + 1}</p>
                          </div>
                          <div className="bg-black/20 rounded-2xl p-6 font-mono text-[13px] border border-white/[0.03] space-y-3 group-hover:border-white/10 transition-all">
                            <div className="flex gap-4">
                              <span className="text-white/30 font-bold min-w-[70px]">Input</span>
                              <span className="text-white/90">{ex.input}</span>
                            </div>
                            <div className="flex gap-4">
                              <span className="text-primary font-bold min-w-[70px]">Output</span>
                              <span className="text-primary/90">{ex.output}</span>
                            </div>
                            {ex.explanation && (
                              <div className="mt-4 pt-4 border-t border-white/[0.03] text-xs text-white/40 leading-relaxed italic">
                                <span className="font-bold text-white/60 not-italic mr-2">Rationale</span>
                                {ex.explanation}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="pb-12">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="size-1.5 rounded-full bg-primary" />
                      <h2 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em]">Constraints</h2>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {problem.constraints.map((c: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-4 text-[13px] text-white/50 bg-white/[0.02] p-4 rounded-xl border border-white/[0.03] hover:bg-white/[0.04] transition-colors">
                          <div className="size-1.5 rounded-full bg-white/10" />
                          <code className="text-white/70 font-mono">{c}</code>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </Panel>

          <PanelResizeHandle className="w-1.5 bg-black/40 hover:bg-primary/40 transition-colors cursor-col-resize" />

          {/* Right Panel: Editor & Output */}
          <Panel defaultSize={60} minSize={30}>
            <PanelGroup direction="vertical">
              {/* Editor Section */}
              <Panel defaultSize={65} minSize={30}>
                <div className="h-full flex flex-col bg-[#0D1117]">
                  <div className="h-12 border-b border-white/5 flex items-center justify-between px-6 shrink-0 bg-[#0A0C10]">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-md border border-white/10">
                        <span className="text-[10px] font-bold text-white/40 uppercase">Language</span>
                        <select 
                          value={selectedLanguage} 
                          onChange={(e) => setSelectedLanguage(e.target.value)}
                          className="bg-transparent text-xs font-bold text-primary focus:outline-none cursor-pointer"
                        >
                          {Object.keys(LANGUAGE_CONFIG).map((lang) => (
                            <option key={lang} value={lang} className="bg-[#161B22] text-white">
                              {(LANGUAGE_CONFIG as Record<string, { name: string }>)[lang].name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Button 
                        onClick={handleRunCode} 
                        disabled={isRunning}
                        size="sm"
                        className="h-8 gap-2 px-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-lg transition-all active:scale-95"
                      >
                        {isRunning ? (
                          <Loader2Icon className="size-3 animate-spin" />
                        ) : (
                          <PlayIcon className="size-3 fill-current" />
                        )}
                        <span>Run</span>
                      </Button>
                      <Separator orientation="vertical" className="h-5 bg-white/10" />
                      <Badge variant="outline" className="text-[10px] font-bold border-white/10 text-white/40">
                        Autosave On
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="flex-1 relative">
                    <Editor
                      height="100%"
                      language={(LANGUAGE_CONFIG as Record<string, { monacoLang: string }>)[selectedLanguage].monacoLang}
                      value={code}
                      theme={editorTheme}
                      onChange={(value: string | undefined) => setCode(value || "")}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 15,
                        lineNumbers: "on",
                        scrollBeyondLastLine: true,
                        automaticLayout: true,
                        padding: { top: 20 },
                      }}
                    />
                  </div>
                </div>
              </Panel>

              <PanelResizeHandle className="h-1.5 bg-black/40 hover:bg-primary/40 transition-colors cursor-row-resize" />

              {/* Output Section */}
              <Panel defaultSize={35} minSize={20}>
                <div className="h-full flex flex-col bg-[#0D1117]">
                  <div className="h-10 border-b border-white/5 flex items-center px-6 shrink-0 bg-[#161B22]/50">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 flex items-center gap-2">
                      <div className="size-1.5 rounded-full bg-primary animate-pulse" />
                      Test Results
                    </span>
                  </div>
                  
                  <div className="flex-1 p-6 overflow-auto">
                    {output ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
                        <div className="space-y-3 flex flex-col">
                          <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Actual Output</p>
                          <div className={`flex-1 min-h-[120px] rounded-xl p-4 font-mono text-sm border transition-colors ${
                            output.success ? "bg-green-500/5 border-green-500/20 text-green-400" : "bg-red-500/5 border-red-500/20 text-red-400"
                          }`}>
                            <pre className="whitespace-pre-wrap">{output.output || output.error}</pre>
                          </div>
                        </div>

                        <div className="space-y-3 flex flex-col">
                          <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Expected Output</p>
                          <div className="flex-1 min-h-[120px] bg-blue-500/5 rounded-xl p-4 font-mono text-sm border border-blue-500/20 text-blue-400">
                            <pre className="whitespace-pre-wrap">{problem.expectedOutput[selectedLanguage]}</pre>
                          </div>
                        </div>

                        {isSuccess && (
                          <div className="md:col-span-2 p-4 bg-primary/10 border border-primary/20 rounded-xl text-primary flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="size-10 rounded-full bg-primary/20 flex items-center justify-center">
                              <TrophyIcon className="size-5" />
                            </div>
                            <div>
                              <p className="font-bold text-sm">Challenge Completed!</p>
                              <p className="text-xs text-white/60">Your solution passed all test cases perfectly.</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-white/20 gap-4 py-12">
                        <div className="size-16 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                          <PlayIcon className="size-8" />
                        </div>
                        <p className="text-sm font-medium">Run your code to validate test cases</p>
                      </div>
                    )}
                  </div>
                </div>
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
};
