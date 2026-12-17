import { z } from "zod";

export const suitabilitySchema = z.enum(["general", "family", "women", "medical", "elderly"]);

export const requestFormSchema = z.object({
  source: z.enum(["SELF", "COMMUNITY"]),
  groupSize: z
    .number()
    .int("Group size must be a whole number.")
    .min(1, "Group size must be at least 1.")
    .max(20, "Group size cannot exceed 20 in one request."),
  requirements: z.array(suitabilitySchema),
  selfTravel: z.boolean(),
});

export type RequestFormValues = z.infer<typeof requestFormSchema>;
