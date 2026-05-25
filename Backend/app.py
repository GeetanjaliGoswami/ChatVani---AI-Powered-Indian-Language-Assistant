from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO, emit
from speech_processor import processor
import uuid
import json
import os
from datetime import datetime

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
CORS(app, resources={r"/api/*": {"origins": "*"}})
socketio = SocketIO(app, cors_allowed_origins="*")

# In-memory storage for history (use database in production)
history_store = []
max_history = 100

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

@app.route('/api/tts', methods=['POST'])
def text_to_speech():
    """Text-to-Speech endpoint"""
    try:
        data = request.json
        text = data.get('text', '').strip()
        language = data.get('language', 'en-US')
        rate = data.get('rate', 150)
        pitch = data.get('pitch', 100)
        mode = data.get('mode', 'online')
        
        if not text:
            return jsonify({'error': 'No text provided'}), 400
        
        if len(text) > 1000:
            return jsonify({'error': 'Text exceeds maximum length of 1000 characters'}), 400
        
        # Process TTS
        if mode == 'online':
            audio_data = processor.text_to_speech_online(text, language)
            if audio_data:
                # Store in history
                store_history('TTS', text, language, 'online')
                return jsonify({
                    'success': True,
                    'audio_data': audio_data,
                    'text': text[:200],
                    'language': language,
                    'mode': mode
                })
            else:
                # Fallback to offline
                success = processor.text_to_speech_offline(text, language, rate, pitch)
                if success:
                    store_history('TTS', text, language, 'offline')
                    return jsonify({
                        'success': True,
                        'text': text[:200],
                        'language': language,
                        'mode': 'offline',
                        'message': 'Using offline TTS engine'
                    })
                else:
                    return jsonify({'error': 'TTS processing failed'}), 500
        else:
            # Offline mode
            success = processor.text_to_speech_offline(text, language, rate, pitch)
            if success:
                store_history('TTS', text, language, 'offline')
                return jsonify({
                    'success': True,
                    'text': text[:200],
                    'language': language,
                    'mode': 'offline'
                })
            else:
                return jsonify({'error': 'Offline TTS failed'}), 500
                
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stt', methods=['POST'])
def speech_to_text():
    """Speech-to-Text endpoint"""
    try:
        data = request.json
        language = data.get('language', 'en-US')
        timeout = data.get('timeout', 5)
        phrase_timeout = data.get('phrase_timeout', 5)
        
        # Process STT
        text, success = processor.speech_to_text(language, timeout, phrase_timeout)
        
        if success:
            store_history('Voice Recognition', text, language, 'stt')
            return jsonify({
                'success': True,
                'text': text,
                'language': language
            })
        else:
            return jsonify({
                'success': False,
                'error': text,
                'language': language
            }), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stop-speech', methods=['POST'])
def stop_speech():
    """Stop current speech playback"""
    try:
        success = processor.stop_speaking()
        return jsonify({'success': success})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/history', methods=['GET'])
def get_history():
    """Get speech history"""
    try:
        limit = request.args.get('limit', 50, type=int)
        history = history_store[-limit:]
        return jsonify({'success': True, 'history': history})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/history', methods=['DELETE'])
def clear_history():
    """Clear speech history"""
    try:
        history_store.clear()
        return jsonify({'success': True, 'message': 'History cleared'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/microphones', methods=['GET'])
def get_microphones():
    """Get available microphones"""
    try:
        mics = processor.get_available_microphones()
        return jsonify({'success': True, 'microphones': mics})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/voices', methods=['GET'])
def get_voices():
    """Get available voices for TTS"""
    voices = [
        {'id': 'en-US', 'name': 'English (US)', 'language': 'English', 'gender': 'Female'},
        {'id': 'hi-IN', 'name': 'Hindi (India)', 'language': 'Hindi', 'gender': 'Female'},
        {'id': 'ta-IN', 'name': 'Tamil', 'language': 'Tamil', 'gender': 'Female'},
        {'id': 'bn-IN', 'name': 'Bengali', 'language': 'Bengali', 'gender': 'Female'},
        {'id': 'kn-IN', 'name': 'Kannada', 'language': 'Kannada', 'gender': 'Female'}
    ]
    return jsonify({'success': True, 'voices': voices})

def store_history(entry_type, content, language, mode):
    """Store history entry"""
    entry = {
        'id': str(uuid.uuid4()),
        'type': entry_type,
        'content': content[:200],
        'language': language,
        'mode': mode,
        'timestamp': datetime.now().isoformat()
    }
    history_store.append(entry)
    
    # Keep only last max_history entries
    while len(history_store) > max_history:
        history_store.pop(0)
    
    # Emit via WebSocket if needed
    socketio.emit('new_history', entry)

# WebSocket events
@socketio.on('connect')
def handle_connect():
    print('Client connected')
    emit('connected', {'data': 'Connected to server'})

@socketio.on('disconnect')
def handle_disconnect():
    print('Client disconnected')

if __name__ == '__main__':
    print("🚀 Starting Indian Language Speech Processing Server...")
    print("📍 Server running on http://localhost:5000")
    print("📡 WebSocket enabled for real-time updates")
    # Remove the allow_unsafe_werkzeug parameter
    socketio.run(app, debug=True, port=5000)