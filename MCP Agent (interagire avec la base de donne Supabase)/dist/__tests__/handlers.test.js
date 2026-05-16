import test, { mock } from "node:test";
import assert from "node:assert";
// Mock implementation for getAuthenticatedClient
const mockSupabase = {
    rpc: async (...args) => { },
    from: (...args) => mockSupabase,
    insert: async (...args) => { },
    update: (...args) => mockSupabase,
    eq: async (...args) => { }
};
mock.module("../db/supabaseClient.js", {
    namedExports: {
        getAuthenticatedClient: () => mockSupabase
    }
});
// Dynamically import handlers AFTER mocking its dependencies
const handlers = await import("../tools/metrics/handlers.js");
test("MCP Tool Handlers API Scenarios", async (t) => {
    await t.test("Scenario 1: get_patient_schedule - returns next pending exchange", async () => {
        mockSupabase.rpc = async (rpcName, args) => {
            assert.strictEqual(rpcName, "get_patient_schedule");
            assert.strictEqual(args.target_date, "2026-04-14");
            return {
                data: {
                    exchanges: [
                        { time: "09:00:00", status: "completed", exchange_id: "id1", pouch_size_ml: 1800 },
                        { time: "13:00:00", status: "pending", exchange_id: "id2", pouch_size_ml: 1800 }
                    ]
                },
                error: null
            };
        };
        const params = { auth_token: "fake_token", target_date: "2026-04-14" };
        const response = await handlers.handleGetPatientSchedule(params);
        assert.ok(response.content[0].text.includes("L'échange de 13:00:00 est en attente"));
        assert.ok(response.content[0].text.includes("volume prévu 1800 mL"));
        assert.ok(response.content[0].text.includes("ID: id2"));
    });
    await t.test("Scenario 2: log_dialysis_exchange - logs exchange and calculates ultrafiltration", async () => {
        let insertedData;
        mockSupabase.insert = async (data) => {
            insertedData = data;
            return { error: null };
        };
        mockSupabase.eq = async (column, value) => {
            assert.strictEqual(column, "id");
            assert.strictEqual(value, "123-abc");
            return { error: null };
        };
        const params = {
            auth_token: "fake_token",
            exchange_id: "123-abc",
            volume_in_ml: 1800,
            volume_out_ml: 2000,
            mood_notes: "Feeling good"
        };
        const response = await handlers.handleLogDialysisExchange(params);
        assert.strictEqual(insertedData.exchange_id, "123-abc");
        assert.strictEqual(insertedData.volume_in_ml, 1800);
        assert.strictEqual(insertedData.volume_out_ml, 2000);
        assert.ok(response.content[0].text.includes("Ultrafiltration calculée: 200 mL"));
    });
    await t.test("Scenario 3: flag_emotional_distress - logs critical incident", async () => {
        let insertedAlert;
        mockSupabase.insert = async (data) => {
            insertedAlert = data;
            return { error: null };
        };
        const params = {
            auth_token: "fake_token",
            reason: "Patient expresses desire to stop treatment"
        };
        const response = await handlers.handleFlagEmotionalDistress(params);
        assert.strictEqual(insertedAlert.niveau_urgence, "critique");
        assert.strictEqual(insertedAlert.raison, "Patient expresses desire to stop treatment");
        assert.ok(response.content[0].text.includes("L'alerte de détresse a été transmise avec succès"));
    });
    await t.test("Scenario 4: notify_medecin - logs medication stock alert to doctor", async () => {
        let insertedAlert;
        mockSupabase.insert = async (data) => {
            insertedAlert = data;
            return { error: null };
        };
        const params = {
            auth_token: "fake_token",
            medication_name: "Epoetin alfa",
            current_stock: 2,
            message: "Running low"
        };
        const response = await handlers.handleNotifyMedecin(params);
        assert.strictEqual(insertedAlert.niveau_urgence, "medium");
        assert.ok(insertedAlert.raison.includes("Epoetin alfa"));
        assert.ok(insertedAlert.raison.includes("Running low"));
        assert.ok(insertedAlert.raison.includes("Stock actuel: 2"));
        assert.ok(response.content[0].text.includes("transmise au médecin traitant avec succès"));
    });
    await t.test("Scenario 5: notify_pharmacy - logs medication stock shortage to pharmacy", async () => {
        let insertedAlert;
        mockSupabase.insert = async (data) => {
            insertedAlert = data;
            return { error: null };
        };
        const params = {
            auth_token: "fake_token",
            medication_name: "Heparin",
            quantity_needed: 10,
            urgency: "critical"
        };
        const response = await handlers.handleNotifyPharmacy(params);
        assert.strictEqual(insertedAlert.niveau_urgence, "critical");
        assert.strictEqual(insertedAlert.medicament, "Heparin");
        assert.strictEqual(insertedAlert.quantite_necessaire, 10);
        assert.ok(response.content[0].text.includes("transmise à la pharmacie avec succès"));
    });
});
