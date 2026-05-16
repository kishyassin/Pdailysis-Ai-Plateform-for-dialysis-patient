import { z } from "zod";

// Base schema that requires auth_token strictly
const RequiresAuthSchema = z.object({
  auth_token: z.string().min(1, "Supabase auth_token is required to execute tools"),
});

// Tool 1: get_patient_schedule
export const GetPatientScheduleSchema = RequiresAuthSchema.extend({
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format must be YYYY-MM-DD")
});
export type GetPatientScheduleParams = z.infer<typeof GetPatientScheduleSchema>;

// Tool 2: log_dialysis_exchange
export const LogDialysisExchangeSchema = RequiresAuthSchema.extend({
  exchange_id: z.string().uuid("Invalid UUID for exchange_id"),
  volume_in_ml: z.number().nonnegative(),
  volume_out_ml: z.number().nonnegative(),
  mood_notes: z.string().optional()
});
export type LogDialysisExchangeParams = z.infer<typeof LogDialysisExchangeSchema>;

// Tool 3: flag_emotional_distress
export const FlagEmotionalDistressSchema = RequiresAuthSchema.extend({
  reason: z.string().min(1, "Reason must be provided")
});
export type FlagEmotionalDistressParams = z.infer<typeof FlagEmotionalDistressSchema>;

// Tool 4: notify_medecin
export const NotifyMedecinSchema = RequiresAuthSchema.extend({
  medication_name: z.string().min(1, "Medication name is required"),
  current_stock: z.number().int().nonnegative().optional(),
  message: z.string().optional()
});
export type NotifyMedecinParams = z.infer<typeof NotifyMedecinSchema>;

// Tool 5: notify_pharmacy
export const NotifyPharmacySchema = RequiresAuthSchema.extend({
  medication_name: z.string().min(1, "Medication name is required"),
  quantity_needed: z.number().int().positive().optional(),
  urgency: z.enum(["low", "medium", "critical"]).optional()
});
export type NotifyPharmacyParams = z.infer<typeof NotifyPharmacySchema>;
