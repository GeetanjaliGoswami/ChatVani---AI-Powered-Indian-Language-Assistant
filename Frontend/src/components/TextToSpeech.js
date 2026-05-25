import React, { useState } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

function TextToSpeech({ onOutput, onHistoryUpdate }) {
    const [text, setText] = useState('');
    const [language, setLanguage] = useState('en-US');
    const [rate, setRate] = useState(150);
    const [pitch, setPitch] = useState(100);
    const [isLoading, setIsLoading] = useState(false);

    const languages = [
        { code: 'en-US', name: 'English (India)', native: 'English' },
        { code: 'hi-IN', name: 'Hindi', native: 'हिंदी' },
        { code: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
        { code: 'bn-IN', name: 'Bengali', native: 'বাংলা' },
        { code: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' }
    ];

    const convertToSpeech = async () => {
        if (!text.trim()) {
            onOutput('⚠️ Please enter some text for speech synthesis', 'error');
            return;
        }

        setIsLoading(true);
        onOutput('🔊 Processing speech synthesis...', 'info');

        try {
            const response = await axios.post(`${API_BASE_URL}/tts`, {
                text: text,
                language: language,
                rate: rate,
                pitch: pitch,
                mode: 'online'
            });
            
            if (response.data.success) {
                if (response.data.audio_data) {
                    const audio = new Audio('data:audio/mp3;base64,' + response.data.audio_data);
                    audio.play();
                }
                onOutput(`✅ Speech generated: "${text.substring(0, 100)}${text.length > 100 ? '...' : ''}"`, 'success');
                onHistoryUpdate('TTS', text, language);
            } else {
                onOutput(`❌ Error: ${response.data.error || 'Failed to generate speech'}`, 'error');
            }
        } catch (error) {
            onOutput(`❌ Error: ${error.response?.data?.error || error.message}`, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const stopSpeech = async () => {
        try {
            await axios.post(`${API_BASE_URL}/stop-speech`);
            onOutput('⏹️ Speech playback stopped', 'info');
        } catch (error) {
            console.error('Error stopping speech:', error);
        }
    };

    return (
        <div className="card">
            <h3>📢 Text to Speech</h3>
            <p className="card-sub">Convert text to natural Indian-accented speech</p>
            
            <div>
                <label>Enter text for speech synthesis</label>
                <textarea
                    rows="4"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type something in English, Hindi, Tamil, Bengali, or Kannada..."
                />
                <div className="char-counter">{text.length} / 1000 characters</div>
            </div>
            
            <div className="select-group">
                <label>Select Voice / Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                    {languages.map(lang => (
                        <option key={lang.code} value={lang.code}>
                            {lang.native} ({lang.name})
                        </option>
                    ))}
                </select>
            </div>
            
            <div className="slider-group">
                <label>Speed: <span id="speedValue">{rate}</span></label>
                <input 
                    type="range" 
                    min="50" 
                    max="300" 
                    value={rate} 
                    onChange={(e) => setRate(e.target.value)}
                />
            </div>
            
            <div className="slider-group">
                <label>Pitch: <span id="pitchValue">{pitch}</span></label>
                <input 
                    type="range" 
                    min="50" 
                    max="200" 
                    value={pitch} 
                    onChange={(e) => setPitch(e.target.value)}
                />
            </div>
            
            <div className="btn-group">
                <button className="btn-primary" onClick={convertToSpeech} disabled={isLoading}>
                    {isLoading ? '⏳ Processing...' : '🔊 Convert to Speech'}
                </button>
                <button className="btn-secondary" onClick={stopSpeech}>
                    ⏹️ Stop Speech
                </button>
            </div>
        </div>
    );
}

export default TextToSpeech;