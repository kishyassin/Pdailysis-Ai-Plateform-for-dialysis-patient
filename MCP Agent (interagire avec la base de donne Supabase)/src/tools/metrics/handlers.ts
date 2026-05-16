import { getAuthenticatedClient } from "../../db/supabaseClient.js";
import { 
  GetPatientScheduleParams, 
  LogDialysisExchangeParams, 
  FlagEmotionalDistressParams,
  NotifyMedecinParams,
  NotifyPharmacyParams
} from "./schemas.js";

/**
 * Tool 1: get_patient_schedule
 */
export async function handleGetPatientSchedule(params: GetPatientScheduleParams) {
  const supabase = getAuthenticatedClient(params.auth_token);

  const { data, error } = await supabase.rpc("get_patient_schedule", {
    target_date: params.target_date
  });

  if (error) throw error;
  if (!data || !Array.isArray(data.exchanges)) {
     return {
        content: [{ type: "text", text: "Format de réponse inattendu depuis la base de données." }]
     };
  }

  const nextExchange = data.exchanges.find((e: any) => e.status !== "completed");
  let replyText = "Tous les échanges sont terminés pour aujourd'hui.";
  
  if (nextExchange) {
    replyText = `L'échange de ${nextExchange.time} est en attente, volume prévu ${nextExchange.pouch_size_ml} mL. ID: ${nextExchange.exchange_id}`;
  }

  return { content: [{ type: "text", text: replyText }] };
}

/**
 * Tool 2: log_dialysis_exchange
 */
export async function handleLogDialysisExchange(params: LogDialysisExchangeParams) {
  const supabase = getAuthenticatedClient(params.auth_token);

  const ultrafiltration = params.volume_out_ml - params.volume_in_ml;

  // 1. Insert clinical data
  const { error: insertError } = await supabase
    .from("echanges_cliniques")
    .insert({
      exchange_id: params.exchange_id,
      volume_in_ml: params.volume_in_ml,
      volume_out_ml: params.volume_out_ml,
      mood_notes: params.mood_notes
    });

  if (insertError) throw insertError;

  // 2. Update planning to set exchange as completed
  const { error: updateError } = await supabase
    .from("planning_dialyse")
    .update({ status: "completed" })
    .eq("id", params.exchange_id); // Assuming primary key is id. If it's exchange_id, this might need an update depending on schema.

  if (updateError) throw updateError;

  return { 
    content: [{ 
      type: "text", 
      text: `Échange validé avec succès. Ultrafiltration calculée: ${ultrafiltration} mL.` 
    }] 
  };
}

/**
 * Tool 3: flag_emotional_distress
 */
export async function handleFlagEmotionalDistress(params: FlagEmotionalDistressParams) {
  const supabase = getAuthenticatedClient(params.auth_token);

  const { error } = await supabase
    .from("alertes_medecin")
    .insert({
      niveau_urgence: "critique",
      raison: params.reason
    });

  if (error) throw error;

  return { 
    content: [{ 
      type: "text", 
      text: "L'alerte de détresse a été transmise avec succès au médecin traitant." 
    }] 
  };
}

/**
 * Tool 4: notify_medecin
 */
export async function handleNotifyMedecin(params: NotifyMedecinParams) {
  const supabase = getAuthenticatedClient(params.auth_token);

  const { error } = await supabase
    .from("alertes_medecin")
    .insert({
      niveau_urgence: "medium", // or let the DB handle it, but we can set a default
      raison: `Alerte stock médicament: ${params.medication_name}. ${params.message ? params.message : ''} ${params.current_stock !== undefined ? 'Stock actuel: ' + params.current_stock : ''}`.trim()
    });

  if (error) throw error;

  return { 
    content: [{ 
      type: "text", 
      text: "L'alerte de stock a été transmise au médecin traitant avec succès." 
    }] 
  };
}

/**
 * Tool 5: notify_pharmacy
 */
export async function handleNotifyPharmacy(params: NotifyPharmacyParams) {
  const supabase = getAuthenticatedClient(params.auth_token);

  // Note: Depending on the database schema, "alertes_pharmacie" might be another table.
  // We'll assume "alertes_pharmacie" exists with similar structure for the pharmacy notifications.
  const { error } = await supabase
    .from("alertes_pharmacie")
    .insert({
      niveau_urgence: params.urgency || "medium",
      medicament: params.medication_name,
      quantite_necessaire: params.quantity_needed,
      raison: "Alerte stock de médicament transmise via MCP"
    });

  if (error) {
    // If the specific pharmacy table doesn't exist, we might have to use a fallback or throw.
    throw error;
  }

  return { 
    content: [{ 
      type: "text", 
      text: "L'alerte a été transmise à la pharmacie avec succès." 
    }] 
  };
}
