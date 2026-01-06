import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import ChatMessageBubble from './ChatMessageBubble';
import { sendMessageSound, attachFileSound, switchModeSound } from './sounds';

interface ChatWindowProps {
  characterName: string;
  chatHistory: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (message: string, file?: File) => void;
  onTranscribe: (audioBlob: Blob) => Promise<string>;
  onPlayAudio: (text: string) => void;
  onStartLiveCall: () => void;
  error: string | null;
  mode: 'lite' | 'flash' | 'pro' | 'search';
  onModeChange: (mode: 'lite' | 'flash' | 'pro' | 'search') => void;
  videoAspectRatio: '16:9' | '9:16';
  onVideoAspectRatioChange: (ratio: '16:9' | '9:16') => void;
}

/**
 * Plays a sound from a given data URI.
 * @param soundUrl The base64 data URI of the sound to play.
 * @param volume The volume to play the sound at (0.0 to 1.0).
 */
const playSound = (soundUrl: string, volume: number = 0.3) => {
  const audio = new Audio(soundUrl);
  audio.volume = volume;
  audio.play().catch(e => console.error("Error playing sound:", e));
};

const ChatWindow: React.FC<ChatWindowProps> = ({
  characterName,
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
  onVideoAspectRatioChange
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
    if(fileInputRef.current) {
      fileInputRef.current.value = "";
    }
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
        mediaRecorderRef.current.ondataavailable = (event) => {
          audioChunksRef.current.push(event.data);
        };
        mediaRecorderRef.current.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const transcribedText = await onTranscribe(audioBlob);
          setUserInput(prev => prev ? `${prev} ${transcribedText}` : transcribedText);
          stream.getTracks().forEach(track => track.stop());
        };
        mediaRecorderRef.current.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Error accessing microphone:", err);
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
    const newMode = e.target.value as 'lite' | 'flash' | 'pro' | 'search';
    onModeChange(newMode);
    playSound(switchModeSound);
  };

  return (
    <div className="w-full md:w-2/3 flex flex-col h-screen bg-slate-900">
      <header className="bg-slate-800/50 border-b border-slate-700 p-4 shadow-md z-10 flex items-center">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex items-center justify-center font-bold text-xl mr-4 shadow-[0_0_10px_theme(colors.cyan.500)]">
          {characterName.charAt(0)}
        </div>
        <h1 className="text-xl font-bold text-white">{characterName}</h1>
        <div className="ml-auto flex items-center gap-4">
            <button
                onClick={onStartLiveCall}
                className="p-2 text-slate-400 hover:text-white transition rounded-full hover:bg-slate-700"
                aria-label="Start live call"
                title="Start live call"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C6.477 18 2 13.523 2 8V5a1 1 0 011-1h.5zM16.732 3.732a1 1 0 011.414 0l.707.707a1 1 0 010 1.414l-1.414 1.414a1 1 0 01-1.414-1.414l.707-.707a1 1 0 010-1.414zM14.5 2.5a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1z" />
                </svg>
            </button>
            <span className="text-sm text-slate-400">AI Mode:</span>
             <select 
                value={mode} 
                onChange={handleModeChange} 
                className="bg-slate-700 border border-slate-600 rounded-md px-2 py-1 text-sm text-white focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
             >
                <option value="lite">Fast</option>
                <option value="flash">Balanced</option>
                <option value="pro">Complex</option>
                <option value="search">Search Grounded</option>
            </select>
        </div>
      </header>
      
      <main ref={chatContainerRef} className="flex-1 p-6 overflow-y-auto space-y-4">
        {chatHistory.length === 0 && (
          <div className="text-center text-slate-400 mt-8">
            <p>Your conversation with {characterName} begins here.</p>
            <p className="text-sm">Try saying "Hello", attaching a file, or using a command like `/generate_image`!</p>
          </div>
        )}
        {chatHistory.map((msg, index) => (
          <ChatMessageBubble key={index} message={msg} characterName={characterName} onPlayAudio={onPlayAudio} />
        ))}
        {isLoading && (
          <ChatMessageBubble message={{ role: 'model', text: '...' }} characterName={characterName} isLoading={true} />
        )}
        {error && (
            <div className="bg-red-900/50 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-center">
              <p className="font-bold">Error</p>
              <p>{error}</p>
            </div>
        )}
      </main>

      <footer className="p-4 bg-slate-800/50 border-t border-slate-700">
        {previewUrl && (
          <div className="relative w-24 h-24 mb-2 p-1 border border-slate-600 rounded-lg">
            { attachedFile?.type.startsWith('image/') && <img src={previewUrl} alt="Preview" className="w-full h-full object-cover rounded"/> }
            { attachedFile?.type.startsWith('video/') && <video src={previewUrl} className="w-full h-full object-cover rounded"/> }
            <button onClick={clearAttachment} className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold">&times;</button>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex items-center space-x-3">
          <input
            type="file"
            ref={fileInputRef}
            id="file-upload"
            className="hidden"
            onChange={handleAttachment}
            accept="image/*,video/*"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-slate-400 hover:text-white transition"
            aria-label="Attach file"
            disabled={isLoading}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
          </button>
           <button
            type="button"
            onClick={handleMicClick}
            className={`p-2 transition ${isRecording ? 'text-red-500 animate-pulse' : 'text-slate-400 hover:text-white'}`}
            aria-label={isRecording ? 'Stop recording' : 'Start recording'}
            disabled={isLoading}
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0a5 5 0 01-5 5A5 5 0 017 8a1 1 0 10-2 0 7.001 7.001 0 006 6.93V17H9a1 1 0 100 2h6a1 1 0 100-2h-2v-2.07z" clipRule="evenodd" /></svg>
           </button>
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder={`Message ${characterName}... or use /generate_image`}
            className="flex-1 bg-slate-700 border border-slate-600 rounded-full px-5 py-3 text-white focus:ring-2 focus:ring-fuchsia-500 focus:outline-none transition"
            disabled={isLoading}
          />
           <button
            type="button"
            onClick={() => onVideoAspectRatioChange(videoAspectRatio === '16:9' ? '9:16' : '16:9')}
            className="p-2 text-slate-400 hover:text-white transition"
            aria-label={`Set video aspect ratio to ${videoAspectRatio === '16:9' ? '9:16' : '16:9'}`}
            disabled={isLoading}
            title={`Video Aspect Ratio: ${videoAspectRatio}`}
          >
             {videoAspectRatio === '16:9' ? 
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg> :
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 21h4a2 2 0 002-2V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v14a2 2 0 002 2zM3 10h3m12 0h3M3 14h3m12 0h3" /></svg>
             }
           </button>
          <button
            type="submit"
            disabled={isLoading || (!userInput.trim() && !attachedFile)}
            className="bg-gradient-to-r from-fuchsia-600 to-blue-600 text-white rounded-full p-3 hover:from-fuchsia-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition transform hover:scale-110"
            aria-label="Send message"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </form>
      </footer>
    </div>
  );
};

export default ChatWindow;