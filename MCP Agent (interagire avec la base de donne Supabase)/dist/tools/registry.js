import { zodToJsonSchema } from "zod-to-json-schema";
import { GetPatientScheduleSchema, LogDialysisExchangeSchema, FlagEmotionalDistressSchema, NotifyMedecinSchema, NotifyPharmacySchema } from "./metrics/schemas.js";
import { handleGetPatientSchedule, handleLogDialysisExchange, handleFlagEmotionalDistress, handleNotifyMedecin, handleNotifyPharmacy } from "./metrics/handlers.js";
export const toolsRegistries = [
    {
        name: "get_patient_schedule",
        description: "Fetches the patient's dialysis schedule for a specific date.",
        inputSchema: zodToJsonSchema(GetPatientScheduleSchema),
        handler: (args) => handleGetPatientSchedule(args)
    },
    {
        name: "log_dialysis_exchange",
        description: "Logs clinical data for a dialysis exchange and marks it as completed.",
        inputSchema: zodToJsonSchema(LogDialysisExchangeSchema),
        handler: (args) => handleLogDialysisExchange(args)
    },
    {
        name: "flag_emotional_distress",
        description: "Flags a critical alert to the nephrologist if the patient expresses distress.",
        inputSchema: zodToJsonSchema(FlagEmotionalDistressSchema),
        handler: (args) => handleFlagEmotionalDistress(args)
    },
    {
        name: "notify_medecin",
        description: "Notifies the doctor about a medication stock alert.",
        inputSchema: zodToJsonSchema(NotifyMedecinSchema),
        handler: (args) => handleNotifyMedecin(args)
    },
    {
        name: "notify_pharmacy",
        description: "Notifies the pharmacy about a medication stock shortage to request a refill.",
        inputSchema: zodToJsonSchema(NotifyPharmacySchema),
        handler: (args) => handleNotifyPharmacy(args)
    }
];
