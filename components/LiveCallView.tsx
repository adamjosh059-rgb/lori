
import React, { useState, useEffect, useRef } from 'react';
// FIX: Removed import for 'LiveSession' as it is not an exported member of the library.
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import type { CharacterConfig, IntensityConfig, LiveTranscriptEntry } from '../types';
import { decode, decodeAudioData, createBlob } from '../src/utils';

interface LiveCallViewProps {
  onEndCall: () => void;
  characterConfig: CharacterConfig;
  intensities: IntensityConfig;
  getSystemInstruction: (config: CharacterConfig, intensityConfig: IntensityConfig) => string;
}

const LiveCallView: React.FC<LiveCallViewProps> = ({ onEndCall, characterConfig, intensities, getSystemInstruction }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState('Connecting...');
  const [transcript, setTranscript] = useState<LiveTranscriptEntry[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');
  const apiKey = process.env.API_KEY;

  useEffect(() => {
    // FIX: Changed session type from 'LiveSession' to 'any' as 'LiveSession' is not exported.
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
        
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          callbacks: {
            onopen: () => {
              setStatus('Connected. Speak now.');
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
              setStatus(`Error: ${e.message}. Please try again.`);
            },
            onclose: () => {
              setStatus('Connection closed.');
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

  return (
    <div className="w-screen h-screen bg-slate-900 flex flex-col items-center justify-center relative font-sans text-white">
      <div className="absolute top-0 left-0 w-full h-full">
        <video ref={videoRef} autoPlay muted className="w-full h-full object-cover blur-sm opacity-30"></video>
        <div className="absolute top-0 left-0 w-full h-full bg-slate-900/50"></div>
      </div>

      <div className="z-10 flex flex-col items-center text-center">
        <div className={`relative w-48 h-48 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex items-center justify-center font-bold text-8xl mb-6 shadow-[0_0_20px_theme(colors.cyan.500)] transition-all duration-300 ${isSpeaking ? 'scale-110 shadow-[0_0_30px_theme(colors.fuchsia.500)]' : ''}`}>
          {characterConfig.name.charAt(0)}
           {isSpeaking && <div className="absolute inset-0 rounded-full border-4 border-white/50 animate-pulse"></div>}
        </div>
        <h2 className="text-4xl font-bold mb-2">{characterConfig.name}</h2>
        <p className="text-xl text-slate-300 mb-8">{status}</p>
        
        <div className="w-full max-w-2xl h-48 bg-slate-800/50 rounded-lg p-4 overflow-y-auto border border-slate-700">
            {transcript.map((entry, index) => (
                <div key={index} className={`mb-2 ${entry.speaker === 'user' ? 'text-right' : 'text-left'}`}>
                    <span className={`px-3 py-1 rounded-full text-sm ${entry.speaker === 'user' ? 'bg-fuchsia-600' : 'bg-slate-600'}`}>
                        {entry.speaker === 'user' ? 'You' : characterConfig.name}: {entry.text}
                    </span>
                </div>
            ))}
        </div>
      </div>

      <button
        onClick={onEndCall}
        className="absolute bottom-10 z-20 bg-red-600 hover:bg-red-500 text-white rounded-full p-4 transform transition hover:scale-110"
        aria-label="End call"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8l-8 8M8 8l8 8" />
        </svg>
      </button>
    </div>
  );
};

export default LiveCallView;
