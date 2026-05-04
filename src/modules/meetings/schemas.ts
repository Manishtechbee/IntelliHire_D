import { z } from "zod";

export const meetingsInsertSchema = z.object({
  name: z.string().min(1, { message: "Name is required" }),
  agentId: z.string().optional().or(z.literal("")).or(z.null()),
  type: z.enum(["mock", "interview"]),
  participantEmail: z.string().email().optional().or(z.literal("")).or(z.null()),
  scheduledAt: z.coerce.date().optional().or(z.null()),
  problemIds: z.string().optional().or(z.null()),
  participantAdmitted: z.boolean().optional(),
});

export const meetingsUpdateSchema = meetingsInsertSchema.partial().extend({
  id: z.string().min(1, { message: "Id is required" }),
});
