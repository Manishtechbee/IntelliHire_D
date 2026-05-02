"use client";

import Link from "next/link";
import { format } from "date-fns";
import { PlusIcon, FileTextIcon, BuildingIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export const ResumesView = () => {
  const trpc = useTRPC();
  const { data: resumes, isLoading } = useQuery(trpc.resumes.getMany.queryOptions());

  return (
    <div className="flex flex-col gap-y-8 max-w-5xl mx-auto w-full p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resume Analyzer</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Review past analyses or upload a new resume for ATS scoring.
          </p>
        </div>
        <Button asChild>
          <Link href="/resume-analyzer/upload">
            <PlusIcon className="mr-2 size-4" />
            Analyze New Resume
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-[200px] w-full rounded-xl" />
          <Skeleton className="h-[200px] w-full rounded-xl" />
          <Skeleton className="h-[200px] w-full rounded-xl" />
        </div>
      ) : resumes?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 border border-dashed rounded-xl border-border/40 bg-white/5">
          <FileTextIcon className="size-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-medium mb-2">No resumes analyzed yet</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Upload your first resume to get actionable feedback.
          </p>
          <Button asChild>
            <Link href="/resume-analyzer/upload">
              Analyze Now
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes?.map((resume) => {
            let score = 0;
            try {
              const feedbackObj = JSON.parse(resume.feedback);
              score = feedbackObj?.ATS?.score || 0;
            } catch (e) {
              // Ignore parse errors
            }

            return (
              <Link href={`/resume-analyzer/${resume.id}`} key={resume.id} className="block transition-all hover:scale-[1.02]">
                <Card className="h-full bg-white/5 border-border/10 hover:border-primary/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-base line-clamp-1">{resume.jobTitle}</CardTitle>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <BuildingIcon className="mr-1 size-3" />
                          <span className="line-clamp-1">{resume.companyName}</span>
                        </div>
                      </div>
                      <div className={`flex items-center justify-center size-10 rounded-full text-xs font-bold ${score >= 80 ? 'bg-green-500/20 text-green-400' :
                          score >= 60 ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-red-500/20 text-red-400'
                        }`}>
                        {score}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-3">
                    {resume.imageBase64 ? (
                      <div className="aspect-[1/1.4] w-full relative rounded-md overflow-hidden bg-white/10 border border-white/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resume.imageBase64}
                          alt="Resume thumbnail"
                          className="object-cover object-top w-full h-full opacity-70"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[1/1.4] w-full rounded-md bg-white/5 border border-white/10 flex items-center justify-center">
                        <FileTextIcon className="size-8 text-muted-foreground/50" />
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="pt-0 text-xs text-muted-foreground border-t border-border/5 pt-3 mt-auto">
                    Analyzed on {format(new Date(resume.createdAt), "MMM d, yyyy")}
                  </CardFooter>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
