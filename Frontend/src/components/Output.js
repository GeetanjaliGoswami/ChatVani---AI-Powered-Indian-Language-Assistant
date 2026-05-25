import React from 'react';

function Output({ message, type }) {
    const getIcon = () => {
        switch(type) {
            case 'success': return '✅';
            case 'error': return '❌';
            case 'info': return 'ℹ️';
            default: return '📋';
        }
    };

    const getColor = () => {
        switch(type) {
            case 'success': return '#10b981';
            case 'error': return '#ef4444';
            case 'info': return '#3b82f6';
            default: return '#64748b';
        }
    };

    return (
        <div className="card">
            <h3>📋 Output</h3>
            <p className="card-sub">Your results will appear here</p>
            <div className="output-box" style={{ borderLeft: `4px solid ${getColor()}` }}>
                {message || 'Output will be displayed here...'}
            </div>
        </div>
    );
}

export default Output;