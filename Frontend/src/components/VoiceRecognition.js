import React, { useState } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

function VoiceRecognition({ onOutput, onHistoryUpdate, onTextRecognized }) {
    const [language, setLanguage] = useState('en-US');
    const [isListening, setIsListening] = useState(false);

    const languages = [
        { code: 'en-US', name: 'English' },
        { code: 'hi-IN', name: 'हिंदी (Hindi)' },
        { code: 'ta-IN', name: 'தமிழ் (Tamil)' },
        { code: 'bn-IN', name: 'বাংলা (Bengali)' },
        { code: 'kn-IN', name: 'ಕನ್ನಡ (Kannada)' }
    ];

    const startRecognition = async () => {
        setIsListening(true);
        onOutput('🎤 Listening... Please speak now', 'info');

        try {
            const response = await axios.post(`${API_BASE_URL}/stt`, {
                language: language,
                timeout: 5,
                phrase_timeout: 5
            });
            
            if (response.data.success) {
                onOutput(`🎙️ Recognized: "${response.data.text}"`, 'success');
                onHistoryUpdate('Voice Recognition', response.data.text, language);
                if (onTextRecognized) {
                    onTextRecognized(response.data.text);
                }
            } else {
                onOutput(`❌ Recognition failed: ${response.data.error}`, 'error');
            }
        } catch (error) {
            onOutput(`❌ Error: ${error.response?.data?.error || error.message}`, 'error');
        } finally {
            setIsListening(false);
        }
    };

    const stopRecognition = () => {
        setIsListening(false);
        onOutput('⏹️ Voice recognition stopped', 'info');
    };

    return (
        <div className="card">
            <h3>🎙️ Voice Recognition</h3>
            <p className="card-sub">Speak into the mic for instant recognition</p>
            
            <div className={`status-badge ${isListening ? 'mic-active' : ''}`}>
                {isListening ? '🔴 Listening... Speak now' : '⚪ Ready to listen'}
            </div>
            
            <div className="select-group">
                <label>Recognition Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                    {languages.map(lang => (
                        <option key={lang.code} value={lang.code}>
                            {lang.name}
                        </option>
                    ))}
                </select>
            </div>
            
            <div className="btn-group">
                <button 
                    className="btn-primary" 
                    onClick={startRecognition} 
                    disabled={isListening}
                >
                    🎤 Start Recognition
                </button>
                <button 
                    className="btn-secondary" 
                    onClick={stopRecognition} 
                    disabled={!isListening}
                >
                    ⏹️ Stop Recognition
                </button>
            </div>
            
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#666' }}>
                💡 Tip: Click Start Recognition and speak clearly into your microphone
            </p>
        </div>
    );
}

export default VoiceRecognition;