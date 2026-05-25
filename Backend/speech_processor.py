import speech_recognition as sr
import pyttsx3
import os
import tempfile
import base64
import pygame
import threading
import time
import sounddevice as sd
import soundfile as sf
from gtts import gTTS
import numpy as np

class SpeechProcessor:
    def __init__(self):
        self.recognizer = sr.Recognizer()
        self.engine = pyttsx3.init()
        self.is_speaking = False
        self.audio_cache_dir = "audio_cache"
        
        # Create cache directory
        if not os.path.exists(self.audio_cache_dir):
            os.makedirs(self.audio_cache_dir)
        
        # Initialize pygame mixer for better audio playback
        try:
            pygame.mixer.init()
        except:
            print("Pygame mixer init failed, using fallback")
        
        # Configure pyttsx3 engine
        self.configure_engine()
    
    def configure_engine(self):
        """Configure the TTS engine with available voices"""
        try:
            voices = self.engine.getProperty('voices')
            
            # Language to voice index mapping
            self.voice_map = {}
            for idx, voice in enumerate(voices):
                name = voice.name.lower()
                if 'english' in name or 'zira' in name or 'david' in name:
                    self.voice_map['en-US'] = idx
                elif 'hindi' in name or 'hi' in name:
                    self.voice_map['hi-IN'] = idx
                elif 'tamil' in name or 'ta' in name:
                    self.voice_map['ta-IN'] = idx
                elif 'bengali' in name or 'bn' in name:
                    self.voice_map['bn-IN'] = idx
                elif 'kannada' in name or 'kn' in name:
                    self.voice_map['kn-IN'] = idx
            
            # Default fallback
            if not self.voice_map:
                self.voice_map = {'en-US': 0, 'hi-IN': 0, 'ta-IN': 0, 'bn-IN': 0, 'kn-IN': 0}
        
        except Exception as e:
            print(f"Voice configuration error: {e}")
            self.voice_map = {'en-US': 0, 'hi-IN': 0, 'ta-IN': 0, 'bn-IN': 0, 'kn-IN': 0}
    
    def text_to_speech_offline(self, text, language='en-US', rate=150, pitch=100):
        """Offline TTS using pyttsx3"""
        try:
            self.is_speaking = True
            self.engine.setProperty('rate', rate)
            
            # Set voice based on language
            voice_idx = self.voice_map.get(language, 0)
            
            voices = self.engine.getProperty('voices')
            if voice_idx < len(voices):
                self.engine.setProperty('voice', voices[voice_idx].id)
            
            # Speech rate adjustment
            self.engine.setProperty('rate', max(50, min(300, rate)))
            
            self.engine.say(text)
            self.engine.runAndWait()
            self.is_speaking = False
            return True
            
        except Exception as e:
            print(f"Offline TTS error: {e}")
            self.is_speaking = False
            return False
    
    def text_to_speech_online(self, text, language='en-US', speed=1.0):
        """Online TTS using gTTS (better quality, more languages)"""
        try:
            # Convert language code for gTTS
            lang_map = {
                'en-US': 'en',
                'hi-IN': 'hi',
                'ta-IN': 'ta',
                'bn-IN': 'bn',
                'kn-IN': 'kn'
            }
            lang = lang_map.get(language, 'en')
            
            # Create gTTS object
            tts = gTTS(text=text, lang=lang, slow=(speed < 0.8))
            
            # Save to temporary file
            with tempfile.NamedTemporaryFile(delete=False, suffix='.mp3') as fp:
                temp_path = fp.name
                tts.save(temp_path)
            
            # Read and encode audio
            with open(temp_path, 'rb') as audio_file:
                audio_data = base64.b64encode(audio_file.read()).decode('utf-8')
            
            # Clean up
            try:
                os.unlink(temp_path)
            except:
                pass
            
            return audio_data
            
        except Exception as e:
            print(f"Online TTS error: {e}")
            return None
    
    def speech_to_text(self, language='en-US', timeout=5, phrase_time_limit=5):
        """Convert speech to text using Google Speech Recognition"""
        try:
            # Map language codes for Google API
            lang_map = {
                'en-US': 'en-US',
                'hi-IN': 'hi-IN',
                'ta-IN': 'ta-IN',
                'bn-IN': 'bn-IN',
                'kn-IN': 'kn-IN'
            }
            lang_code = lang_map.get(language, 'en-US')
            
            with sr.Microphone() as source:
                print(f"Listening for {language}...")
                self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                print("Ready... speak now")
                
                audio = self.recognizer.listen(source, timeout=timeout, phrase_time_limit=phrase_time_limit)
                print("Processing...")
                
                # Recognize using Google
                text = self.recognizer.recognize_google(audio, language=lang_code, show_all=False)
                print(f"Recognized: {text}")
                return text, True
                
        except sr.WaitTimeoutError:
            return "No speech detected within timeout period", False
        except sr.UnknownValueError:
            return "Could not understand the audio", False
        except sr.RequestError as e:
            return f"API error: {str(e)}", False
        except Exception as e:
            return f"Error: {str(e)}", False
    
    def get_available_microphones(self):
        """Get list of available microphones"""
        try:
            import pyaudio
            p = pyaudio.PyAudio()
            microphones = []
            for i in range(p.get_device_count()):
                device_info = p.get_device_info_by_index(i)
                if device_info['maxInputChannels'] > 0:
                    microphones.append(device_info['name'])
            p.terminate()
            return microphones if microphones else ["Default Microphone"]
        except:
            return ["Default Microphone"]
    
    def stop_speaking(self):
        """Stop current speech"""
        try:
            self.engine.stop()
            try:
                pygame.mixer.music.stop()
            except:
                pass
            self.is_speaking = False
            return True
        except:
            return False

# Initialize processor
processor = SpeechProcessor()