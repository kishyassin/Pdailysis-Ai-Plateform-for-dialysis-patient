// Initialize Lucide Icons
lucide.createIcons();

// Form Submission
const finishBtn = document.getElementById('finishExchange');
if (finishBtn) {
    finishBtn.addEventListener('click', async () => {
        const volEntree = document.getElementById('volEntree').value;
        const volSortie = document.getElementById('volSortie').value;
        const exchangeId = localStorage.getItem('current_exchange_id');

        if (!volEntree || !volSortie) {
            alert('Veuillez remplir les champs obligatoires (Volume entrée et sortie).');
            return;
        }

        if (exchangeId && window.DataManager) {
            await DataManager.completePrescription(parseInt(exchangeId), {
                volEntree,
                volSortie,
                timestamp: new Date().toISOString()
            });
            localStorage.removeItem('current_exchange_id');
        }

        alert(`Échange terminé avec succès !\nVolume Entrée: ${volEntree}ml\nVolume Sortie: ${volSortie}ml`);
        
        // Redirect back to home
        window.location.href = 'patient-home.html';
    });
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
            if (result.intent === 'fill_exchange') {
                if (result.data.volEntree) document.getElementById('volEntree').value = result.data.volEntree;
                if (result.data.volSortie) document.getElementById('volSortie').value = result.data.volSortie;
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
            VoiceAssistant.start('exchange');
        }
    });
} else {
    voiceBtn.addEventListener('click', () => {
        alert('La reconnaissance vocale n\'est pas supportée par votre navigateur.');
    });
}
