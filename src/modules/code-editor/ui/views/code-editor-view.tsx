"use client";

import Link from "next/link";
import { Code2Icon, ChevronRightIcon } from "lucide-react";
import { PROBLEMS } from "../../constants/problems";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const CodeEditorView = () => {
  const problems = Object.values(PROBLEMS);
  const easyCount = problems.filter((p) => p.difficulty === "Easy").length;
  const mediumCount = problems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = problems.filter((p) => p.difficulty === "Hard").length;

  return (
    <div className="flex-1 max-w-6xl mx-auto w-full p-6 space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold tracking-tight">Code Editor & Problems</h1>
        <p className="text-muted-foreground text-lg">
          Master your coding skills with curated challenges and an integrated editor.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 border-border/10">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-muted-foreground uppercase font-bold tracking-widest mb-1">Total</p>
            <p className="text-3xl font-black">{problems.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-green-500/5 border-green-500/20">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-green-500/60 uppercase font-bold tracking-widest mb-1">Easy</p>
            <p className="text-3xl font-black text-green-500">{easyCount}</p>
          </CardContent>
        </Card>
        <Card className="bg-yellow-500/5 border-yellow-500/20">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-yellow-500/60 uppercase font-bold tracking-widest mb-1">Medium</p>
            <p className="text-3xl font-black text-yellow-500">{mediumCount}</p>
          </CardContent>
        </Card>
        <Card className="bg-red-500/5 border-red-500/20">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-red-500/60 uppercase font-bold tracking-widest mb-1">Hard</p>
            <p className="text-3xl font-black text-red-500">{hardCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {problems.map((problem) => (
          <Link 
            key={problem.id} 
            href={`/code-editor/${problem.id}`}
            className="group block"
          >
            <Card className="bg-white/5 border-border/10 hover:border-primary/50 transition-all hover:bg-white/10 overflow-hidden relative">
              <div className="absolute inset-y-0 left-0 w-1 bg-primary scale-y-0 group-hover:scale-y-100 transition-transform origin-top" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-6">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Code2Icon className="size-6 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold">{problem.title}</h3>
                        <Badge variant={
                          problem.difficulty === "Easy" ? "success" : 
                          problem.difficulty === "Medium" ? "warning" : "destructive"
                        }>
                          {problem.difficulty}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {problem.category} • {problem.description.text}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-primary font-bold group-hover:translate-x-1 transition-transform">
                    <span>Solve Challenge</span>
                    <ChevronRightIcon className="size-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
};
