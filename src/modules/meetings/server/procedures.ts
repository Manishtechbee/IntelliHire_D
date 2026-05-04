import { z } from "zod";
import { format } from "date-fns";
import JSONL from "jsonl-parse-stringify";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, getTableColumns, ilike, inArray, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { agents, meetings, user } from "@/db/schema";
import { generateAvatarUri } from "@/lib/avatar";
import { streamVideo } from "@/lib/stream-video";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, MIN_PAGE_SIZE } from "@/constants";

import { MeetingStatus, StreamTranscriptItem } from "../types";
import { meetingsInsertSchema, meetingsUpdateSchema } from "../schemas";
import { streamChat } from "@/lib/stream-chat";
import { resend } from "@/lib/resend";

export const meetingsRouter = createTRPCRouter({
  generateChatToken: protectedProcedure.mutation(async ({ ctx }) => {
    const token = streamChat.createToken(ctx.auth.user.id);
    await streamChat.upsertUser({
      id: ctx.auth.user.id,
      role: "admin",
    });

    return token;
  }),
  getTranscript: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const [existingMeeting] = await db
        .select()
        .from(meetings)
        .where(
          and(eq(meetings.id, input.id), eq(meetings.userId, ctx.auth.user.id))
        );

      if (!existingMeeting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Meeting not found",
        });
      }

      if (!existingMeeting.transcriptUrl) {
        return [];
      }

      const transcript = await fetch(existingMeeting.transcriptUrl)
        .then((res) => res.text())
        .then((text) => JSONL.parse<StreamTranscriptItem>(text))
        .catch(() => {
          return [];
        });

      const speakerIds = [
        ...new Set(transcript.map((item) => item.speaker_id)),
      ];

      const userSpeakers = await db
        .select()
        .from(user)
        .where(inArray(user.id, speakerIds))
        .then((users) =>
          users.map((user) => ({
            ...user,
            image:
              user.image ??
              generateAvatarUri({ seed: user.name, variant: "initials" }),
          }))
        );

      const agentSpeakers = await db
        .select()
        .from(agents)
        .where(inArray(agents.id, speakerIds))
        .then((agents) =>
          agents.map((agent) => ({
            ...agent,
            image: generateAvatarUri({
              seed: agent.name,
              variant: "botttsNeutral",
            }),
          }))
        );

      const speakers = [...userSpeakers, ...agentSpeakers];

      const transcriptWithSpeakers = transcript.map((item) => {
        const speaker = speakers.find(
          (speaker) => speaker.id === item.speaker_id
        );

        if (!speaker) {
          return {
            ...item,
            user: {
              name: "Unknown",
              image: generateAvatarUri({
                seed: "Unknown",
                variant: "initials",
              }),
            },
          };
        }

        return {
          ...item,
          user: {
            name: speaker.name,
            image: speaker.image,
          },
        };
      })

      return transcriptWithSpeakers;
    }),
  join: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [meeting] = await db
        .select()
        .from(meetings)
        .where(eq(meetings.id, input.id));

      if (!meeting) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Meeting not found" });
      }

      // If the user is the host, mark host_joined as true and set status to active
      if (meeting.userId === ctx.auth.user.id) {
        await db
          .update(meetings)
          .set({
            hostJoined: true,
            status: meeting.status === "upcoming" ? "active" : meeting.status,
            startedAt: meeting.startedAt ?? new Date(),
          })
          .where(eq(meetings.id, input.id));
      }

      return { success: true };
    }),
  complete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [meeting] = await db
        .select()
        .from(meetings)
        .where(eq(meetings.id, input.id));

      if (!meeting) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Meeting not found" });
      }

      // Only the host can complete the meeting
      if (meeting.userId !== ctx.auth.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the host can complete the meeting" });
      }

      // 3. Attempt to fetch recording URL immediately after completion
      let recordingUrl: string | null = null;
      try {
        const call = streamVideo.video.call("default", meeting.id);
        const response = await call.listRecordings();
        if (response.recordings && response.recordings.length > 0) {
          recordingUrl = response.recordings[0].url;
        }
      } catch (e) {
        console.warn("[complete] Failed to fetch recording URL during completion:", e);
      }

      const [updatedMeeting] = await db
        .update(meetings)
        .set({
          status: "completed",
          endedAt: new Date(),
          participantAdmitted: false,
          hostJoined: false,
          recordingUrl: recordingUrl,
        })
        .where(eq(meetings.id, input.id))
        .returning();

      return updatedMeeting;
    }),
  admit: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [meeting] = await db
        .select()
        .from(meetings)
        .where(eq(meetings.id, input.id));

      if (!meeting) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Meeting not found" });
      }

      if (meeting.userId !== ctx.auth.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the host can admit participants" });
      }

      await db
        .update(meetings)
        .set({ participantAdmitted: true })
        .where(eq(meetings.id, input.id));

      return { success: true };
    }),
  syncRecording: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const [meeting] = await db
        .select()
        .from(meetings)
        .where(eq(meetings.id, input.id));

      if (!meeting) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Meeting not found" });
      }

      const call = streamVideo.video.call("default", meeting.id);
      // NOTE: listRecordings() is the correct server-side method for @stream-io/node-sdk.
      // queryRecordings() is client-side only and will cause a build error here.
      const response = await call.listRecordings();
      const recording = response.recordings[0];

      if (recording) {
        await db
          .update(meetings)
          .set({ recordingUrl: recording.url })
          .where(eq(meetings.id, input.id));

        return { recordingUrl: recording.url };
      }

      return { recordingUrl: null };
    }),
  generateToken: protectedProcedure.mutation(async ({ ctx }) => {
    await streamVideo.upsertUsers([
      {
        id: ctx.auth.user.id,
        name: ctx.auth.user.name,
        role: "admin",
        image:
          ctx.auth.user.image ??
          generateAvatarUri({ seed: ctx.auth.user.name, variant: "initials" }),
      },
    ]);

    const expirationTime = Math.floor(Date.now() / 1000) + 3600; // 1 hour
    const issuedAt = Math.floor(Date.now() / 1000) - 60;

    const token = streamVideo.generateUserToken({
      user_id: ctx.auth.user.id,
      exp: expirationTime,
      validity_in_seconds: issuedAt,
    });

    return token;
  }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [removedMeeting] = await db
        .delete(meetings)
        .where(
          and(
            eq(meetings.id, input.id),
            eq(meetings.userId, ctx.auth.user.id),
          )
        )
        .returning();

      if (!removedMeeting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Meeting not found",
        });
      }

      return removedMeeting;
    }),
  update: protectedProcedure
    .input(meetingsUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      const [updatedMeeting] = await db
        .update(meetings)
        .set({
          ...input,
          agentId: input.agentId || null,
        })
        .where(
          and(
            eq(meetings.id, input.id),
            eq(meetings.userId, ctx.auth.user.id),
          )
        )
        .returning();

      if (!updatedMeeting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Meeting not found",
        });
      }

      return updatedMeeting;
    }),
  create: protectedProcedure
    .input(meetingsInsertSchema)
    .mutation(async ({ input, ctx }) => {
      const [createdMeeting] = await db
        .insert(meetings)
        .values({
          ...input,
          agentId: input.agentId || null,
          userId: ctx.auth.user.id,
          participantEmail: input.participantEmail,
          scheduledAt: input.scheduledAt,
          problemIds: input.problemIds,
        })
        .returning();

      const call = streamVideo.video.call("default", createdMeeting.id);
      await call.create({
        data: {
          created_by_id: ctx.auth.user.id,
          custom: {
            meetingId: createdMeeting.id,
            meetingName: createdMeeting.name
          },
          settings_override: {
            transcription: {
              language: "en",
              mode: "auto-on",
              closed_caption_mode: "auto-on",
            },
            recording: {
              mode: "auto-on",
              quality: "1080p",
            },
            limits: {
              max_participants: 2,
            },
          },
        },
      });

      if (createdMeeting.agentId) {
        const [existingAgent] = await db
          .select()
          .from(agents)
          .where(eq(agents.id, createdMeeting.agentId));

        if (existingAgent) {
          await streamVideo.upsertUsers([
            {
              id: existingAgent.id,
              name: existingAgent.name,
              role: "user",
              image: generateAvatarUri({
                seed: existingAgent.name,
                variant: "botttsNeutral",
              }),
            },
          ]);
        }
      }

      // Send invitation email if participant email exists
      if (createdMeeting.participantEmail) {
        try {
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
          const joinLink = `${appUrl}/call/${createdMeeting.id}`;

          console.log(`Attempting to send invitation email to ${createdMeeting.participantEmail}`);

          const { data, error } = await resend.emails.send({
            from: 'IntelliHire <onboarding@resend.dev>',
            to: createdMeeting.participantEmail,
            subject: `Invitation: Interview for ${createdMeeting.name}`,
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                <h1 style="color: #333;">Interview Invitation</h1>
                <p>Hello,</p>
                <p>You have been invited to an AI-led interview session by <strong>${ctx.auth.user.name}</strong>.</p>
                <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 0;"><strong>Meeting:</strong> ${createdMeeting.name}</p>
                  <p style="margin: 10px 0 0 0;"><strong>Role:</strong> Interview Candidate</p>
                  ${createdMeeting.scheduledAt ? `<p style="margin: 10px 0 0 0;"><strong>Scheduled Time:</strong> ${format(new Date(createdMeeting.scheduledAt), "PPP p")}</p>` : ""}
                </div>
                <p>Please use the link below to join the session at the scheduled time. Note that you will be placed in a waiting room until the host permits your entry.</p>
                <a href="${joinLink}" style="display: inline-block; background-color: #007bff; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; margin-top: 10px;">Join Interview Session</a>
                <hr style="margin: 30px 0; border: 0; border-top: 1px solid #eee;" />
                <p style="font-size: 12px; color: #999;">This is an automated message from IntelliHire. If you weren't expecting this, you can safely ignore it.</p>
              </div>
            `,
          });

          if (error) {
            console.error("Resend error:", error);
          } else {
            console.log("Email sent successfully:", data?.id);
          }
        } catch (error) {
          console.error("Failed to send invitation email:", error);
        }
      }

      return createdMeeting;
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const [existingMeeting] = await db
        .select({
          ...getTableColumns(meetings),
          agent: agents,
          duration: sql<number>`COALESCE(EXTRACT(EPOCH FROM (ended_at - started_at)), 0)`.as("duration"),
        })
        .from(meetings)
        .leftJoin(agents, eq(meetings.agentId, agents.id))
        .where(
          and(
            eq(meetings.id, input.id),
            or(
              eq(meetings.userId, ctx.auth.user.id),
              sql`LOWER(${meetings.participantEmail}) = LOWER(${ctx.auth.user.email})`
            ),
          )
        );

      if (!existingMeeting) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Meeting not found" });
      }

      return existingMeeting;
    }),
  getMany: protectedProcedure
    .input(
      z.object({
        page: z.number().default(DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(MIN_PAGE_SIZE)
          .max(MAX_PAGE_SIZE)
          .default(DEFAULT_PAGE_SIZE),
        search: z.string().nullish(),
        agentId: z.string().nullish(),
        status: z
          .enum([
            MeetingStatus.Upcoming,
            MeetingStatus.Active,
            MeetingStatus.Completed,
            MeetingStatus.Processing,
            MeetingStatus.Cancelled,
          ])
          .nullish(),
        type: z.enum(["mock", "interview"]).nullish(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { search, page, pageSize, status, agentId, type } = input;

      const data = await db
        .select({
          ...getTableColumns(meetings),
          agent: agents,
          duration: sql<number>`COALESCE(EXTRACT(EPOCH FROM (ended_at - started_at)), 0)`.as("duration"),
        })
        .from(meetings)
        .leftJoin(agents, eq(meetings.agentId, agents.id))
        .where(
          and(
            or(
              eq(meetings.userId, ctx.auth.user.id),
              sql`LOWER(${meetings.participantEmail}) = LOWER(${ctx.auth.user.email})`
            ),
            search ? ilike(meetings.name, `%${search}%`) : undefined,
            status ? eq(meetings.status, status) : undefined,
            agentId ? eq(meetings.agentId, agentId) : undefined,
            type ? eq(meetings.type, type) : undefined,
          )
        )
        .orderBy(desc(meetings.createdAt), desc(meetings.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize)

      const [total] = await db
        .select({ count: count() })
        .from(meetings)
        .leftJoin(agents, eq(meetings.agentId, agents.id))
        .where(
          and(
            or(
              eq(meetings.userId, ctx.auth.user.id),
              sql`LOWER(${meetings.participantEmail}) = LOWER(${ctx.auth.user.email})`
            ),
            search ? ilike(meetings.name, `%${search}%`) : undefined,
            status ? eq(meetings.status, status) : undefined,
            agentId ? eq(meetings.agentId, agentId) : undefined,
            type ? eq(meetings.type, type) : undefined,
          )
        );

      const totalPages = Math.ceil(total.count / pageSize);

      return {
        items: data,
        total: total.count,
        totalPages,
      };
    }),
  getProblems: protectedProcedure
    .input(z.object({ ids: z.string().nullish() }))
    .query(async ({ input }) => {
      const { PROBLEMS } = await import("../../code-editor/constants/problems");
      if (!input.ids) return [];

      const ids = input.ids.split(",");
      const problems = ids.map(id => (PROBLEMS as Record<string, unknown>)[id]).filter(Boolean);

      return problems;
    }),
});