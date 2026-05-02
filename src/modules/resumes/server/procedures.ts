import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { db } from "@/db";
import { analyzedResumes } from "@/db/schema";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { prepareInstructions, OPTIMIZATION_INSTRUCTIONS } from "../constants";

export const resumesRouter = createTRPCRouter({
  saveAnalysis: protectedProcedure
    .input(
      z.object({
        companyName: z.string(),
        jobTitle: z.string(),
        jobDescription: z.string(),
        imageBase64: z.string(),
        feedback: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id: userId } = ctx.auth.user;
      
      let feedback;
      try {
        // Find the first { and last } to strip any potential prefix/suffix text
        const jsonStart = input.feedback.indexOf("{");
        const jsonEnd = input.feedback.lastIndexOf("}");
        
        if (jsonStart === -1 || jsonEnd === -1) {
          throw new Error("No JSON object found in feedback");
        }
        
        const jsonString = input.feedback.substring(jsonStart, jsonEnd + 1);
        feedback = JSON.parse(jsonString);
      } catch (error) {
        console.error("JSON Parse Error:", error, "Raw Feedback:", input.feedback);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "The AI returned a malformed response. Please try again.",
        });
      }

      const [resume] = await db
        .insert(analyzedResumes)
        .values({
          userId,
          companyName: input.companyName,
          jobTitle: input.jobTitle,
          jobDescription: input.jobDescription,
          imageBase64: input.imageBase64,
          feedback: input.feedback,
          atsScore: feedback.ATS.score.toString(),
        })
        .returning();

      return resume;
    }),

  getMany: protectedProcedure.query(async ({ ctx }) => {
    const { id: userId } = ctx.auth.user;

    const resumes = await db
      .select()
      .from(analyzedResumes)
      .where(eq(analyzedResumes.userId, userId))
      .orderBy(desc(analyzedResumes.createdAt));

    return resumes;
  }),

  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const { id: userId } = ctx.auth.user;

      const [resume] = await db
        .select()
        .from(analyzedResumes)
        .where(eq(analyzedResumes.id, input.id));

      if (!resume || resume.userId !== userId) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Resume not found" });
      }

      return resume;
    }),
});
