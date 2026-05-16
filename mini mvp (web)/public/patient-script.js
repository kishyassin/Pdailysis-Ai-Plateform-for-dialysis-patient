// Initialize Lucide Icons
lucide.createIcons();

const CURRENT_PATIENT_ID = "FDAILA"; // Mocked logged in patient

// Date management
const dateEl = document.getElementById('currentDate');
const now = new Date();
const todayStr = now.toISOString().split('T')[0];
const options = { weekday: 'long', day: 'numeric', month: 'long' };
if (dateEl) {
    dateEl.textContent = `Aujourd'hui, ${now.toLocaleDateString('fr-FR', options)}`;
}

// Check for Morning Form
async function checkMorningForm() {
    const morningModal = document.getElementById('morningModal');
    if (!morningModal) return;

    const existingBilan = await DataManager.getMorningForm(CURRENT_PATIENT_ID, todayStr);

    if (!existingBilan) {
        setTimeout(() => {
            morningModal.classList.add('active');
        }, 1000);
    }
}

// Handle Morning Form Submission
const mForm = document.getElementById('morningForm');
if (mForm) {
    mForm.onsubmit = async (e) => {
        e.preventDefault();
        const formData = {
            weight: document.getElementById('mWeight').value,
            bp: document.getElementById('mBP').value,
            diurese: document.getElementById('mDiurese').value,
            oedemes: document.getElementById('mOedemes').value
        };

        await DataManager.saveMorningForm(CURRENT_PATIENT_ID, todayStr, formData);
        document.getElementById('morningModal').classList.remove('active');
        alert('Bilan matinal enregistré. Merci !');
        location.reload();
    };
}

// Render Prescriptions
async function renderPrescriptions() {
    const listContainer = document.querySelector('.prescription-list');
    if (!listContainer) return;

    listContainer.innerHTML = '';
    
    const prescriptions = await DataManager.getPrescriptions(CURRENT_PATIENT_ID);
    
    // Sort by time
    prescriptions.sort((a, b) => a.time.localeCompare(b.time));

    prescriptions.forEach(p => {
        const card = document.createElement('div');
        card.className = `prescription-card ${p.status}`;
        
        const dotColor = p.status === 'completed' ? 'green' : 'blue';
        const statusLabel = p.status === 'completed' ? 'TERMINÉ' : 'EN ATTENTE';
        const badgeClass = p.status === 'completed' ? 'success' : 'warning';

        let detailsHtml = '';
        if (p.status === 'pending') {
            detailsHtml = `
                <div class="card-details">
                    <div class="detail-row">
                        <div class="detail-col">
                            <span class="label">Type de poche</span>
                            <div class="value-with-dot">
                                <span class="dot green"></span>
                                <span class="value">${p.type}</span>
                            </div>
                        </div>
                        <div class="detail-col right">
                            <span class="label">Volume</span>
                            <span class="value bold">${p.volume}</span>
                        </div>
                    </div>
                    <div class="detail-row">
                        <div class="detail-col">
                            <span class="label">Temps d'échange</span>
                            <span class="value">Prévu à ${p.time}</span>
                        </div>
                        <div class="detail-col right">
                            <span class="label">Action</span>
                            <button class="action-btn-primary" onclick="startExchange(${p.id})">Effectuer</button>
                        </div>
                    </div>
                </div>
            `;
        }

        card.innerHTML = `
            <div class="card-summary">
                <div class="time-info">
                    <span class="dot ${dotColor}"></span>
                    <span class="time">${p.time}</span>
                </div>
                <span class="status-badge ${badgeClass}">${statusLabel}</span>
            </div>
            ${detailsHtml}
        `;

        listContainer.appendChild(card);
    });
}

window.startExchange = (id) => {
    localStorage.setItem('current_exchange_id', id);
    window.location.href = 'exchange-details.html';
};

// Logout
const logoutBtn = document.querySelector('.logout-btn');
if (logoutBtn) {
    logoutBtn.onclick = () => {
        window.location.href = 'login.html';
    };
}

// Voice Command Assistance (Darija)
const voiceBtn = document.querySelector('.voice-btn');
const toolbox = document.getElementById('voiceToolbox');
const transcriptText = document.getElementById('transcriptText');

if (window.VoiceAssistant) {
    VoiceAssistant.init({
        onStart: () => {
            voiceBtn.style.backgroundColor = '#ef4444'; 
            voiceBtn.classList.add('pulse');
            toolbox.classList.add('active');
            transcriptText.textContent = 'Bda thdr...';
            transcriptText.style.color = '#64748b';
        },
        onEnd: () => {
            voiceBtn.style.backgroundColor = '#007bff';
            voiceBtn.classList.remove('pulse');
            setTimeout(() => toolbox.classList.remove('active'), 3000);
        },
        onTranscriptUpdate: (text) => {
            transcriptText.textContent = text;
            transcriptText.style.color = '#1e293b';
        },
        onResult: (result) => {
            if (result.intent === 'fill_morning') {
                const modal = document.getElementById('morningModal');
                if (modal) modal.classList.add('active');

                if (result.data.weight) document.getElementById('mWeight').value = result.data.weight;
                if (result.data.bp) document.getElementById('mBP').value = result.data.bp;
                
                // Since it's already saved on backend, we could reload after speech
                setTimeout(() => {
                    if (!window.speechSynthesis.speaking) {
                        // location.reload(); // Optional: reload to show updated vitals
                    }
                }, 3000);
            }
        },
        onError: (err) => {
            voiceBtn.style.backgroundColor = '#007bff';
            voiceBtn.classList.remove('pulse');
            transcriptText.textContent = 'Error: ' + err;
            transcriptText.style.color = '#ef4444';
        }
    });

    voiceBtn.addEventListener('click', () => {
        if (!VoiceAssistant.recognition) {
            transcriptOverlay.classList.add('active');
            transcriptOverlay.querySelector('.text').textContent = 'Please use Chrome or Edge for voice.';
            return;
        }
        if (VoiceAssistant.isListening) {
            VoiceAssistant.stop();
        } else {
            const context = document.getElementById('morningModal').classList.contains('active') ? 'morning' : 'general';
            VoiceAssistant.start(context);
        }
    });
}

checkMorningForm();
renderPrescriptions();
