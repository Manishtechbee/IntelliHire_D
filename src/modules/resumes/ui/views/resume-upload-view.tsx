"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { UploadCloudIcon, Loader2Icon, CheckCircle2Icon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { convertPdfToImageBase64 } from "@/lib/pdf2img";
import { prepareInstructions } from "../../constants";

export const ResumeUploadView = () => {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  
  const [file, setFile] = useState<File | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState("");

  const saveMutation = useMutation(trpc.resumes.saveAnalysis.mutationOptions({
    onSuccess: (data) => {
      toast.success("Resume analyzed successfully!");
      queryClient.invalidateQueries(trpc.resumes.getMany.queryOptions());
      router.push(`/resume-analyzer/${data.id}`);
    },
    onError: (error) => {
      setIsProcessing(false);
      toast.error(error.message || "Failed to save analysis.");
    }
  }));

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop: (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        setFile(acceptedFiles[0]);
      }
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please upload a resume first.");
      return;
    }
    if (!companyName || !jobTitle || !jobDescription) {
      toast.error("Please fill in all job details.");
      return;
    }

    setIsProcessing(true);
    setStatusText("Converting PDF to image...");

    try {
      const { base64, error } = await convertPdfToImageBase64(file);
      if (error || !base64) {
        throw new Error(error || "Failed to convert PDF");
      }

      setStatusText("Analyzing your resume with AI...");
      console.log("Image Base64 Start:", base64.substring(0, 50));
      
      // @ts-expect-error - puter on window
      if (!window.puter) {
        throw new Error("Puter AI is not initialized. Please refresh the page.");
      }

      // @ts-expect-error - puter on window
      const response = await window.puter.ai.chat(
        [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: prepareInstructions({ jobTitle, jobDescription }),
              },
              {
                type: "image_url",
                image_url: {
                  url: base64,
                }
              }
            ],
          },
        ],
        { model: 'gpt-4o-mini' }
      );

      console.log("Puter AI Response:", response);

      if (!response || !response.message || !response.message.content) {
        throw new Error("Failed to get a valid response from Puter AI. Please try again.");
      }

      let feedbackText = "";
      if (typeof response.message.content === 'string') {
        feedbackText = response.message.content;
      } else if (Array.isArray(response.message.content) && response.message.content.length > 0) {
        feedbackText = response.message.content[0].text || "";
      }

      if (!feedbackText) {
        throw new Error("AI returned an empty response. Please try again.");
      }

      // Cleanup feedback text (sometimes AI wraps it in ```json ... ```)
      const cleanedFeedback = feedbackText.replace(/```json\n?/, "").replace(/\n?```/, "").trim();
      console.log("Cleaned Feedback:", cleanedFeedback);

      saveMutation.mutate({
        companyName,
        jobTitle,
        jobDescription,
        imageBase64: base64,
        feedback: cleanedFeedback,
      });

    } catch (error) {
      setIsProcessing(false);
      toast.error(error instanceof Error ? error.message : "An error occurred");
    }
  };

  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-lg mx-auto text-center space-y-6">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
          <Loader2Icon className="size-16 animate-spin text-primary relative z-10" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">{statusText}</h2>
        <p className="text-muted-foreground text-sm max-w-md">
          Our AI is acting as an Applicant Tracking System to review your resume against the provided job description. This may take up to 30 seconds.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto w-full p-6 pb-20">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Upload Resume</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Drop your resume for an ATS score and improvement tips tailored to a specific job.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4 p-5 rounded-xl border border-border/10 bg-white/5">
          <h3 className="font-semibold text-lg flex items-center">
            <span className="bg-primary/20 text-primary size-6 rounded-full flex items-center justify-center text-xs mr-2">1</span>
            Job Details
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name</Label>
                <Input 
                  id="companyName" 
                  value={companyName} 
                  onChange={(e) => setCompanyName(e.target.value)} 
                  placeholder="e.g. Google"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="jobTitle">Job Title</Label>
                <Input 
                  id="jobTitle" 
                  value={jobTitle} 
                  onChange={(e) => setJobTitle(e.target.value)} 
                  placeholder="e.g. Frontend Engineer"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="jobDescription">Job Description</Label>
              <Textarea 
                id="jobDescription" 
                value={jobDescription} 
                onChange={(e) => setJobDescription(e.target.value)} 
                placeholder="Paste the job requirements here..."
                rows={5}
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5 rounded-xl border border-border/10 bg-white/5">
          <h3 className="font-semibold text-lg flex items-center">
            <span className="bg-primary/20 text-primary size-6 rounded-full flex items-center justify-center text-xs mr-2">2</span>
            Resume Upload
          </h3>
          
          <div 
            {...getRootProps()} 
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-border/30 hover:bg-white/5'
            }`}
          >
            <input {...getInputProps()} />
            
            {file ? (
              <div className="flex flex-col items-center justify-center space-y-2">
                <CheckCircle2Icon className="size-10 text-green-500 mb-2" />
                <p className="font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB • Click to replace</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="p-4 bg-white/5 rounded-full">
                  <UploadCloudIcon className="size-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <p className="font-medium">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground">PDF files only (max. 10MB)</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={!file || !companyName || !jobTitle || !jobDescription}>
          Analyze Resume
        </Button>
      </form>
    </div>
  );
};
