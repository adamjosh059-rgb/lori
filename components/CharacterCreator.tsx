
import React, { useState } from 'react';
import type { IntensityConfig } from '../types';

interface CharacterCreatorProps {
  intensities: IntensityConfig;
  onIntensitiesChange: (newIntensities: IntensityConfig) => void;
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

const CharacterCreator: React.FC<CharacterCreatorProps> = ({ intensities, onIntensitiesChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>, name: keyof IntensityConfig) => {
    onIntensitiesChange({ ...intensities, [name]: parseInt(e.target.value, 10) });
  };


  return (
    <div className={`w-full md:w-1/3 bg-slate-800/50 border-r border-slate-700 p-6 shadow-2xl transition-all duration-300 md:relative absolute z-10 ${isExpanded ? 'h-full' : 'h-auto'} md:h-screen overflow-y-auto`}>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-500 to-cyan-500">
          Personality Tuner
        </h2>
        <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="md:hidden bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg"
        >
            {isExpanded ? 'Collapse' : 'Adjust'}
        </button>
      </div>

      <div className={`${isExpanded ? 'block' : 'hidden'} md:block`}>
        <p className="text-slate-400 mb-6">Adjust Lori's current mood and focus in real-time. These changes will influence her responses immediately.</p>
        <div className="space-y-6">
            <IntensitySlider 
                label="Talkative"
                value={intensities.talkative}
                onChange={(e) => handleChange(e, 'talkative')}
            />
            <IntensitySlider 
                label="Work-Focused"
                value={intensities.workFocused}
                onChange={(e) => handleChange(e, 'workFocused')}
            />
             <IntensitySlider 
                label="Social"
                value={intensities.social}
                onChange={(e) => handleChange(e, 'social')}
            />
             <IntensitySlider 
                label="Intimate"
                value={intensities.intimate}
                onChange={(e) => handleChange(e, 'intimate')}
            />
        </div>
      </div>
    </div>
  );
};

export default CharacterCreator;
