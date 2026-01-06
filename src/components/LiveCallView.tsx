
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import type { CharacterConfig, IntensityConfig, LiveTranscriptEntry } from '../types';
import { decode, decodeAudioData, createBlob } from '../utils';

interface LiveCallViewProps {
  onEndCall: () => void;
  characterConfig: CharacterConfig;
  intensities: IntensityConfig;
  getSystemInstruction: (config: CharacterConfig, intensityConfig: IntensityConfig) => string;
}

const LiveCallView: React.FC<LiveCallViewProps> = ({ onEndCall, characterConfig, intensities, getSystemInstruction }) => {
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const aiVideoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState('Connecting...');
  const [transcript, setTranscript] = useState<LiveTranscriptEntry[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');
  const apiKey = process.env.API_KEY;

  useEffect(() => {
    let session: any = null;
    let stream: MediaStream | null = null;
    let inputAudioContext: AudioContext | null = null;
    let outputAudioContext: AudioContext | null = null;
    let scriptProcessor: ScriptProcessorNode | null = null;
    let nextStartTime = 0;
    const sources = new Set<AudioBufferSourceNode>();

    const setup = async () => {
      try {
        setStatus('Initializing...');
        const ai = new GoogleGenAI({ apiKey: apiKey });
        
        // User Webcam Stream
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (userVideoRef.current) {
          userVideoRef.current.srcObject = stream;
        }

        inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          callbacks: {
            onopen: () => {
              setStatus('Connected');
              if (!inputAudioContext || !stream) return;
              const source = inputAudioContext.createMediaStreamSource(stream);
              scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
              
              scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                const pcmBlob = createBlob(inputData);
                sessionPromise.then((s) => s.sendRealtimeInput({ media: pcmBlob }));
              };
              
              source.connect(scriptProcessor);
              scriptProcessor.connect(inputAudioContext.destination);
            },
            onmessage: async (message: LiveServerMessage) => {
              if (message.serverContent?.outputTranscription) {
                const text = message.serverContent.outputTranscription.text;
                currentOutputTranscriptionRef.current += text;
              } else if (message.serverContent?.inputTranscription) {
                const text = message.serverContent.inputTranscription.text;
                currentInputTranscriptionRef.current += text;
              }

              if (message.serverContent?.turnComplete) {
                const fullInput = currentInputTranscriptionRef.current.trim();
                const fullOutput = currentOutputTranscriptionRef.current.trim();
                
                setTranscript(prev => {
                    const newTranscript = [...prev];
                    if (fullInput) newTranscript.push({ speaker: 'user', text: fullInput });
                    if (fullOutput) newTranscript.push({ speaker: 'model', text: fullOutput });
                    return newTranscript;
                });
                
                currentInputTranscriptionRef.current = '';
                currentOutputTranscriptionRef.current = '';
              }

              const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
              if (base64Audio && outputAudioContext) {
                setIsSpeaking(true);
                nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                const sourceNode = outputAudioContext.createBufferSource();
                sourceNode.buffer = audioBuffer;
                sourceNode.connect(outputAudioContext.destination);
                
                sourceNode.onended = () => {
                    sources.delete(sourceNode);
                    if (sources.size === 0) {
                        setIsSpeaking(false);
                    }
                };

                sourceNode.start(nextStartTime);
                nextStartTime += audioBuffer.duration;
                sources.add(sourceNode);
              }
            },
            onerror: (e: ErrorEvent) => {
              console.error('API Error:', e);
              setStatus(`Error: ${e.message}`);
            },
            onclose: () => {
              setStatus('Ended');
            },
          },
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
            systemInstruction: getSystemInstruction(characterConfig, intensities),
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        });
        
        session = await sessionPromise;

      } catch (err: any) {
        console.error('Setup failed:', err);
        setStatus(`Error: ${err.message}`);
      }
    };

    setup();

    return () => {
      session?.close();
      scriptProcessor?.disconnect();
      inputAudioContext?.close();
      outputAudioContext?.close();
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [characterConfig, intensities, getSystemInstruction, apiKey]);

  // Handle playing AI Video if available
  useEffect(() => {
    if (aiVideoRef.current) {
        if (characterConfig.avatarVideo) {
             aiVideoRef.current.play().catch(e => console.log("Auto-play prevented", e));
        }
    }
  }, [characterConfig.avatarVideo]);

  return (
    <div className="w-screen h-screen bg-black flex flex-col relative font-sans text-white overflow-hidden">
      
      {/* --- AI VIEW (Full Screen Background) --- */}
      <div className="absolute inset-0 z-0 flex items-center justify-center bg-slate-900">
        {characterConfig.avatarVideo ? (
            <video 
                ref={aiVideoRef}
                src={characterConfig.avatarVideo}
                className={`w-full h-full object-cover transition-transform duration-200 ${isSpeaking ? 'scale-105' : 'scale-100'}`}
                muted
                loop
                playsInline
            />
        ) : characterConfig.avatar ? (
            <div className="relative w-full h-full">
                <img 
                    src={characterConfig.avatar} 
                    alt={characterConfig.name} 
                    className={`w-full h-full object-cover transition-all duration-700 ${isSpeaking ? 'scale-110 brightness-110' : 'scale-100 brightness-75'}`}
                />
                 {/* Pulse overlay for image mode */}
                 {isSpeaking && <div className="absolute inset-0 bg-fuchsia-500/10 animate-pulse mix-blend-overlay"></div>}
            </div>
        ) : (
            <div className="w-full h-full bg-gradient-to-b from-slate-800 to-slate-950 flex items-center justify-center">
                <div className={`w-40 h-40 rounded-full bg-gradient-to-br from-fuchsia-600 to-cyan-600 flex items-center justify-center text-7xl font-bold shadow-[0_0_50px_theme(colors.fuchsia.600)] ${isSpeaking ? 'animate-pulse scale-110' : ''}`}>
                    {characterConfig.name.charAt(0)}
                </div>
            </div>
        )}
      </div>

      {/* --- USER VIEW (PiP - Picture in Picture) --- */}
      <div className="absolute bottom-6 right-6 w-32 md:w-48 aspect-[3/4] md:aspect-video rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl z-20 bg-black">
         <video 
            ref={userVideoRef} 
            autoPlay 
            muted 
            playsInline
            className="w-full h-full object-cover transform scale-x-[-1]" // Mirror effect
         ></video>
      </div>

      {/* --- OVERLAYS --- */}
      
      {/* Top Status Bar */}
      <div className="absolute top-0 left-0 right-0 p-6 z-10 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent">
        <div>
            <h2 className="text-3xl font-bold drop-shadow-md flex items-center gap-2">
                {characterConfig.name}
                {isSpeaking && <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>}
            </h2>
            <p className="text-sm font-medium opacity-80">{status}</p>
        </div>
      </div>

      {/* Transcript Overlay (Optional/Fading) */}
      <div className="absolute bottom-24 left-6 right-6 z-10 pointer-events-none">
         <div className="max-w-2xl space-y-2">
            {transcript.slice(-2).map((entry, index) => (
                <div key={index} className={`animate-fade-in-up ${entry.speaker === 'user' ? 'text-right' : 'text-left'}`}>
                    <span className={`inline-block px-4 py-2 rounded-2xl text-lg backdrop-blur-md shadow-sm ${
                        entry.speaker === 'user' 
                        ? 'bg-black/50 text-white' 
                        : 'bg-white/90 text-black font-medium'
                    }`}>
                        {entry.text}
                    </span>
                </div>
            ))}
         </div>
      </div>

      {/* Controls */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-30 flex gap-4">
        <button
            onClick={onEndCall}
            className="bg-red-600 hover:bg-red-500 text-white rounded-full p-4 shadow-lg transition transform hover:scale-110"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
      </div>

    </div>
  );
};

export default LiveCallView;
