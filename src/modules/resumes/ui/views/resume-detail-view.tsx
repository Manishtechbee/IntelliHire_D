"use client";

import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import { 
  ArrowLeftIcon, 
  FileTextIcon, 
  BuildingIcon, 
  CheckCircle2Icon, 
  AlertTriangleIcon,
  SparklesIcon,
  TargetIcon,
  TrendingUpIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  Maximize2Icon
} from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import Image from "next/image";
import { ResponsiveContainer, PieChart, Pie, Cell, Label } from "recharts";
import { jsPDF } from "jspdf";
import { useState } from "react";

import { useTRPC } from "@/trpc/client";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { OPTIMIZATION_INSTRUCTIONS } from "../../constants";

interface Tip {
  type: "good" | "improve";
  tip: string;
  explanation?: string;
}

interface SectionFeedback {
  score: number;
  tips: Tip[];
}

interface FeedbackData {
  overallScore: number;
  ATS: SectionFeedback;
  toneAndStyle: SectionFeedback;
  content: SectionFeedback;
  structure: SectionFeedback;
  skills: SectionFeedback;
}

const ScoreRadial = ({ score }: { score: number }) => {
  const data = [
    { value: score },
    { value: 100 - score },
  ];
  
  const COLORS = [
    score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444',
    'hsl(var(--muted) / 0.3)'
  ];

  return (
    <div className="h-56 w-56 mx-auto relative flex items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={90}
            paddingAngle={0}
            dataKey="value"
            startAngle={90}
            endAngle={-270}
            stroke="none"
            cornerRadius={4}
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={COLORS[index % COLORS.length]} 
              />
            ))}
            <Label
              content={({ viewBox }) => {
                const { cx, cy } = viewBox as { cx: number; cy: number };
                return (
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={cx} y={cy - 5} className="text-4xl font-bold fill-foreground">
                      {score}%
                    </tspan>
                    <tspan x={cx} y={cy + 20} className="text-[10px] font-medium fill-muted-foreground uppercase tracking-widest">
                      Overall Match
                    </tspan>
                  </text>
                );
              }}
            />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export const ResumeDetailView = ({ id }: { id: string }) => {
  const trpc = useTRPC();
  const { data: resume } = useSuspenseQuery(trpc.resumes.getOne.queryOptions({ id }));
  const [isOptimizing, setIsOptimizing] = useState(false);

  const { data: session } = authClient.useSession();

  const handleImproveResume = async () => {
    if (!resume) return;
    
    setIsOptimizing(true);
    const toastId = toast.loading("AI is strategically optimizing your resume content using Puter AI...");

    try {
      // @ts-expect-error - puter on window
      if (!window.puter) {
        throw new Error("Puter AI is not initialized. Please refresh the page.");
      }

      // Construct the content array
      const content: { type: string; text?: string; image_url?: { url: string } }[] = [
        {
          type: "text",
          text: OPTIMIZATION_INSTRUCTIONS({ 
            jobTitle: resume.jobTitle, 
            jobDescription: resume.jobDescription 
          }),
        }
      ];

      if (resume.imageBase64) {
        content.push({
          type: "image_url",
          image_url: {
            url: resume.imageBase64,
          }
        });
      }

      // @ts-expect-error - puter on window
      const response = await window.puter.ai.chat(
        [
          {
            role: "user",
            content: content,
          },
        ],
        { model: 'gpt-4o-mini' }
      );

      if (!response || !response.message || !response.message.content) {
        throw new Error("Failed to get a valid response from Puter AI.");
      }

      let optimizedText = "";
      if (typeof response.message.content === 'string') {
        optimizedText = response.message.content;
      } else if (Array.isArray(response.message.content) && response.message.content.length > 0) {
        optimizedText = response.message.content[0].text || "";
      }

      if (!optimizedText) {
        throw new Error("AI returned an empty response.");
      }

      // --- CLEAN MARKDOWN AND FORMAT ---
      // Remove markdown bold (**), italic (*), headers (###), and list markers (-)
      const cleanText = optimizedText
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/###\s/g, "")
        .replace(/^-\s/gm, "• ");

      // Generate PDF with professional styling
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      const contentWidth = pageWidth - (margin * 2);

      // --- HEADER ---
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      const name = session?.user?.name || "Candidate Name";
      doc.text(name.toUpperCase(), margin, 25);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(100);
      doc.text(resume.jobTitle.toUpperCase(), margin, 33);
      
      doc.setDrawColor(200);
      doc.line(margin, 38, pageWidth - margin, 38);

      // --- CONTENT ---
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0);
      doc.setFontSize(9.5); // Slightly smaller to fit on one page
      
      const splitText = doc.splitTextToSize(cleanText, contentWidth);
      let y = 48;
      
      splitText.forEach((line: string) => {
        // If we hit the bottom of the page, reduce font size slightly or just stop to keep it 1 page
        // A4 height is approx 297mm
        if (y > 280) {
          return; // Stop rendering to keep it on one page as requested
        }
        
        // Detection for headers (all caps or certain keywords) to make them bold
        const isHeader = /^[A-Z\s]{4,}|EXPERIENCE|EDUCATION|SKILLS|PROJECTS|SUMMARY/.test(line.trim());
        
        if (isHeader) {
          doc.setFont("helvetica", "bold");
          y += 2; // Extra spacing before headers
        } else {
          doc.setFont("helvetica", "normal");
        }
        
        doc.text(line, margin, y);
        y += 5.5; // Tighter line height
      });

      doc.save(`${name.replace(/\s+/g, '_')}_Optimized_Resume.pdf`);
      toast.success("Resume optimized and downloaded!", { id: toastId });
    } catch (err: unknown) {
      console.error("Puter Optimization Error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to optimize resume.", { id: toastId });
    } finally {
      setIsOptimizing(false);
    }
  };

  if (!resume) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <FileTextIcon className="size-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold">Analysis Not Found</h2>
        <p className="text-muted-foreground mt-2 mb-8">The requested resume analysis could not be located.</p>
        <Button asChild>
          <Link href="/resume-analyzer">Return to Dashboard</Link>
        </Button>
      </div>
    );
  }

  let feedbackData: FeedbackData;
  try {
    feedbackData = JSON.parse(resume.feedback);
  } catch {
    feedbackData = { 
      overallScore: 0,
      ATS: { score: 0, tips: [] },
      toneAndStyle: { score: 0, tips: [] },
      content: { score: 0, tips: [] },
      structure: { score: 0, tips: [] },
      skills: { score: 0, tips: [] }
    };
  }

  const score = feedbackData.overallScore || feedbackData.ATS?.score || 0;
  const scoreColor = score >= 80 ? 'text-emerald-600 dark:text-emerald-400' : score >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400';
  const scoreBg = score >= 80 ? 'bg-emerald-500/10' : score >= 60 ? 'bg-amber-500/10' : 'bg-rose-500/10';

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { y: 10, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  const renderSection = (title: string, data: SectionFeedback, icon: React.ReactNode) => {
    if (!data || !data.tips) return null;
    return (
      <motion.div variants={itemVariants}>
        <Card className="h-full border-border/50 bg-card hover:bg-accent/5 hover:border-primary/20 transition-all duration-300 shadow-sm hover:shadow-md">
          <CardHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="text-primary">{icon}</div>
                <CardTitle className="text-sm font-semibold">{title}</CardTitle>
              </div>
              <span className={`text-xs font-bold ${scoreColor}`}>
                {data.score}%
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {data.tips.map((tip, idx) => (
              <div key={idx} className="flex gap-3 group/tip">
                <div className={`mt-1.5 size-1.5 rounded-full shrink-0 ${tip.type === 'good' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium leading-relaxed group-hover/tip:text-foreground transition-colors">{tip.tip}</p>
                  {tip.explanation && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{tip.explanation}</p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <motion.div 
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="max-w-6xl mx-auto w-full px-6 py-6 md:px-10 md:py-8 pb-20 space-y-6"
      >
        {/* Navigation & Header */}
        <div className="flex flex-col gap-4">
          <Button variant="ghost" asChild className="w-fit -ml-2 text-muted-foreground hover:text-foreground h-8 px-2 group">
            <Link href="/resume-analyzer">
              <ArrowLeftIcon className="mr-2 size-4 group-hover:-translate-x-1 transition-transform" />
              Back to History
            </Link>
          </Button>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="font-semibold px-2 py-0 h-5">
                  {score >= 80 ? 'Optimal Alignment' : score >= 60 ? 'Competitive match' : 'Optimization Needed'}
                </Badge>
                <Separator orientation="vertical" className="h-3 bg-border" />
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[0.2em]">Strategy Report</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground leading-none">
                {resume.jobTitle}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground mt-1">
                <div className="flex items-center gap-2 bg-muted/40 px-2 py-0.5 rounded border border-border/50">
                  <BuildingIcon className="size-3.5" /> 
                  <span className="font-medium">{resume.companyName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <FileTextIcon className="size-3.5" /> 
                  <span>{format(new Date(resume.createdAt), "MMMM d, yyyy")}</span>
                </div>
              </div>
            </div>
            
            <Button 
              size="lg" 
              className="rounded-xl px-8 h-14 font-bold shadow-lg shadow-primary/10 hover:shadow-primary/20 transition-all hover:-translate-y-0.5 disabled:opacity-70" 
              onClick={handleImproveResume}
              disabled={isOptimizing}
            >
              {isOptimizing ? (
                <Loader2Icon className="mr-2 size-5 animate-spin" />
              ) : (
                <SparklesIcon className="mr-2 size-5" />
              )}
              {isOptimizing ? "OPTIMIZING..." : "IMPROVE RESUME"}
            </Button>
          </div>
        </div>

        <Separator className="bg-border/40" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-4 space-y-8">
            <motion.div variants={itemVariants}>
              <Card className="border-border/50 bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="text-center pb-2 pt-6">
                  <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground opacity-60">Match Analysis</CardTitle>
                </CardHeader>
                <CardContent className="pb-10">
                  <ScoreRadial score={score} />
                  <div className="text-center mt-6 space-y-2">
                    <p className={`text-xl font-bold ${scoreColor}`}>
                      {score >= 80 ? 'Strong Compatibility' : score >= 60 ? 'Moderate Alignment' : 'Action Required'}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed px-6 font-medium">
                      Calculated using proprietary ATS modeling and keyword density analysis.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="border-border/50 bg-card overflow-hidden group hover:border-primary/20 transition-all shadow-sm">
                <CardHeader className="p-4 border-b border-border/50 flex flex-row items-center justify-between space-y-0 bg-muted/5">
                  <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-70">
                    Source Document
                  </CardTitle>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-7 hover:bg-primary/10 hover:text-primary transition-colors" title="Expand Preview">
                        <Maximize2Icon className="size-3.5" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl h-[90vh] p-0 overflow-hidden bg-zinc-950 border-zinc-800">
                      <DialogHeader className="p-4 border-b border-zinc-800 bg-zinc-900/50">
                        <DialogTitle className="text-sm font-bold flex items-center gap-2 text-zinc-100">
                          <FileTextIcon className="size-4 text-primary" />
                          {resume.jobTitle} - Resume Preview
                        </DialogTitle>
                      </DialogHeader>
                      <div className="flex-1 w-full h-full overflow-auto p-8 flex justify-center bg-zinc-900">
                        {resume.imageBase64 && (
                          <Image 
                            src={resume.imageBase64} 
                            alt="Resume Full Preview" 
                            width={1200}
                            height={1600}
                            className="max-w-full h-auto shadow-2xl rounded-sm border border-zinc-700"
                            unoptimized
                          />
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent className="p-0 relative aspect-[1/1.4] bg-muted/20 overflow-hidden">
                  {resume.imageBase64 ? (
                    <Dialog>
                      <DialogTrigger asChild>
                        <div className="relative w-full h-full group/preview cursor-pointer">
                          <Image 
                            src={resume.imageBase64} 
                            alt="Resume" 
                            width={300}
                            height={420}
                            className="w-full h-full object-cover group-hover/preview:scale-[1.02] transition-transform duration-700"
                            unoptimized
                          />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/preview:opacity-100 transition-opacity backdrop-blur-[2px]">
                            <div className="bg-white text-black text-[10px] font-black px-4 py-2 rounded-full flex items-center gap-2 shadow-xl translate-y-2 group-hover/preview:translate-y-0 transition-transform">
                              <Maximize2Icon className="size-3.5" />
                              FULL PREVIEW
                            </div>
                          </div>
                        </div>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl h-[90vh] p-0 overflow-hidden bg-zinc-950 border-zinc-800">
                        <DialogHeader className="p-4 border-b border-zinc-800 bg-zinc-900/50">
                          <DialogTitle className="text-sm font-bold flex items-center gap-2 text-zinc-100">
                            <FileTextIcon className="size-4 text-primary" />
                            {resume.jobTitle} - Resume Preview
                          </DialogTitle>
                        </DialogHeader>
                        <div className="flex-1 w-full h-full overflow-auto p-8 flex justify-center bg-zinc-900">
                          <Image 
                            src={resume.imageBase64} 
                            alt="Resume Full Preview" 
                            width={1200}
                            height={1600}
                            className="max-w-full h-auto shadow-2xl rounded-sm border border-zinc-700"
                            unoptimized
                          />
                        </div>
                      </DialogContent>
                    </Dialog>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/30 gap-2">
                      <FileTextIcon className="size-12" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">No Preview</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="lg:col-span-8">
            <Tabs defaultValue="analysis" className="w-full">
              <TabsList className="bg-muted/50 p-1 rounded-xl mb-4 border border-border/50">
                <TabsTrigger value="analysis" className="flex-1 rounded-lg font-bold text-[10px] uppercase tracking-widest py-3 data-[state=active]:bg-card data-[state=active]:shadow-sm transition-all">
                  Performance Report
                </TabsTrigger>
                <TabsTrigger value="job" className="flex-1 rounded-lg font-bold text-[10px] uppercase tracking-widest py-3 data-[state=active]:bg-card data-[state=active]:shadow-sm transition-all">
                  Job Context
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="analysis" className="space-y-6 mt-0 outline-none">
                <motion.div variants={itemVariants}>
                  <Card className="border-border/50 shadow-sm overflow-hidden hover:border-primary/10 transition-colors">
                    <CardHeader className={`pb-6 border-b border-border/40 ${scoreBg}`}>
                      <div className="flex items-center gap-4">
                        <div className={`p-2.5 rounded-xl bg-background shadow-sm border border-border/50 ${scoreColor}`}>
                          <TargetIcon className="size-5" />
                        </div>
                        <div className="space-y-0.5">
                          <CardTitle className="text-lg font-bold tracking-tight">ATS Alignment Report</CardTitle>
                          <CardDescription className="text-[11px] font-medium text-muted-foreground/80">
                            Proprietary analysis of screening compatibility and keyword density.
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {feedbackData.ATS?.tips?.map((tip, idx) => (
                          <div key={idx} className="flex items-start gap-3 p-4 rounded-xl border border-border/40 bg-muted/5 hover:bg-muted/10 hover:border-border transition-all group/tip-box">
                            <div className={`mt-1 p-1 rounded-lg ${tip.type === 'good' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'}`}>
                              {tip.type === 'good' ? <CheckCircle2Icon className="size-3.5" /> : <AlertTriangleIcon className="size-3.5" />}
                            </div>
                            <div>
                              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 mb-1 group-hover/tip-box:text-primary/60 transition-colors">{tip.type === 'good' ? 'STRENGTH' : 'ADJUSTMENT'}</p>
                              <p className="text-sm font-semibold leading-relaxed group-hover/tip-box:text-foreground transition-colors">{tip.tip}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderSection("Tone & Style Analysis", feedbackData.toneAndStyle, <SparklesIcon className="size-4" />)}
                  {renderSection("Strategic Content", feedbackData.content, <TrendingUpIcon className="size-4" />)}
                  {renderSection("Visual & Structural", feedbackData.structure, <LayoutDashboardIcon className="size-4" />)}
                  {renderSection("Marketplace Synergy", feedbackData.skills, <TargetIcon className="size-4" />)}
                </div>
              </TabsContent>

              <TabsContent value="job" className="mt-0 outline-none">
                <motion.div variants={itemVariants}>
                  <Card className="border-border/50 bg-card shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="border-b border-border/40 p-6 bg-muted/10">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                          <BuildingIcon className="size-5" />
                        </div>
                        <CardTitle className="text-lg font-bold tracking-tight">Source Context</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="p-8 no-scrollbar max-h-[600px] overflow-y-auto bg-muted/5">
                         <h3 className="text-base font-bold mb-4 flex items-center gap-2">
                           <span className="text-primary">{resume.jobTitle}</span>
                           <span className="text-muted-foreground font-medium text-xs">@ {resume.companyName}</span>
                         </h3>
                         <div className="prose prose-sm dark:prose-invert max-w-none">
                            <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed text-sm font-medium">
                              {resume.jobDescription}
                            </p>
                         </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export const ResumeDetailViewLoading = () => {
  return (
    <div className="max-w-6xl mx-auto w-full p-8 space-y-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
        <div className="space-y-6 flex-1">
          <Skeleton className="h-4 w-24 rounded-full" />
          <Skeleton className="h-10 w-3/4 rounded-lg" />
          <div className="flex gap-4">
            <Skeleton className="h-6 w-32 rounded-md" />
            <Skeleton className="h-6 w-32 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-12 w-40 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-8">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-[400px] w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-8 space-y-10">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <div className="grid grid-cols-2 gap-6">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
};
