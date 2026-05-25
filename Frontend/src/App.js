import React, { useState, useEffect, useRef } from 'react';

function App() {
    // ========== STATE VARIABLES ==========
    const [activeTab, setActiveTab] = useState('home');
    const [ttsText, setTtsText] = useState('');
    const [ttsLanguage, setTtsLanguage] = useState('en-IN');
    const [speed, setSpeed] = useState(1.0);
    const [pitch, setPitch] = useState(1.0);
    const [sttLanguage, setSttLanguage] = useState('en-IN');
    const [isListening, setIsListening] = useState(false);
    const [output, setOutput] = useState('Output will be displayed here...');
    const [status, setStatus] = useState('Ready');
    
    // Chatbot state variables
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [isChatOpen, setIsChatOpen] = useState(true);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [password, setPassword] = useState('');
    const [showPasswordModal, setShowPasswordModal] = useState(true);
    const [passwordError, setPasswordError] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    
    // Document upload state
    const [uploadedFile, setUploadedFile] = useState(null);
    const [fileContent, setFileContent] = useState('');
    const fileInputRef = useRef(null);
    
    // Chat history storage
    const [chatSessions, setChatSessions] = useState([]);
    const [currentSessionId, setCurrentSessionId] = useState(null);
    const [showHistoryPanel, setShowHistoryPanel] = useState(false);
    
    // Other state
    const [isLoading, setIsLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const [charCount, setCharCount] = useState(0);
    const [favorites, setFavorites] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isDarkMode, setIsDarkMode] = useState(true);

    // ========== AUTO-MINIMIZE CHATBOT ==========
    useEffect(() => {
        if (activeTab === 'tts' || activeTab === 'stt' || activeTab === 'history') {
            setIsChatOpen(false);
        }
    }, [activeTab]);

    // ========== LOAD CHAT SESSIONS ==========
    useEffect(() => {
        const savedSessions = localStorage.getItem('chatSessions');
        if (savedSessions) {
            const sessions = JSON.parse(savedSessions);
            setChatSessions(sessions);
        }
    }, []);

    const saveChatSessions = (sessions) => {
        localStorage.setItem('chatSessions', JSON.stringify(sessions));
        setChatSessions(sessions);
    };

    const createNewSession = () => {
        const newSession = {
            id: Date.now(),
            name: `Chat ${new Date().toLocaleString()}`,
            messages: [],
            timestamp: new Date().toISOString(),
        };
        const updatedSessions = [newSession, ...chatSessions];
        saveChatSessions(updatedSessions);
        setCurrentSessionId(newSession.id);
        setChatMessages([]);
        setFileContent('');
        setUploadedFile(null);
        showToast('New chat session created', 'success');
        setTimeout(() => {
            setChatMessages([{
                id: Date.now(),
                sender: 'bot',
                message: "👋 Hello! I'm Geetanjali's Assistant. How can I help you today?\n\nYou can ask me questions, search the web, upload documents, or use voice input!",
                time: new Date().toLocaleTimeString()
            }]);
        }, 100);
    };

    const loadSession = (session) => {
        setCurrentSessionId(session.id);
        setChatMessages(session.messages || []);
        showToast(`Loaded: ${session.name}`, 'info');
        setIsChatOpen(true);
    };

    const deleteSession = (sessionId) => {
        const updatedSessions = chatSessions.filter(s => s.id !== sessionId);
        saveChatSessions(updatedSessions);
        if (currentSessionId === sessionId) {
            if (updatedSessions.length > 0) {
                loadSession(updatedSessions[0]);
            } else {
                setCurrentSessionId(null);
                setChatMessages([]);
            }
        }
        showToast('Chat session deleted', 'info');
    };

    const saveCurrentChat = () => {
        if (currentSessionId) {
            const updatedSessions = chatSessions.map(session => 
                session.id === currentSessionId 
                    ? { ...session, messages: chatMessages, timestamp: new Date().toISOString() }
                    : session
            );
            saveChatSessions(updatedSessions);
            showToast('Chat saved', 'success');
        } else if (chatMessages.length > 0) {
            createNewSession();
        }
    };

    // ========== DOCUMENT UPLOAD ==========
    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        
        setUploadedFile(file);
        
        try {
            let content = '';
            if (file.type === 'text/plain') {
                const text = await file.text();
                content = text.substring(0, 1000);
            } else {
                content = `File: "${file.name}"\nType: ${file.type}\nSize: ${(file.size / 1024).toFixed(2)} KB`;
            }
            setFileContent(content);
            
            const fileMessage = `📎 File uploaded: ${file.name}\n📄 Type: ${file.type}\n📊 Size: ${(file.size / 1024).toFixed(2)} KB\n\nYou can now ask me questions about this document!`;
            
            setChatMessages(prev => [...prev, {
                id: Date.now(),
                sender: 'bot',
                message: fileMessage,
                time: new Date().toLocaleTimeString()
            }]);
            showToast(`File "${file.name}" uploaded`, 'success');
        } catch (error) {
            showToast('Failed to read file', 'error');
        }
    };

    // ========== VOICE INPUT ==========
    const startVoiceInput = () => {
        if (!('webkitSpeechRecognition' in window)) {
            showToast('Browser not supported. Please use Chrome.', 'error');
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        
        recognition.onstart = () => showToast('Speak now...', 'info');
        recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            setChatInput(text);
            showToast(`Said: "${text}"`, 'success');
            setTimeout(() => handleChatSubmitWithText(text), 100);
        };
        recognition.onerror = () => showToast('Voice error', 'error');
        recognition.start();
    };

    const handleChatSubmitWithText = (text) => {
        if (!text.trim()) return;
        const userMessage = text.trim();
        setChatMessages(prev => [...prev, {
            id: Date.now(),
            sender: 'user',
            message: userMessage,
            time: new Date().toLocaleTimeString()
        }]);
        setChatInput("");
        processBotResponse(userMessage);
    };

    // ========== SEARCH WEB ==========
    const searchWebAndGetAnswer = async (query) => {
        try {
            const encodedQuery = encodeURIComponent(query);
            window.open(`https://www.google.com/search?q=${encodedQuery}`, "_blank");
            return `I searched Google for "${query}". Results opened in a new tab!`;
        } catch (error) {
            return `I tried to search for "${query}" but encountered an error.`;
        }
    };

    // ========== CHATBOT RESPONSES ==========
    const processBotResponse = async (command) => {
        setIsTyping(true);
        const input = command.toLowerCase().trim();
        const now = new Date();
        let response = "";
        
        // Check document context
        if (fileContent && (input.includes("document") || input.includes("file"))) {
            response = `📄 About your document: ${uploadedFile?.name}\n\n${fileContent.substring(0, 300)}...`;
        }
        // Greetings
        else if (input === "hi" || input === "hello" || input === "hey") {
            response = `👋 Hello! I'm Geetanjali's Assistant. How can I help you today?`;
        }
        else if (input === "bye" || input === "exit") {
            response = `👋 Goodbye! Have a great day!`;
            saveCurrentChat();
        }
        else if (input === "who are you" || input === "about") {
            response = `🤖 I'm Geetanjali's Virtual Assistant. I can answer questions, search the web, upload documents, use voice input, save chat history, and more!`;
        }
        else if (input === "what can you do" || input === "help") {
            response = `💪 I can:\n✅ Answer questions\n✅ Search the web 🔍\n✅ Upload documents 📄\n✅ Voice input 🎤\n✅ Save chat history 💾\n✅ Open websites\n✅ Tell time 📅\n\nJust ask me anything!`;
        }
        else if (input === "how are you") {
            response = `😊 I'm doing great! Thanks for asking!`;
        }
        else if (input === "what is your name") {
            response = `My name is Geetanjali Assistant! Nice to meet you!`;
        }
        else if (input === "thank you" || input === "thanks") {
            response = `You're welcome! Happy to help! 😊`;
        }
        else if (input === "time" || input === "date") {
            response = `📅 Current date and time: ${now.toLocaleString()}`;
        }
        else if (input === "open google") {
            window.open("https://www.google.com", "_blank");
            response = `🌐 Opening Google in a new tab.`;
        }
        else if (input === "open youtube") {
            window.open("https://www.youtube.com", "_blank");
            response = `🎬 Opening YouTube in a new tab.`;
        }
        else if (input === "what is the capital of india") {
            response = `🏛️ The capital of India is New Delhi.`;
        }
        else if (input === "who is the prime minister of india") {
            response = `👨‍💼 The Prime Minister of India is Narendra Modi.`;
        }
        else if (input === "what is python") {
            response = `🐍 Python is a high-level programming language created by Guido van Rossum in 1991.`;
        }
        else if (input === "new chat" || input === "clear chat") {
            createNewSession();
            response = `✨ Created a new chat session!`;
        }
        else {
            response = await searchWebAndGetAnswer(command);
        }
        
        setIsTyping(false);
        setChatMessages(prev => [...prev, {
            id: Date.now(),
            sender: 'bot',
            message: response,
            time: new Date().toLocaleTimeString()
        }]);
        
        // Speak response
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(response.replace(/[•*️⃣✅📍]/g, ''));
            utterance.lang = 'en-US';
            utterance.rate = 0.9;
            window.speechSynthesis.speak(utterance);
        }
        
        setTimeout(() => saveCurrentChat(), 500);
    };

    const handleChatSubmit = async () => {
        if (!chatInput.trim()) return;
        const userMessage = chatInput.trim();
        setChatMessages(prev => [...prev, {
            id: Date.now(),
            sender: 'user',
            message: userMessage,
            time: new Date().toLocaleTimeString()
        }]);
        setChatInput("");
        await processBotResponse(userMessage);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleChatSubmit();
        }
    };

    // ========== PASSWORD HANDLING ==========
    const handlePasswordSubmit = () => {
        if (password === "Apple@123") {
            setIsLoggedIn(true);
            setShowPasswordModal(false);
            setPasswordError('');
            setPassword('');
            
            // Create initial session
            if (chatSessions.length === 0) {
                createNewSession();
            } else if (chatSessions.length > 0) {
                loadSession(chatSessions[0]);
            }
            
            setOutput("✅ Access granted! Welcome to Geetanjali's Assistant!");
            showToast("Access granted! Welcome!", "success");
        } else {
            setPasswordError("❌ Incorrect password! Try: Apple@123");
            setPassword('');
            showToast("Incorrect password!", "error");
        }
    };

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // TTS (Browser-based, no backend needed)
    const convertToSpeech = () => {
        if (!ttsText.trim()) {
            showToast('Please enter some text', 'error');
            return;
        }
        
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(ttsText);
            utterance.lang = ttsLanguage;
            utterance.rate = speed;
            utterance.pitch = pitch;
            window.speechSynthesis.speak(utterance);
            setOutput(`🔊 Speaking: "${ttsText.substring(0, 100)}..."`);
            showToast('Speaking now!', 'success');
        } else {
            showToast('Browser does not support speech synthesis', 'error');
        }
    };

    const stopSpeech = () => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            setOutput('⏹️ Speech stopped');
            showToast('Speech stopped', 'info');
        }
    };

    // STT (Browser-based)
    const startRecognition = () => {
        if (!('webkitSpeechRecognition' in window)) {
            showToast('Browser not supported. Please use Chrome.', 'error');
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = sttLanguage;
        
        recognition.onstart = () => {
            setIsListening(true);
            setStatus('Listening...');
            setOutput('🎤 Listening... Please speak now');
        };
        
        recognition.onend = () => {
            setIsListening(false);
            setStatus('Ready');
        };
        
        recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            setOutput(`🎙️ Recognized: "${text}"`);
            setTtsText(text);
            showToast('Speech recognized!', 'success');
        };
        
        recognition.onerror = () => {
            showToast('Recognition error', 'error');
            setIsListening(false);
        };
        
        recognition.start();
    };

    const stopRecognition = () => {
        setIsListening(false);
        setStatus('Ready');
        setOutput('Voice recognition stopped');
    };

    const addToFavorites = () => {
        if (ttsText.trim() && !favorites.includes(ttsText)) {
            setFavorites([...favorites, ttsText]);
            showToast('Added to favorites!', 'success');
        }
    };

    // Password Modal
    if (showPasswordModal && !isLoggedIn) {
        return (
            <div className="password-modal-overlay">
                <div className="password-modal">
                    <div className="password-modal-header">
                        <div className="password-modal-icon">🔐</div>
                        <h2>Welcome to Geetanjali's Assistant</h2>
                        <p>Please enter your password to continue</p>
                    </div>
                    <div className="password-modal-body">
                        <input 
                            type="password" 
                            placeholder="Enter password" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                            className="password-input"
                            autoFocus
                        />
                        {passwordError && <div style={{ color: '#e91e6b', fontSize: '12px', marginTop: '5px', textAlign: 'center' }}>{passwordError}</div>}
                        <button onClick={handlePasswordSubmit} className="password-submit-btn">
                            Unlock Assistant 🔓
                        </button>
                    </div>
                    <div className="password-modal-footer">
                        <p>🔑 Password: Apple@123</p>
                    </div>
                </div>
            </div>
        );
    }

    // Main App UI
    return (
        <div className="app-shell">
            {/* Toast */}
            {toast && (
                <div className={`toast-notification toast-${toast.type}`}>
                    {toast.type === 'success' && '✅ '}
                    {toast.type === 'error' && '❌ '}
                    {toast.type === 'info' && 'ℹ️ '}
                    {toast.message}
                </div>
            )}

            {/* History Panel */}
            {showHistoryPanel && (
                <div className="history-panel-overlay">
                    <div className="history-panel">
                        <div className="history-panel-header">
                            <h3>📜 Chat History</h3>
                            <button onClick={() => setShowHistoryPanel(false)} className="close-btn">✕</button>
                        </div>
                        <div className="history-panel-body">
                            {chatSessions.length === 0 ? (
                                <div className="empty-history">No saved chats yet</div>
                            ) : (
                                chatSessions.map(session => (
                                    <div key={session.id} className="history-session-item">
                                        <div className="session-info" onClick={() => loadSession(session)}>
                                            <div className="session-name">💬 {session.name}</div>
                                            <div className="session-date">{new Date(session.timestamp).toLocaleString()}</div>
                                            <div className="session-preview">{session.messages.length} messages</div>
                                        </div>
                                        <button onClick={() => deleteSession(session.id)} className="delete-session-btn">🗑</button>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="history-panel-footer">
                            <button onClick={createNewSession} className="new-chat-btn">✨ New Chat</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Chatbot */}
            <div className="chatbot-container" style={{ 
                position: 'fixed', bottom: '20px', right: '20px', width: '400px', 
                height: isChatOpen ? '550px' : '50px',
                background: '#1a1a2e', borderRadius: '12px', boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                zIndex: 9999, display: 'flex', flexDirection: 'column', overflow: 'hidden',
                transition: 'height 0.3s ease', border: '1px solid rgba(255,255,255,0.1)'
            }}>
                <div onClick={() => setIsChatOpen(!isChatOpen)} style={{ padding: '12px 16px', background: 'linear-gradient(135deg, #7c4dff, #9b59f5)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>🤖</span>
                        <span style={{ fontWeight: '500', color: 'white' }}>Geetanjali's Assistant</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={(e) => { e.stopPropagation(); setShowHistoryPanel(true); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', color: 'white' }}>📋</button>
                        <button onClick={(e) => { e.stopPropagation(); saveCurrentChat(); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', color: 'white' }}>💾</button>
                        <button onClick={(e) => { e.stopPropagation(); createNewSession(); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', color: 'white' }}>✨</button>
                        <span style={{ color: 'white' }}>{isChatOpen ? '▼' : '▲'}</span>
                    </div>
                </div>

                {isChatOpen && (
                    <>
                        {uploadedFile && <div style={{ padding: '8px 12px', background: 'rgba(0,201,167,0.1)', fontSize: '11px' }}>📎 Active: {uploadedFile.name}</div>}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {chatMessages.map((msg) => (
                                <div key={msg.id} style={{ display: 'flex', justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
                                    <div style={{ maxWidth: '80%', padding: '10px 14px', borderRadius: '16px', background: msg.sender === 'user' ? '#7c4dff' : 'rgba(255,255,255,0.1)', color: 'white', whiteSpace: 'pre-wrap' }}>
                                        <div style={{ fontSize: '13px' }}>{msg.message}</div>
                                        <div style={{ fontSize: '9px', opacity: 0.6, marginTop: '4px' }}>{msg.time}</div>
                                    </div>
                                </div>
                            ))}
                            {isTyping && <div style={{ display: 'flex', justifyContent: 'flex-start' }}><div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '16px' }}>🤔 Typing...</div></div>}
                        </div>
                        <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', gap: '8px' }}>
                            <input type="text" placeholder="Type your message..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyPress={handleKeyPress} style={{ flex: 1, padding: '10px 14px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.1)', color: 'white', outline: 'none' }} />
                            <button onClick={startVoiceInput} style={{ width: '36px', height: '36px', borderRadius: '50%', border: 'none', background: '#00c9a7', cursor: 'pointer', fontSize: '16px' }}>🎤</button>
                            <label style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#f5a623', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📎<input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".txt,.pdf" style={{ display: 'none' }} /></label>
                            <button onClick={handleChatSubmit} style={{ width: '36px', height: '36px', borderRadius: '50%', border: 'none', background: 'linear-gradient(135deg, #7c4dff, #9b59f5)', cursor: 'pointer', fontSize: '16px', color: 'white' }}>➤</button>
                        </div>
                        <div style={{ padding: '6px 12px', fontSize: '10px', color: 'rgba(255,255,255,0.4)', textAlign: 'center' }}>💡 Ask me anything! Type or use voice input</div>
                    </>
                )}
            </div>

            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar__logo">
                    <div className="sidebar__logo-icon">🎙️</div>
                    <div className="sidebar__logo-text">आणिमीता</div>
                </div>
                <div className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}><span className="nav-item__icon">🏠</span><span className="nav-item__label">Home</span></div>
                <div className={`nav-item ${activeTab === 'tts' ? 'active' : ''}`} onClick={() => setActiveTab('tts')}><span className="nav-item__icon">🔊</span><span className="nav-item__label">Text to Speech</span></div>
                <div className={`nav-item ${activeTab === 'stt' ? 'active' : ''}`} onClick={() => setActiveTab('stt')}><span className="nav-item__icon">🎤</span><span className="nav-item__label">Voice Recognition</span></div>
                <div className={`nav-item ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}><span className="nav-item__icon">📋</span><span className="nav-item__label">History</span></div>
                <div className="sidebar__divider"></div>
                <div className="language-selector">
                    <div className="language-selector__label"><span>🌐</span> Language</div>
                    <select value={sttLanguage} onChange={(e) => setSttLanguage(e.target.value)}><option value="en-IN">English</option><option value="hi-IN">हिंदी</option><option value="ta-IN">தமிழ்</option><option value="bn-IN">বাংলা</option><option value="kn-IN">ಕನ್ನಡ</option></select>
                </div>
                <div className="sidebar__divider"></div>
                <div className="nav-item" onClick={() => { setIsDarkMode(!isDarkMode); document.body.classList.toggle('light-mode'); }}><span className="nav-item__icon">{isDarkMode ? '☀️' : '🌙'}</span><span className="nav-item__label">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span></div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <div className="topbar">
                    <div className="topbar__left">
                        <div className="topbar__icon">🎙️</div>
                        <div><div className="topbar__title">Indian Language Speech Processing</div><div className="topbar__subtitle">Convert text to speech or speak to get recognized</div></div>
                    </div>
                </div>
                <div className="page-body">
                    {activeTab === 'home' && (
                        <div className="card">
                            <div className="card__header"><div className="card__title">🇮🇳 Welcome to आणिमीता</div></div>
                            <div className="two-columns">
                                <div style={{ background: 'rgba(124,77,255,0.1)', padding: '16px', borderRadius: '10px', textAlign: 'center' }}><div style={{ fontSize: '32px' }}>🔊</div><div style={{ fontWeight: '600' }}>Text to Speech</div></div>
                                <div style={{ background: 'rgba(0,201,167,0.1)', padding: '16px', borderRadius: '10px', textAlign: 'center' }}><div style={{ fontSize: '32px' }}>🎤</div><div style={{ fontWeight: '600' }}>Voice Recognition</div></div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'tts' && (
                        <div className="card">
                            <div className="card__header"><div className="card__title">🔊 Text to Speech</div><button onClick={addToFavorites} disabled={!ttsText.trim()} style={{ background: 'rgba(255,255,255,0.1)', padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: ttsText.trim() ? 'pointer' : 'not-allowed', color: 'white' }}>⭐ Save</button></div>
                            <textarea rows="4" placeholder="Type something..." value={ttsText} onChange={(e) => { setTtsText(e.target.value); setCharCount(e.target.value.length); }} />
                            <div className="char-count">{charCount} / 500</div>
                            <div className="form-group"><label className="form-label">Select Voice</label><select value={ttsLanguage} onChange={(e) => setTtsLanguage(e.target.value)}><option value="en-IN">English (India) - Neerja</option><option value="hi-IN">हिंदी - Swara</option><option value="ta-IN">தமிழ்</option><option value="bn-IN">বাংলা</option><option value="kn-IN">ಕನ್ನಡ</option></select></div>
                            <div className="slider-group"><div className="slider-label"><span>Speed</span><span>{speed.toFixed(1)}x</span></div><input type="range" min="0.5" max="2.0" step="0.05" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} /></div>
                            <div className="slider-group"><div className="slider-label"><span>Pitch</span><span>{pitch.toFixed(1)}</span></div><input type="range" min="0.5" max="2.0" step="0.05" value={pitch} onChange={(e) => setPitch(parseFloat(e.target.value))} /></div>
                            <div className="btn-row"><button className="btn-primary" onClick={convertToSpeech}>🔊 Convert to Speech</button><button className="btn-secondary" onClick={stopSpeech}>⏹️ Stop Speech</button></div>
                        </div>
                    )}

                    {activeTab === 'stt' && (
                        <div className="card">
                            <div className="card__header"><div className="card__title">🎤 Voice Recognition</div></div>
                            <div className="voice-rec-body">
                                <div className="mic-button-wrap"><div className={`mic-button ${isListening ? 'listening' : ''}`} onClick={startRecognition}>🎤</div><div className={`status-badge ${isListening ? 'listening' : ''}`}>{isListening ? '🔴 Listening...' : '⚪ Ready'}</div></div>
                                <div className="voice-rec-info"><p>Click the mic button to start speaking...</p><div className="btn-row"><button className="btn-primary" onClick={startRecognition}>🎤 Start</button><button className="btn-danger" onClick={stopRecognition}>⏹️ Stop</button></div></div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'history' && (
                        <div className="card">
                            <div className="card__header"><div className="card__title">📋 Chat History</div></div>
                            <div className="history-list">{chatSessions.length === 0 ? <div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>✨ No saved chats yet</div> : chatSessions.map((session) => (<div key={session.id} className="history-item" onClick={() => loadSession(session)}><strong>💬 {session.name}</strong><div className="history-time">{new Date(session.timestamp).toLocaleString()}</div><div>{session.messages.length} messages</div></div>))}</div>
                        </div>
                    )}

                    <div className="card"><div className="card__header"><div className="card__title">📋 Output</div></div><div className="output-area">{output}</div></div>
                </div>
            </main>
        </div>
    );
}

export default App;