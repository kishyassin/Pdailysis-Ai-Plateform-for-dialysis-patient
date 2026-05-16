/**
 * VoiceAssistant module for PDailySIS
 * Handles Darija STT and TTS
 */

const VoiceAssistant = {
    recognition: (window.SpeechRecognition || window.webkitSpeechRecognition) ? new (window.SpeechRecognition || window.webkitSpeechRecognition)() : null,
    isListening: false,
    context: 'general',

    init(options = {}) {
        if (!this.recognition) {
            console.error('Speech recognition not supported in this browser.');
            if (options.onError) options.onError('Browser not supported. Please use Google Chrome or Microsoft Edge.');
            return;
        }

        this.recognition.lang = 'ar-MA';
        this.recognition.continuous = true; // Keep listening to show real-time progress
        this.recognition.interimResults = true;

        this.recognition.onstart = () => {
            this.isListening = true;
            if (options.onStart) options.onStart();
        };

        this.recognition.onend = () => {
            this.isListening = false;
            if (options.onEnd) options.onEnd();
        };

        this.recognition.onerror = (event) => {
            this.isListening = false;
            console.error('Speech recognition error', event.error);
            if (options.onError) options.onError(event.error);
        };

        this.recognition.onresult = async (event) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }

            // Provide real-time feedback via callback
            if (options.onTranscriptUpdate) {
                options.onTranscriptUpdate(finalTranscript || interimTranscript);
            }

            if (finalTranscript) {
                console.log('Final Transcript:', finalTranscript);
                this.stop(); // Stop manually once we have a final result to process
                
                try {
                    const response = await fetch('/api/voice-process', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            transcript: finalTranscript, 
                            patientId: "FDAILA" 
                        })
                    });
                    
                    const result = await response.json();
                    
                    if (result.speechResponse) {
                        this.speak(result.speechResponse);
                    }

                    if (options.onResult) options.onResult(result);

                } catch (err) {
                    console.error('Voice processing error:', err);
                    if (options.onError) options.onError(err);
                }
            }
        };
    },

    start(context = 'general') {
        if (!this.recognition) return;
        this.context = context;
        try {
            this.recognition.start();
        } catch (e) {
            console.warn('Recognition already started');
        }
    },

    stop() {
        if (!this.recognition) return;
        this.recognition.stop();
    },

    speak(text) {
        if (!('speechSynthesis' in window)) return;
        
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA'; // Use Arabic for TTS
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        
        window.speechSynthesis.speak(utterance);
    }
};

window.VoiceAssistant = VoiceAssistant;
