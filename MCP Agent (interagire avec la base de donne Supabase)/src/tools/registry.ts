import { zodToJsonSchema } from "zod-to-json-schema";
import { 
  GetPatientScheduleSchema, 
  LogDialysisExchangeSchema, 
  FlagEmotionalDistressSchema,
  NotifyMedecinSchema,
  NotifyPharmacySchema
} from "./metrics/schemas.js";
import { 
  handleGetPatientSchedule, 
  handleLogDialysisExchange, 
  handleFlagEmotionalDistress,
  handleNotifyMedecin,
  handleNotifyPharmacy
} from "./metrics/handlers.js";

type ToolSchema = {
  name: string;
  description: string;
  inputSchema: any;
  handler: (args: any) => Promise<any>;
};

export const toolsRegistries: ToolSchema[] = [
  {
    name: "get_patient_schedule",
    description: "Fetches the patient's dialysis schedule for a specific date.",
    inputSchema: zodToJsonSchema(GetPatientScheduleSchema),
    handler: (args: any) => handleGetPatientSchedule(args)
  },
  {
    name: "log_dialysis_exchange",
    description: "Logs clinical data for a dialysis exchange and marks it as completed.",
    inputSchema: zodToJsonSchema(LogDialysisExchangeSchema),
    handler: (args: any) => handleLogDialysisExchange(args)
  },
  {
    name: "flag_emotional_distress",
    description: "Flags a critical alert to the nephrologist if the patient expresses distress.",
    inputSchema: zodToJsonSchema(FlagEmotionalDistressSchema),
    handler: (args: any) => handleFlagEmotionalDistress(args)
  },
  {
    name: "notify_medecin",
    description: "Notifies the doctor about a medication stock alert.",
    inputSchema: zodToJsonSchema(NotifyMedecinSchema),
    handler: (args: any) => handleNotifyMedecin(args)
  },
  {
    name: "notify_pharmacy",
    description: "Notifies the pharmacy about a medication stock shortage to request a refill.",
    inputSchema: zodToJsonSchema(NotifyPharmacySchema),
    handler: (args: any) => handleNotifyPharmacy(args)
  }
];
