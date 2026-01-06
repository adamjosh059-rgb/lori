import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage, CharacterConfig } from '../types';
import ChatMessageBubble from './ChatMessageBubble';
import { sendMessageSound, attachFileSound, switchModeSound } from './sounds';

type AIMode = 'lite' | 'flash' | 'pro' | 'search' | 'intimate';

interface ChatWindowProps {
  characterName: string;
  avatar?: string;
  chatHistory: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (message: string, file?: File) => void;
  onTranscribe: (audioBlob: Blob) => Promise<string>;
  onPlayAudio: (text: string) => void;
  onStartLiveCall: () => void;
  error: string | null;
  mode: AIMode;
  onModeChange: (mode: AIMode) => void;
  videoAspectRatio: '16:9' | '9:16';
  onVideoAspectRatioChange: (ratio: '16:9' | '9:16') => void;
  onExitSession: () => void;
  language: 'English' | 'Urdu' | 'Punjabi';
  onLanguageChange: (lang: 'English' | 'Urdu' | 'Punjabi') => void;
}

const playSound = (soundUrl: string, volume: number = 0.3) => {
  const audio = new Audio(soundUrl);
  audio.volume = volume;
  audio.play().catch(e => console.error("Error playing sound:", e));
};

const ChatWindow: React.FC<ChatWindowProps> = ({
  characterName,
  avatar,
  chatHistory,
  isLoading,
  onSendMessage,
  onTranscribe,
  onPlayAudio,
  onStartLiveCall,
  error,
  mode,
  onModeChange,
  videoAspectRatio,
  onVideoAspectRatioChange,
  onExitSession,
  language,
  onLanguageChange
}) => {
  const [userInput, setUserInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatContainerRef.current?.scrollTo({
      top: chatContainerRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [chatHistory, isLoading]);

  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAttachedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      playSound(attachFileSound);
    }
  };

  const clearAttachment = () => {
    setAttachedFile(null);
    setPreviewUrl(null);
    if(fileInputRef.current) fileInputRef.current.value = "";
  }

  const handleMicClick = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mediaRecorderRef.current.ondataavailable = (event) => audioChunksRef.current.push(event.data);
        mediaRecorderRef.current.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const transcribedText = await onTranscribe(audioBlob);
          setUserInput(prev => prev ? `${prev} ${transcribedText}` : transcribedText);
          stream.getTracks().forEach(track => track.stop());
        };
        mediaRecorderRef.current.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Mic access denied", err);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((userInput.trim() || attachedFile) && !isLoading) {
      playSound(sendMessageSound, 0.2);
      onSendMessage(userInput, attachedFile ?? undefined);
      setUserInput('');
      clearAttachment();
    }
  };
  
  const handleModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onModeChange(e.target.value as AIMode);
    playSound(switchModeSound);
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onLanguageChange(e.target.value as 'English' | 'Urdu' | 'Punjabi');
    playSound(switchModeSound);
  }

  const getPlaceholder = () => {
    switch (language) {
      case 'Urdu': return `${characterName} se baat karein...`;
      case 'Punjabi': return `${characterName} naal gall karo...`;
      default: return `Message ${characterName}...`;
    }
  };

  return (
    <div className={`w-full md:w-2/3 flex flex-col h-screen bg-slate-900 transition-colors duration-1000 ${mode === 'intimate' ? 'shadow-[inset_0_0_100px_rgba(232,24,142,0.1)]' : ''}`}>
      <header className={`bg-slate-800/80 backdrop-blur-md border-b p-3 shadow-md z-20 flex flex-wrap gap-3 items-center justify-between shrink-0 transition-all duration-500 ${mode === 'intimate' ? 'border-fuchsia-500/50 shadow-fuchsia-900/20' : 'border-slate-700'}`}>
        
        <div className="flex items-center gap-3">
            <button onClick={onExitSession} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-full transition" title="Back to Sessions">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <div className="flex items-center gap-2">
                {avatar ? (
                    <img src={avatar} alt={characterName} className={`w-10 h-10 rounded-full object-cover border shadow-lg shrink-0 transition-all ${mode === 'intimate' ? 'border-fuchsia-400 shadow-fuchsia-500/50 scale-110' : 'border-cyan-500 shadow-cyan-500/50'}`} />
                ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg shadow-lg shrink-0 transition-all ${mode === 'intimate' ? 'bg-gradient-to-br from-fuchsia-400 to-rose-600 scale-110 shadow-fuchsia-500/50' : 'bg-gradient-to-br from-fuchsia-500 to-cyan-500 shadow-cyan-500/50'}`}>
                        {characterName.charAt(0)}
                    </div>
                )}
                <h1 className={`text-xl font-bold hidden sm:block transition-colors ${mode === 'intimate' ? 'text-fuchsia-300' : 'text-white'}`}>{characterName}</h1>
            </div>
        </div>
        
        <div className="flex items-center gap-3 ml-auto">
            <button onClick={onStartLiveCall} className={`p-2 transition rounded-full hover:bg-slate-700 shrink-0 ${mode === 'intimate' ? 'text-fuchsia-400 hover:text-fuchsia-300' : 'text-slate-400 hover:text-white'}`} title="Start live call">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C6.477 18 2 13.523 2 8V5a1 1 0 011-1h.5zM16.732 3.732a1 1 0 011.414 0l.707.707a1 1 0 010 1.414l-1.414 1.414a1 1 0 01-1.414-1.414l.707-.707a1 1 0 010-1.414zM14.5 2.5a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1z" /></svg>
            </button>

            <div className="flex flex-col bg-slate-700 rounded-lg px-2 py-1 border border-slate-600">
                <span className="text-[10px] text-slate-400 uppercase tracking-wide">Language</span>
                <select value={language} onChange={handleLanguageChange} className="bg-transparent text-white text-xs font-medium focus:outline-none cursor-pointer">
                    <option value="English" className="bg-slate-800">English</option>
                    <option value="Urdu" className="bg-slate-800">Urdu (Roman)</option>
                    <option value="Punjabi" className="bg-slate-800">Punjabi (Pakistani)</option>
                </select>
            </div>

            <div className={`flex flex-col rounded-lg px-2 py-1 border transition-all ${mode === 'intimate' ? 'bg-fuchsia-900/30 border-fuchsia-500/50' : 'bg-slate-700 border-slate-600'}`}>
                <span className={`text-[10px] uppercase tracking-wide ${mode === 'intimate' ? 'text-fuchsia-300' : 'text-slate-400'}`}>Mode</span>
                <select value={mode} onChange={handleModeChange} className={`bg-transparent text-xs font-medium focus:outline-none cursor-pointer transition-colors ${mode === 'intimate' ? 'text-fuchsia-200' : 'text-white'}`}>
                    <option value="lite" className="bg-slate-800">Fast</option>
                    <option value="flash" className="bg-slate-800">Balanced</option>
                    <option value="pro" className="bg-slate-800">Complex</option>
                    <option value="search" className="bg-slate-800">Search</option>
                    <option value="intimate" className="bg-fuchsia-950">Deep Intimacy</option>
                </select>
            </div>
        </div>
      </header>
      
      <main ref={chatContainerRef} className="flex-1 p-6 overflow-y-auto space-y-4 scroll-smooth custom-scrollbar">
        {chatHistory.length === 0 && !isLoading && (
          <div className="text-center text-slate-400 mt-8 animate-pulse">
            <p>Your conversation with {characterName} begins here.</p>
            <p className="text-sm opacity-70">Say hello or ask for a picture.</p>
          </div>
        )}
        {chatHistory.map((msg, index) => (
          <ChatMessageBubble key={index} message={msg} characterName={characterName} onPlayAudio={onPlayAudio} />
        ))}
        {isLoading && <ChatMessageBubble message={{ role: 'model', text: '...' }} characterName={characterName} isLoading={true} />}
        {error && <div className="bg-red-900/50 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-center animate-bounce"><p className="font-bold">Error</p><p>{error}</p></div>}
      </main>

      <footer className={`p-4 bg-slate-800/80 backdrop-blur-md border-t z-20 transition-all ${mode === 'intimate' ? 'border-fuchsia-500/30 shadow-[0_-10px_30px_rgba(232,24,142,0.05)]' : 'border-slate-700'}`}>
        {previewUrl && (
          <div className="relative w-24 h-24 mb-2 p-1 border border-slate-600 rounded-lg">
            { attachedFile?.type.startsWith('image/') && <img src={previewUrl} alt="Preview" className="w-full h-full object-cover rounded"/> }
            { attachedFile?.type.startsWith('video/') && <video src={previewUrl} className="w-full h-full object-cover rounded"/> }
            <button onClick={clearAttachment} className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold">&times;</button>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex items-center space-x-3">
          <input type="file" ref={fileInputRef} id="file-upload" className="hidden" onChange={handleAttachment} accept="image/*,video/*" />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-slate-400 hover:text-white transition" disabled={isLoading}><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg></button>
           <button type="button" onClick={handleMicClick} className={`p-2 transition ${isRecording ? 'text-red-500 animate-pulse' : 'text-slate-400 hover:text-white'}`} disabled={isLoading}><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0a5 5 0 01-5 5A5 5 0 017 8a1 1 0 10-2 0 7.001 7.001 0 006 6.93V17H9a1 1 0 100 2h6a1 1 0 100-2h-2v-2.07z" clipRule="evenodd" /></svg></button>
          <input type="text" value={userInput} onChange={(e) => setUserInput(e.target.value)} placeholder={getPlaceholder()} className={`flex-1 bg-slate-700 border rounded-full px-5 py-3 text-white focus:ring-2 focus:outline-none transition ${mode === 'intimate' ? 'border-fuchsia-500/40 focus:ring-fuchsia-500 shadow-[0_0_10px_rgba(232,24,142,0.1)]' : 'border-slate-600 focus:ring-cyan-500'}`} disabled={isLoading} />
           <button type="button" onClick={() => onVideoAspectRatioChange(videoAspectRatio === '16:9' ? '9:16' : '16:9')} className="p-2 text-slate-400 hover:text-white transition" disabled={isLoading} title="Aspect Ratio">
             {videoAspectRatio === '16:9' ? <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 21h4a2 2 0 002-2V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v14a2 2 0 002 2zM3 10h3m12 0h3M3 14h3m12 0h3" /></svg>}
           </button>
          <button type="submit" disabled={isLoading || (!userInput.trim() && !attachedFile)} className={`rounded-full p-3 transition transform hover:scale-110 shadow-lg ${mode === 'intimate' ? 'bg-gradient-to-r from-rose-500 to-fuchsia-600 shadow-rose-900/40' : 'bg-gradient-to-r from-fuchsia-600 to-blue-600 shadow-blue-900/40'}`} aria-label="Send">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </button>
        </form>
      </footer>
    </div>
  );
};

export default ChatWindow;