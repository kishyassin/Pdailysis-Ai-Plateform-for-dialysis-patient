// Initialize Lucide Icons
lucide.createIcons();

const patientList = document.getElementById('patientList');
const searchInput = document.getElementById('patientSearch');

// Render Patients from Backend
async function renderPatients(filter = '') {
    patientList.innerHTML = '';
    const patients = await DataManager.getPatients();
    
    const filteredPatients = patients.filter(p => 
        p.name.toLowerCase().includes(filter.toLowerCase())
    );

    filteredPatients.forEach((patient, index) => {
        const card = document.createElement('div');
        card.className = 'patient-card';
        card.style.animationDelay = `${index * 0.1}s`;

        card.innerHTML = `
            <div class="card-header">
                <div class="patient-info">
                    <h2>${patient.name}</h2>
                    <div class="status-indicator">
                        <span class="dot ${patient.statusClass}"></span>
                        ${patient.status}
                    </div>
                </div>
                <div class="card-actions">
                    <button class="action-btn msg" aria-label="Message">
                        <i data-lucide="message-square"></i>
                    </button>
                    <button class="action-btn call" aria-label="Appeler">
                        <i data-lucide="phone"></i>
                    </button>
                </div>
            </div>

            <div class="badge-group">
                <div class="badge green">${patient.badges[0]}</div>
                <div class="badge teal">${patient.badges[1]}</div>
                <div class="badge orange">${patient.badges[2]}</div>
                <div class="badge red">${patient.badges[3]}</div>
            </div>

            <div class="card-footer">
                <div class="vitals">
                    <div class="vital-item">
                        <i data-lucide="monitor" class="vital-icon weight"></i>
                        <span class="vital-value">${patient.weight}</span>
                    </div>
                    <div class="vital-item">
                        <i data-lucide="heart" class="vital-icon heart"></i>
                        <span class="vital-value">${patient.bp}</span>
                    </div>
                </div>
                <div class="updated-time">Mis à jour ${patient.updated}</div>
            </div>
        `;

        patientList.appendChild(card);
    });

    lucide.createIcons();
}

// Search functionality
searchInput.addEventListener('input', (e) => {
    renderPatients(e.target.value);
});

// Modal Logic
const modal = document.getElementById('prescriptionModal');
const openBtn = document.getElementById('openAddPrescription');
const closeBtn = document.querySelector('.close-modal');
const form = document.getElementById('prescriptionForm');

if (openBtn) {
    openBtn.onclick = () => modal.classList.add('active');
    closeBtn.onclick = () => modal.classList.remove('active');
    window.onclick = (event) => { if (event.target == modal) modal.classList.remove('active'); }

    form.onsubmit = async (e) => {
        e.preventDefault();
        const patientId = document.getElementById('pPatient').value;
        const prescription = {
            time: document.getElementById('pTime').value,
            type: document.getElementById('pType').value,
            volume: document.getElementById('pVolume').value + ' mL'
        };

        await DataManager.addPrescription(patientId, prescription);
        modal.classList.remove('active');
        form.reset();
        alert('Prescription créée avec succès !');
        renderPatients();
    };
}

// Initial render
renderPatients();
