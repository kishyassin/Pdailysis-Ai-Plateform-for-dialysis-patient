const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// Gemini Setup
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "dummy_key");
const model = genAI.getGenerativeModel({ 
    model: "gemini-1.5-flash",
    systemInstruction: "You are a medical assistant for peritoneal dialysis patients. You speak Darija (Moroccan Arabic) and help them fill their medical logs. Use the provided tools to fetch their schedule or save their metrics (weight, blood pressure, or exchange volumes). Always respond in Darija with a friendly tone. If you save metrics, confirm what you saved. If you fetch the schedule, list the next pending tasks."
});

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize data if file doesn't exist
const initialData = {
    patients: [
        {
            id: "FDAILA",
            name: "FDAILA AIT MHAND",
            status: "Stable",
            statusClass: "stable",
            weight: "77 Kg",
            bp: "126/76",
            updated: "il y a 2 heures",
            badges: [1, 0, 2, 0]
        },
        {
            id: "ZAOUAK",
            name: "EL HASSAN ZAOUAK",
            status: "Stable",
            statusClass: "stable",
            weight: "82 Kg",
            bp: "130/80",
            updated: "il y a 4 heures",
            badges: [1, 0, 2, 0]
        }
    ],
    prescriptions: [
        {
            id: 1,
            patientId: "FDAILA",
            time: "09:00",
            type: "Poche STAYSAFE 1,5% 2L",
            volume: "2000 mL",
            status: "completed"
        },
        {
            id: 2,
            patientId: "FDAILA",
            time: "13:00",
            type: "Poche STAYSAFE 2,3% 2L",
            volume: "1800 mL",
            status: "pending"
        }
    ],
    dailyLogs: {}
};

function readData() {
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
        return initialData;
    }
    return JSON.parse(fs.readFileSync(DATA_FILE));
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// MCP-style Tools
const mcpTools = {
    get_today_schedule: ({ patientId }) => {
        const data = readData();
        const prescriptions = data.prescriptions.filter(p => p.patientId === patientId);
        return { prescriptions };
    },
    save_metrics: ({ patientId, metricType, values }) => {
        const data = readData();
        if (metricType === 'exchange') {
            const pending = data.prescriptions.find(p => p.patientId === patientId && p.status === 'pending');
            if (pending) {
                pending.status = 'completed';
                pending.details = values;
                saveData(data);
                return { success: true, message: "Exchange details saved successfully", data: pending };
            }
        } else if (metricType === 'morning') {
            const today = new Date().toISOString().split('T')[0];
            if (!data.dailyLogs[patientId]) data.dailyLogs[patientId] = {};
            data.dailyLogs[patientId][today] = { morningForm: values };
            
            const patient = data.patients.find(p => p.id === patientId);
            if (patient) {
                patient.weight = `${values.weight} Kg`;
                patient.bp = values.bp;
                patient.updated = "à l'instant";
            }
            saveData(data);
            return { success: true, message: "Morning metrics saved successfully" };
        }
        return { success: false, error: "Task not found or invalid type" };
    }
};

// API Endpoints
app.get('/api/patients', (req, res) => {
    const data = readData();
    res.json(data.patients);
});

app.get('/api/prescriptions/:patientId', (req, res) => {
    const { patientId } = req.params;
    const data = readData();
    const filtered = data.prescriptions.filter(p => p.patientId === patientId);
    res.json(filtered);
});

app.post('/api/prescriptions', (req, res) => {
    const data = readData();
    const newP = {
        id: Date.now(),
        status: "pending",
        ...req.body
    };
    data.prescriptions.push(newP);
    saveData(data);
    res.status(201).json(newP);
});

app.patch('/api/prescriptions/:id/complete', (req, res) => {
    const { id } = req.params;
    const data = readData();
    const p = data.prescriptions.find(p => p.id === parseInt(id));
    if (p) {
        p.status = "completed";
        p.details = req.body;
        saveData(data);
        res.json(p);
    } else {
        res.status(404).json({ error: "Prescription not found" });
    }
});

app.post('/api/daily-log/:patientId', (req, res) => {
    const { patientId } = req.params;
    const { date, morningForm } = req.body;
    const data = readData();
    
    if (!data.dailyLogs[patientId]) data.dailyLogs[patientId] = {};
    data.dailyLogs[patientId][date] = { morningForm };

    // Update patient vitals in the list for doctor view
    const patient = data.patients.find(p => p.id === patientId);
    if (patient) {
        patient.weight = `${morningForm.weight} Kg`;
        patient.bp = morningForm.bp;
        patient.updated = "à l'instant";
    }

    saveData(data);
    res.json({ success: true });
});

app.get('/api/daily-log/:patientId/:date', (req, res) => {
    const { patientId, date } = req.params;
    const data = readData();
    const log = data.dailyLogs[patientId]?.[date];
    res.json(log || null);
});

// Voice AI Agent for Darija Processing (Gemini Powered)
app.post('/api/voice-process', async (req, res) => {
    const { transcript, patientId = "FDAILA" } = req.body;
    
    const patientContext = `Current Patient ID: ${patientId}. `;
    console.log(`Gemini processing transcript: "${transcript}" for patient: ${patientId}`);

    try {
        const chat = model.startChat({
            history: [
                { role: "user", parts: [{ text: `I am patient ${patientId}.` }] },
                { role: "model", parts: [{ text: "Salam! Ana m3ak bach n-3awnek f'l'medical log d'yalek. Chnou bghiti ndir l'youm?" }] }
            ],
            tools: [
                {
                    functionDeclarations: [
                        {
                            name: "get_today_schedule",
                            description: "Get the patient's dialysis exchange schedule and prescriptions for today",
                            parameters: {
                                type: "OBJECT",
                                properties: {
                                    patientId: { type: "STRING", description: "The unique ID of the patient" }
                                },
                                required: ["patientId"]
                            }
                        },
                        {
                            name: "save_metrics",
                            description: "Save patient health metrics like weight, blood pressure, or dialysis exchange volumes",
                            parameters: {
                                type: "OBJECT",
                                properties: {
                                    patientId: { type: "STRING" },
                                    metricType: { type: "STRING", enum: ["morning", "exchange"] },
                                    values: { 
                                        type: "OBJECT",
                                        properties: {
                                            weight: { type: "STRING" },
                                            bp: { type: "STRING" },
                                            volEntree: { type: "NUMBER" },
                                            volSortie: { type: "NUMBER" },
                                            pouchColor: { type: "STRING" }
                                        }
                                    }
                                },
                                required: ["patientId", "metricType", "values"]
                            }
                        }
                    ]
                }
            ]
        });

        let result = await chat.sendMessage(transcript);
        let response = result.response;
        let toolCalls = response.functionCalls();

        let intent = "chat";
        let actionData = {};

        if (toolCalls && toolCalls.length > 0) {
            const call = toolCalls[0];
            console.log(`Gemini calling tool: ${call.name}`, call.args);
            
            const toolResult = mcpTools[call.name](call.args);
            
            // Send tool result back to Gemini for final response
            result = await chat.sendMessage([{
                functionResponse: {
                    name: call.name,
                    response: toolResult
                }
            }]);
            
            response = result.response;
            intent = call.name === 'save_metrics' ? (call.args.metricType === 'morning' ? 'fill_morning' : 'fill_exchange') : 'query_prescription';
            actionData = call.args.values || toolResult;
        }

        res.json({
            intent,
            data: actionData,
            speechResponse: response.text(),
            originalTranscript: transcript
        });

    } catch (err) {
        console.error('Gemini processing error:', err);
        res.status(500).json({ error: "Gemini error", message: err.message });
    }
});

// Final catch-all handler for SPA routing
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
