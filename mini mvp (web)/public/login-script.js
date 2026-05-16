// Initialize Lucide Icons
lucide.createIcons();

// Tab Switching Logic
const tabs = document.querySelectorAll('.tab');
const helperText = document.querySelector('.helper-text');
const qrScanBox = document.querySelector('.qr-scan-box');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        // Remove active class from all tabs
        tabs.forEach(t => t.classList.remove('active'));
        // Add active class to clicked tab
        tab.classList.add('active');

        // Update content based on tab
        const tabType = tab.getAttribute('data-tab');
        if (tabType === 'personnel') {
            helperText.textContent = "Accès réservé au personnel médical et administratif";
            qrScanBox.style.display = 'none';
        } else {
            helperText.textContent = "Le code vous a été remis par votre centre de dialyse lors de l'inscription";
            qrScanBox.style.display = 'flex';
        }
    });
});

// Password Visibility Toggle
const toggleBtn = document.querySelector('.toggle-password');
const passwordInput = document.getElementById('patientCode');

toggleBtn.addEventListener('click', () => {
    const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    
    // Update icon
    const icon = toggleBtn.querySelector('i');
    if (type === 'text') {
        icon.setAttribute('data-lucide', 'eye');
    } else {
        icon.setAttribute('data-lucide', 'eye-off');
    }
    lucide.createIcons();
});

// Mock Login Redirect
const loginBtn = document.getElementById('loginBtn');
loginBtn.addEventListener('click', () => {
    const activeTab = document.querySelector('.tab.active').getAttribute('data-tab');
    if (activeTab === 'personnel') {
        window.location.href = 'doctor-board.html'; // Doctor/Staff view
    } else {
        window.location.href = 'patient-home.html'; // Patient view
    }
});
