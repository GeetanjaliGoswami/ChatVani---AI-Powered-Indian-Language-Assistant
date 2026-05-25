import React from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

function History({ history, onOutput, onHistoryClear, onSelectText }) {
    const clearHistory = async () => {
        try {
            await axios.delete(`${API_BASE_URL}/history`);
            onHistoryClear();
            onOutput('🗑️ History cleared successfully', 'success');
        } catch (error) {
            onOutput(`❌ Error clearing history: ${error.message}`, 'error');
        }
    };

    const getTypeIcon = (type) => {
        return type === 'TTS' ? '🔊' : '🎙️';
    };

    return (
        <div className="card">
            <h3>📜 Speech History</h3>
            <p className="card-sub">Recent TTS and voice recognition entries</p>
            
            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {history.length === 0 ? (
                    <div className="history-item">
                        ✨ No history yet. Generate some speech!
                    </div>
                ) : (
                    history.map((item) => (
                        <div 
                            key={item.id} 
                            className="history-item"
                            onClick={() => onSelectText && onSelectText(item.content)}
                            style={{ cursor: 'pointer' }}
                        >
                            <strong>{getTypeIcon(item.type)} {item.type}</strong>
                            <span style={{ float: 'right', fontSize: '0.7rem', color: '#888' }}>
                                {new Date(item.timestamp).toLocaleString()}
                            </span>
                            <br/>
                            <small>{item.content.substring(0, 150)}</small>
                            {item.language && (
                                <span style={{ fontSize: '0.7rem', color: '#0284c7', marginLeft: '0.5rem' }}>
                                    [{item.language}]
                                </span>
                            )}
                        </div>
                    ))
                )}
            </div>
            
            {history.length > 0 && (
                <button className="btn-secondary" onClick={clearHistory} style={{ marginTop: '1rem' }}>
                    🗑️ Clear All History
                </button>
            )}
        </div>
    );
}

export default History;