import React from 'react';
import { FaHome, FaVolumeUp, FaMicrophone, FaHistory, FaCog } from 'react-icons/fa';

function Sidebar({ activeTab, setActiveTab }) {
    const menuItems = [
        { id: 'home', name: 'Home', icon: <FaHome /> },
        { id: 'tts', name: 'Text to Speech', icon: <FaVolumeUp /> },
        { id: 'stt', name: 'Voice Recognition', icon: <FaMicrophone /> },
        { id: 'history', name: 'History', icon: <FaHistory /> },
        { id: 'settings', name: 'Settings', icon: <FaCog /> }
    ];

    return (
        <aside className="sidebar">
            <div className="logo">
                <h2>🎙️ भाषाMitra</h2>
                <p>Indian Language Speech Suite</p>
            </div>
            <ul className="nav-menu">
                {menuItems.map(item => (
                    <li 
                        key={item.id}
                        className={activeTab === item.id ? 'active' : ''}
                        onClick={() => setActiveTab(item.id)}
                    >
                        {item.icon} {item.name}
                    </li>
                ))}
            </ul>
            <div className="lang-section">
                <p>🌐 Multilingual Support</p>
                <div className="current-lang">English | हिंदी | தமிழ் | বাংলা | ಕನ್ನಡ</div>
            </div>
        </aside>
    );
}

export default Sidebar;