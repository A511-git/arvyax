import { z } from "zod";

const BaseJournalSchema = {
    userId:   z.string().min(1, "userId is required"),
    ambience: z.enum(["forest", "ocean", "mountain"], {
        error: "ambience must be one of: forest, ocean, mountain"
    }),
    text: z
        .string()
        .min(1, "Journal text is required")
        .max(5000, "Journal text must not exceed 5000 characters"),
};

export const JournalSchema = {
    create: z.object({
        userId:   BaseJournalSchema.userId,
        ambience: BaseJournalSchema.ambience,
        text:     BaseJournalSchema.text,
    }),

    analyze: z.object({
        text: BaseJournalSchema.text,
    }),

    getById: z.object({
        userId: BaseJournalSchema.userId,
    }),
};