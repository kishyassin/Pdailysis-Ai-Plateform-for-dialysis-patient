/**
 * Data Manager for PDailySIS (Node.js Version)
 * Communicates with the Express backend via Fetch API.
 */

const DataManager = {
    // Patient Methods
    async getPatients() {
        const response = await fetch('/api/patients');
        return await response.json();
    },

    // Prescription Methods
    async getPrescriptions(patientId) {
        const response = await fetch(`/api/prescriptions/${patientId}`);
        return await response.json();
    },

    async addPrescription(patientId, prescription) {
        const response = await fetch('/api/prescriptions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ patientId, ...prescription })
        });
        return await response.json();
    },

    async completePrescription(id, details) {
        const response = await fetch(`/api/prescriptions/${id}/complete`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(details)
        });
        return await response.json();
    },

    // Daily Log Methods
    async saveMorningForm(patientId, date, formData) {
        const response = await fetch(`/api/daily-log/${patientId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, morningForm: formData })
        });
        return await response.json();
    },

    async getMorningForm(patientId, date) {
        const response = await fetch(`/api/daily-log/${patientId}/${date}`);
        const log = await response.json();
        return log ? log.morningForm : null;
    }
};

window.DataManager = DataManager;
