import { z } from "zod";
import * as dotenv from "dotenv";
dotenv.config();
const envSchema = z.object({
    SUPABASE_URL: z.string().url("Must be a valid URL"),
    SUPABASE_ANON_KEY: z.string().min(1, "Anon key is required"),
});
export const env = envSchema.parse(process.env);
