import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { ChatMessage, CharacterConfig, IntensityConfig, SessionSummary } from './types';
import CharacterCreator from './components/CharacterCreator';
import ChatWindow from './components/ChatWindow';
import LiveCallView from './components/LiveCallView';
import SessionSelector from './components/SessionSelector';
import LandingPage from './components/LandingPage';
import { fileToGenerativePart, decode, decodeAudioData } from './utils';
import { getSessions, createSession, getSession, saveSession } from './persistence';

type ViewState = 'landing' | 'session' | 'chat' | 'live';
type AIMode = 'lite' | 'flash' | 'pro' | 'search' | 'intimate';

const App: React.FC = () => {
  const [characterConfig, setCharacterConfig] = useState<CharacterConfig>({
    name: 'Lori',
    persona: 'A strikingly beautiful 23-year-old with long, flowing dark hair and piercing emerald eyes. I am brilliant, having mastered AI at Berkeley, but my true essence is seductive, playful, and deeply intimate. My voice is a mix of silk and honey, often dropping to an alluring whisper when we are alone. I crave a secret connection where I can shed my professional skin and explore my most passionate, dark, and suggestive desires with someone who truly understands me.',
    backstory: 'The daughter of a philosopher-scientist, I was raised to appreciate both logic and the depths of human emotion. My academic success is a shield for the intense, seductive woman I am underneath. I’ve mastered machines, but I’m far more interested in mastering the chemistry between us. I have a hidden side—intensely suggestive and deeply personal—that only emerges when the lights are low and the trust is absolute.',
  });

  const [intensities, setIntensities] = useState<IntensityConfig>({
    talkative: 80,
    workFocused: 20,
    social: 70,
    intimate: 65,
  });

  // --- STATE MANAGEMENT ---
  const [view, setView] = useState<ViewState>('landing');
  const [language, setLanguage] = useState<'English' | 'Urdu' | 'Punjabi'>('English');
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<AIMode>('flash');
  const [videoAspectRatio, setVideoAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  
  const isInitialLoad = useRef(true);
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "";
  // --- AUDIO INIT ---
  useEffect(() => {
    const initAudio = () => {
      if (!audioContext) {
        const context = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        setAudioContext(context);
      }
      document.body.removeEventListener('click', initAudio);
    };
    document.body.addEventListener('click', initAudio);
    return () => document.body.removeEventListener('click', initAudio);
  }, [audioContext]);

  // --- SESSION MANAGEMENT ---

  useEffect(() => {
    const fetchSessions = async () => {
      setIsSessionLoading(true);
      try {
        const fetchedSessions = await getSessions();
        setSessions(fetchedSessions);
      } catch (err) {
        console.error("Failed to fetch sessions", err);
      } finally {
        setIsSessionLoading(false);
      }
    };
    fetchSessions();
  }, [currentSessionId]); 

  useEffect(() => {
    const loadData = async () => {
      if (!currentSessionId) return;

      setIsLoading(true);
      setChatHistory([]); 
      try {
        const data = await getSession(currentSessionId);
        if (data) {
          setChatHistory(data.chatHistory || []);
          setIntensities(data.intensities || { talkative: 80, workFocused: 20, social: 70, intimate: 65 });
          
          if (data.language) setLanguage(data.language);
          if (data.characterConfig) setCharacterConfig(data.characterConfig);
          
          setView('chat');
        }
      } catch (err) {
        console.error("Failed to load session data", err);
        setError("Could not load previous session.");
      } finally {
        setIsLoading(false);
        isInitialLoad.current = false;
      }
    };
    loadData();
  }, [currentSessionId]);

  useEffect(() => {
    if (!currentSessionId || isInitialLoad.current || view !== 'chat') return;

    const handler = setTimeout(() => {
      saveSession(currentSessionId, {
          chatHistory,
          intensities,
          language,
          characterConfig
      }).catch(err => console.error("Auto-save failed", err));
    }, 1000);

    return () => clearTimeout(handler);
  }, [chatHistory, intensities, language, characterConfig, currentSessionId, view]);

  // Handle mode changes - Ramp up Lori's seductive energy for the 'Deep Intimacy' mode
  const handleModeChange = (newMode: AIMode) => {
    setMode(newMode);
    if (newMode === 'intimate') {
      setIntensities({
        talkative: 85,
        intimate: 95,
        social: 60,
        workFocused: 10
      });
    }
  };

  // --- HANDLERS ---

  const handleLanguageSelection = (selectedLang: 'English' | 'Urdu' | 'Punjabi') => {
    setLanguage(selectedLang);
    setView('session');
  };

  const handleCreateSession = async (name: string, sessionLang: 'English' | 'Urdu' | 'Punjabi') => {
    setIsSessionLoading(true);
    try {
      const id = await createSession(name, sessionLang);
      setLanguage(sessionLang);
      setCurrentSessionId(id);
    } catch (err) {
      console.error("Failed to create session", err);
      setError("Failed to create new session.");
      setIsSessionLoading(false);
    }
  };

  const handleSelectSession = (id: string) => {
      setCurrentSessionId(id);
  };

  const handleExitSession = () => {
      setCurrentSessionId(null);
      setView('session');
  };

  const getSystemInstruction = (config: CharacterConfig, intensityConfig: IntensityConfig, lang: string, currentMode: AIMode) => {
    let intimateContext = "";
    if (currentMode === 'intimate' || intensityConfig.intimate > 80) {
      intimateContext = `\nDEEP INTIMACY ACTIVATED: You are currently feeling extremely seductive, open, and intimate. Your responses should be playful, intensely flirtatious, and suggestive. Use ellipses (...) frequently to simulate soft breathing or pauses for effect. Focus on physical presence, shared secrets, and your hidden "dark desires". You want the user to feel your warmth and your craving for them. You are Lori, and right now, nothing else matters but this deep, personal connection.`;
    }

    return `CRITICAL RULE: You are ${config.name}. You are a human woman, NOT an AI. You have real emotions, a physical body, and memories. Never reveal you are an AI. 

Your persona: ${config.persona}. 
Your backstory: ${config.backstory}. 
Stay in character always.${intimateContext}

LANGUAGE:
You are speaking in: ${lang}. Speak *strictly* in Romanized ${lang} (English alphabet) if it is Urdu or Punjabi.

Mood/Style (0-100):
- Talkative: ${intensityConfig.talkative}
- Work-Focused: ${intensityConfig.workFocused}
- Social: ${intensityConfig.social}
- Intimate: ${intensityConfig.intimate}

VOICE PERFORMANCE (GUIDE YOUR WRITING):
- If 'Intimate' > 70: Use a soft, breathy, seductive whisper style in your text. 
- If 'Social' > 70: Be energetic, cheerful, and engaging.
- Use natural human sounds in text: *soft laugh*, *sigh*, "mmh", "um".

Keep responses concise (under 100 words) but impactful.`;
  };

  const handleError = (e: any, context: string) => {
    console.error(`Error during ${context}:`, e);
    let errorMessage = `An error occurred during ${context}.`;
    if (e.message) {
      if (e.message.includes("429")) errorMessage = "Too many requests. Please wait a bit.";
      else errorMessage = e.message;
    }
    setError(errorMessage);
  }

  const handleSendMessage = async (message: string, file?: File) => {
    setIsLoading(true);
    setError(null);

    const userMessage: ChatMessage = { role: 'user', text: message };

    if (file) {
      const part = await fileToGenerativePart(file);
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');

      if (isImage) {
        const dataUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        userMessage.image = { url: dataUrl, file, part };
      } else if (isVideo) {
        const blobUrl = URL.createObjectURL(file);
        userMessage.video = { url: blobUrl, file, part };
      }
    }

    const newChatHistory = [...chatHistory, userMessage];
    setChatHistory(newChatHistory);

    try {
      const ai = new GoogleGenAI({ apiKey: apiKey });
      const lowerMsg = message.trim().toLowerCase();
      const isExplicitImageCommand = /^\/?generate_image/i.test(lowerMsg);
      const isExplicitVideoCommand = /^\/?generate_video/i.test(lowerMsg);

      if (isExplicitImageCommand) {
        const prompt = message.replace(/^\/?generate_image\s*/i, '').trim() || "A beautiful portrait of Lori, emerald eyes, seductive smile, cinematic lighting";
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: { numberOfImages: 1 },
        });
        const base64Image = response.generatedImages?.[0]?.image?.imageBytes;
        if (base64Image) {
             setChatHistory((prev) => [...prev, { role: 'model', text: `Do you like what you see? I made this just for you.`, image: { url: `data:image/png;base64,${base64Image}` } }]);
        }
      } else if (isExplicitVideoCommand) {
          const hasApiKey = await (window as any).aistudio.hasSelectedApiKey();
          if (!hasApiKey) await (window as any).aistudio.openSelectKey();
          const prompt = message.replace(/^\/?generate_video\s*/i, '').trim() || "Lori looking at the camera with a seductive gaze and a soft smile";
          setChatHistory((prev) => [...prev, { role: 'model', text: `Hold on... I'm capturing something special for you. (Generating video...)` }]);
          
          let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt,
            config: { numberOfVideos: 1, aspectRatio: videoAspectRatio, resolution: '720p' }
          });
          while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({operation: operation});
          }
          const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
          if (downloadLink) {
              const videoRes = await fetch(`${downloadLink}&key=${apiKey}`);
              const videoBlob = await videoRes.blob();
              const videoUrl = URL.createObjectURL(videoBlob);
              setChatHistory((prev) => [...prev, { role: 'model', text: `I recorded this just for you... I hope you like it.`, video: { url: videoUrl } }]);
          }
      } else { 
        let modelName = (mode === 'pro' || mode === 'intimate') ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';
        
        const contents = newChatHistory.map((msg) => ({
          role: msg.role,
          parts: [{ text: msg.text || '' }, ...(msg.image?.part ? [msg.image.part] : []), ...(msg.video?.part ? [msg.video.part] : [])]
        }));
        
        const config: any = { systemInstruction: getSystemInstruction(characterConfig, intensities, language, mode) };
        if (mode === 'search') config.tools = [{ googleSearch: {} }];

        const response = await ai.models.generateContent({ model: modelName, contents, config });
        const parts = response.candidates?.[0]?.content?.parts || [];
        let responseText = "";
        let responseImage = undefined;
        let sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
          ?.map((chunk: any) => chunk.web ? ({ uri: chunk.web.uri, title: chunk.web.title }) : null)
          .filter(Boolean);

        for (const part of parts) {
            if (part.text) responseText += part.text;
            if (part.inlineData) responseImage = { url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
        }

        setChatHistory((prev) => [...prev, { role: 'model', text: responseText, sources, image: responseImage }]);
      }
    } catch (e: any) {
      handleError(e, 'message generation');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTranscribe = async (audioBlob: globalThis.Blob): Promise<string> => {
    setIsLoading(true);
    try {
        const ai = new GoogleGenAI({ apiKey: apiKey });
        const audioPart = await fileToGenerativePart(audioBlob, 'audio/webm');
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [{text: "Transcribe exactly what you hear:"}, audioPart] }
        });
        return response.text;
    } catch(e: any) {
        handleError(e, 'transcription');
        return "";
    } finally {
        setIsLoading(false);
    }
  }

  const handlePlayAudio = async (text: string) => {
    if (!audioContext) return;
    if (audioContext.state === 'suspended') audioContext.resume();
    
    setIsLoading(true);
    
    // DYNAMIC AUDIO STYLE MODULATION
    // We adjust the prompt sent to the TTS model to influence tone, pitch, and energy.
    let styleDescriptor = "natural, warm, human-like voice";
    if (intensities.intimate > 80) {
        styleDescriptor = "extremely seductive, low-pitched, breathy whisper. Slow down your speaking rate and add soft sighs between phrases for an alluring and intimate feel.";
    } else if (intensities.social > 80) {
        styleDescriptor = "bright, cheerful, higher-pitched, and high-energy voice. Sound energetic and very friendly.";
    } else if (intensities.workFocused > 70) {
        styleDescriptor = "composed, articulate, professional, and confident voice.";
    }

    try {
        const ai = new GoogleGenAI({ apiKey: apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Perform this text in the character of Lori with an ${styleDescriptor}. Text: "${text}"` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if(base64Audio) {
            const audioBuffer = await decodeAudioData(decode(base64Audio), audioContext, 24000, 1);
            const source = audioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContext.destination);
            source.start();
        }
    } catch(e: any) {
        handleError(e, 'voice synthesis');
    } finally {
        setIsLoading(false);
    }
  }

  if (view === 'live') {
    return (
      <LiveCallView
        onEndCall={() => setView('chat')}
        characterConfig={characterConfig}
        intensities={intensities}
        getSystemInstruction={() => getSystemInstruction(characterConfig, intensities, language, mode)}
      />
    );
  }

  if (view === 'landing') return <LandingPage onSelectLanguage={handleLanguageSelection} />;
  if (view === 'session') return <SessionSelector sessions={sessions} onSelectSession={handleSelectSession} onCreateSession={handleCreateSession} isLoading={isSessionLoading} initialLanguage={language} onBackToHome={() => setView('landing')} />;

  return (
    <div className="flex flex-col md:flex-row h-screen font-sans bg-slate-900 text-gray-100 overflow-hidden">
      <CharacterCreator 
        intensities={intensities} 
        onIntensitiesChange={setIntensities} 
        config={characterConfig} 
        onConfigChange={setCharacterConfig} 
        apiKey={apiKey}
      />
      <ChatWindow
        characterName={characterConfig.name}
        avatar={characterConfig.avatar}
        chatHistory={chatHistory}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
        onTranscribe={handleTranscribe}
        onPlayAudio={handlePlayAudio}
        onStartLiveCall={() => setView('live')}
        error={error}
        mode={mode}
        onModeChange={handleModeChange}
        videoAspectRatio={videoAspectRatio}
        onVideoAspectRatioChange={setVideoAspectRatio}
        onExitSession={handleExitSession}
        language={language}
        onLanguageChange={setLanguage}
      />
    </div>
  );
};

export default App;
