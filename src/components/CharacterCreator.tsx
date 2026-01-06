import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import type { IntensityConfig, CharacterConfig } from '../types';

interface CharacterCreatorProps {
  intensities: IntensityConfig;
  onIntensitiesChange: (newIntensities: IntensityConfig) => void;
  config: CharacterConfig;
  onConfigChange: (newConfig: CharacterConfig) => void;
  apiKey?: string;
}

const IntensitySlider: React.FC<{
  label: string;
  value: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({ label, value, onChange }) => (
    <div>
        <div className="flex justify-between items-center mb-1">
            <label className="text-sm font-medium text-slate-300">
                {label}
            </label>
            <span className="text-xs font-mono px-2 py-1 bg-slate-700 rounded-md">{value}</span>
        </div>
        <input
            type="range"
            min="0"
            max="100"
            value={value}
            onChange={onChange}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer range-lg accent-fuchsia-500"
        />
    </div>
);

const CharacterCreator: React.FC<CharacterCreatorProps> = ({ intensities, onIntensitiesChange, config, onConfigChange, apiKey }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);

  const handleIntensityChange = (e: React.ChangeEvent<HTMLInputElement>, name: keyof IntensityConfig) => {
    onIntensitiesChange({ ...intensities, [name]: parseInt(e.target.value, 10) });
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onConfigChange({ ...config, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onConfigChange({ ...config, avatarVideo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onConfigChange({ ...config, name: e.target.value });
  }

  const generateAIAvatar = async () => {
    if (!apiKey) return;
    setIsGeneratingAvatar(true);
    try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `A highly realistic, cinematic close-up portrait of ${config.name}, a strikingly beautiful 23-year-old woman with long, flowing dark hair and piercing emerald green eyes. She has a soft, seductive expression, looking directly into the camera with an intimate and alluring gaze. The lighting is warm and moody, emphasizing her elegant features. Photorealistic, 8k resolution, professional studio lighting, shallow depth of field.`;
        
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: { numberOfImages: 1 },
        });
        const base64Image = response.generatedImages?.[0]?.image?.imageBytes;
        if (base64Image) {
            onConfigChange({ ...config, avatar: `data:image/png;base64,${base64Image}` });
        }
    } catch (e) {
        console.error("Failed to generate avatar:", e);
    } finally {
        setIsGeneratingAvatar(false);
    }
  };

  return (
    <div className={`w-full md:w-1/3 bg-slate-800/50 border-r border-slate-700 p-6 shadow-2xl transition-all duration-300 md:relative absolute z-10 ${isExpanded ? 'h-full' : 'h-auto'} md:h-screen overflow-y-auto custom-scrollbar`}>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-500 to-cyan-500">
          Settings
        </h2>
        <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="md:hidden bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg"
        >
            {isExpanded ? 'Collapse' : 'Adjust'}
        </button>
      </div>

      <div className={`${isExpanded ? 'block' : 'hidden'} md:block space-y-8`}>
        
        {/* Avatar Section */}
        <div>
            <h3 className="text-lg font-bold text-white mb-2">Avatar & Persona</h3>
            <p className="text-slate-400 text-sm mb-4">Lori's seductive presence is her greatest asset. Give her a face that matches her voice.</p>
            
            <div className="flex flex-col items-center gap-4 mb-4">
                <div className="relative group w-32 h-32">
                    {config.avatarVideo ? (
                         <video 
                            src={config.avatarVideo}
                            className="w-full h-full rounded-full object-cover border-2 border-fuchsia-500 shadow-[0_0_15px_theme(colors.fuchsia.500)]"
                            muted
                            loop
                            autoPlay
                         />
                    ) : config.avatar ? (
                        <img 
                            src={config.avatar} 
                            alt="Avatar" 
                            className="w-full h-full rounded-full object-cover border-2 border-fuchsia-500 shadow-[0_0_15px_theme(colors.fuchsia.500)]"
                        />
                    ) : (
                        <div className="w-full h-full rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex items-center justify-center font-bold text-3xl text-white border-2 border-transparent">
                            {config.name.charAt(0)}
                        </div>
                    )}
                    {isGeneratingAvatar && (
                        <div className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-fuchsia-500 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    )}
                </div>
                
                <div className="grid grid-cols-2 gap-2 w-full">
                    <button 
                        onClick={generateAIAvatar}
                        disabled={isGeneratingAvatar || !apiKey}
                        className="col-span-2 bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition shadow-lg disabled:opacity-50"
                    >
                        {isGeneratingAvatar ? 'Visualizing...' : 'Generate Realistic Avatar'}
                    </button>
                    
                    <label 
                        htmlFor="avatar-upload" 
                        className="bg-slate-700 hover:bg-slate-600 text-white text-[10px] text-center px-2 py-2 rounded-lg cursor-pointer transition uppercase tracking-wider"
                    >
                        Upload Image
                    </label>
                    <input type="file" id="avatar-upload" accept="image/*" onChange={handleAvatarUpload} className="hidden" />

                    <label 
                        htmlFor="video-upload" 
                        className="bg-slate-700 hover:bg-slate-600 text-white text-[10px] text-center px-2 py-2 rounded-lg cursor-pointer transition uppercase tracking-wider"
                    >
                        Upload Video
                    </label>
                    <input type="file" id="video-upload" accept="video/*" onChange={handleVideoUpload} className="hidden" />
                </div>
            </div>
            
             <div className="mb-2">
                <label className="text-sm font-medium text-slate-300 block mb-1">Display Name</label>
                <input 
                    type="text" 
                    value={config.name}
                    onChange={handleNameChange}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-fuchsia-500 focus:outline-none"
                />
            </div>
        </div>

        {/* Intensities Section */}
        <div>
            <h3 className="text-lg font-bold text-white mb-2">Personality Tuner</h3>
            <p className="text-slate-400 text-sm mb-6">Fine-tune Lori's seductive energy and focus in real-time.</p>
            <div className="space-y-6">
                <IntensitySlider 
                    label="Talkative"
                    value={intensities.talkative}
                    onChange={(e) => handleIntensityChange(e, 'talkative')}
                />
                <IntensitySlider 
                    label="Work-Focused"
                    value={intensities.workFocused}
                    onChange={(e) => handleIntensityChange(e, 'workFocused')}
                />
                <IntensitySlider 
                    label="Social"
                    value={intensities.social}
                    onChange={(e) => handleIntensityChange(e, 'social')}
                />
                <IntensitySlider 
                    label="Intimate"
                    value={intensities.intimate}
                    onChange={(e) => handleIntensityChange(e, 'intimate')}
                />
            </div>
        </div>

      </div>
    </div>
  );
};

export default CharacterCreator;