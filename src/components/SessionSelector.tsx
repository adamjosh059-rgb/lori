
import React, { useState, useEffect } from 'react';
import { SessionSummary } from '../types';

interface SessionSelectorProps {
  sessions: SessionSummary[];
  onSelectSession: (id: string) => void;
  onCreateSession: (name: string, language: 'English' | 'Urdu' | 'Punjabi') => void;
  isLoading: boolean;
  initialLanguage?: 'English' | 'Urdu' | 'Punjabi';
  onBackToHome: () => void;
}

const SessionSelector: React.FC<SessionSelectorProps> = ({ sessions, onSelectSession, onCreateSession, isLoading, initialLanguage, onBackToHome }) => {
  const [newName, setNewName] = useState('');
  const [newLanguage, setNewLanguage] = useState<'English' | 'Urdu' | 'Punjabi'>('English');

  useEffect(() => {
    if (initialLanguage) {
        setNewLanguage(initialLanguage);
    }
  }, [initialLanguage]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      onCreateSession(newName.trim(), newLanguage);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-white font-sans relative">
      <button 
        onClick={onBackToHome}
        className="absolute top-6 left-6 flex items-center text-slate-400 hover:text-white transition"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Change Language
      </button>

      <div className="max-w-md w-full bg-slate-800/50 border border-slate-700 rounded-2xl p-8 shadow-2xl backdrop-blur-sm animate-fade-in-up">
        <div className="text-center mb-8">
           <div className="w-16 h-16 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 mx-auto flex items-center justify-center text-3xl font-bold mb-4 shadow-[0_0_20px_theme(colors.cyan.500)]">L</div>
           <h1 className="text-2xl font-bold text-white">Select a Session</h1>
           <p className="text-slate-400 mt-1 text-sm">Continue chatting or start fresh.</p>
        </div>

        <form onSubmit={handleCreate} className="mb-8">
          <label className="block text-sm font-medium text-slate-300 mb-2">Start New Interaction</label>
          <div className="flex flex-col gap-3">
            <input 
              type="text" 
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Give this chat a name..."
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-fuchsia-500 focus:outline-none placeholder-slate-500"
              disabled={isLoading}
            />
            <div className="flex gap-2">
                <select
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value as any)}
                    className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-fuchsia-500 focus:outline-none flex-1"
                    disabled={isLoading}
                >
                    <option value="English">English</option>
                    <option value="Urdu">Urdu</option>
                    <option value="Punjabi">Punjabi (Pakistani)</option>
                </select>
                <button 
                type="submit"
                disabled={!newName.trim() || isLoading}
                className="bg-fuchsia-600 hover:bg-fuchsia-500 text-white px-6 py-2 rounded-lg font-medium transition disabled:opacity-50 flex-shrink-0 shadow-lg shadow-fuchsia-900/50"
                >
                Start
                </button>
            </div>
          </div>
        </form>

        <div className="space-y-3">
           <h2 className="text-sm font-medium text-slate-300 mb-2">Recent Sessions</h2>
           <div className="max-h-60 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
             {sessions.length === 0 && <p className="text-slate-500 text-sm italic text-center py-4">No previous sessions found.</p>}
             {sessions.map(session => (
               <button
                 key={session.id}
                 onClick={() => onSelectSession(session.id)}
                 className="w-full text-left p-3 rounded-lg bg-slate-700/50 hover:bg-slate-700 border border-slate-600/50 hover:border-cyan-500/50 transition group"
               >
                 <div className="flex justify-between items-center">
                   <span className="font-medium text-slate-200 group-hover:text-white truncate">{session.name}</span>
                   <span className="text-xs text-slate-500">{new Date(session.lastUpdated).toLocaleDateString()}</span>
                 </div>
               </button>
             ))}
           </div>
        </div>
      </div>
    </div>
  );
};
export default SessionSelector;
