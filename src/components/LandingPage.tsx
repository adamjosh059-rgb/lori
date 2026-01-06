
import React from 'react';

interface LandingPageProps {
  onSelectLanguage: (lang: 'English' | 'Urdu' | 'Punjabi') => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onSelectLanguage }) => {
  return (
    <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center p-6 text-white font-sans z-50 overflow-y-auto">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full bg-slate-950 z-[-1]"></div>
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-fuchsia-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center max-w-lg w-full animate-fade-in-up">
         <div className="w-24 h-24 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 mx-auto flex items-center justify-center text-5xl font-bold mb-8 shadow-[0_0_30px_theme(colors.cyan.500)] ring-4 ring-white/10">
            L
         </div>
         
         <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 mb-4 tracking-tight">
            Lori AI
         </h1>
         <p className="text-lg text-slate-300 mb-10 font-light leading-relaxed">
            Please select your preferred language to begin.
         </p>

         <div className="space-y-4 w-full px-2">
            <button 
                onClick={() => onSelectLanguage('English')}
                className="w-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-fuchsia-500 text-white p-5 rounded-xl transition-all duration-200 flex items-center justify-between group shadow-lg"
            >
                <div className="text-left">
                    <span className="block font-bold text-lg">English</span>
                    <span className="block text-xs text-slate-400 font-mono mt-0.5">STANDARD</span>
                </div>
                <span className="text-slate-500 group-hover:text-fuchsia-400 text-xl transform group-hover:translate-x-1 transition-transform">→</span>
            </button>

            <button 
                onClick={() => onSelectLanguage('Urdu')}
                className="w-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-fuchsia-500 text-white p-5 rounded-xl transition-all duration-200 flex items-center justify-between group shadow-lg"
            >
                <div className="text-left">
                    <span className="block font-bold text-lg">Urdu</span>
                    <span className="block text-xs text-slate-400 font-mono mt-0.5">ROMAN URDU (ENGLISH ALPHABET)</span>
                </div>
                <span className="text-slate-500 group-hover:text-fuchsia-400 text-xl transform group-hover:translate-x-1 transition-transform">→</span>
            </button>

            <button 
                onClick={() => onSelectLanguage('Punjabi')}
                className="w-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-fuchsia-500 text-white p-5 rounded-xl transition-all duration-200 flex items-center justify-between group shadow-lg"
            >
                <div className="text-left">
                    <span className="block font-bold text-lg">Punjabi</span>
                    <span className="block text-xs text-slate-400 font-mono mt-0.5">PAKISTANI DIALECT (ROMAN)</span>
                </div>
                <span className="text-slate-500 group-hover:text-fuchsia-400 text-xl transform group-hover:translate-x-1 transition-transform">→</span>
            </button>
         </div>
      </div>
    </div>
  );
};

export default LandingPage;
