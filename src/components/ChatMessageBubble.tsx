
import React from 'react';
import type { ChatMessage } from '../types';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  characterName: string;
  isLoading?: boolean;
  onPlayAudio?: (text: string) => void;
}

const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({ message, characterName, isLoading, onPlayAudio }) => {
  const isModel = message.role === 'model';

  const modelAvatar = (
    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex items-center justify-center font-bold text-xl flex-shrink-0 shadow-[0_0_10px_theme(colors.cyan.400)]">
      {characterName.charAt(0)}
    </div>
  );

  const userAvatar = (
    <div className="w-10 h-10 rounded-full bg-slate-600 flex items-center justify-center font-bold text-xl flex-shrink-0">
      Y
    </div>
  );

  return (
    <div className={`flex items-start gap-3 ${isModel ? 'justify-start' : 'justify-end'}`}>
      {isModel && modelAvatar}
      <div
        className={`flex flex-col max-w-md md:max-w-lg rounded-2xl shadow-lg ${
          isModel
            ? 'bg-slate-700 text-gray-100 rounded-tl-none'
            : 'bg-gradient-to-br from-fuchsia-600 to-blue-600 text-white rounded-tr-none'
        }`}
      >
        <div className="px-5 py-3">
            {message.image && <img src={message.image.url} alt="Content" className="rounded-lg mb-2 max-w-full h-auto" />}
            {message.video && <video src={message.video.url} controls className="rounded-lg mb-2 max-w-full h-auto" />}
            {isLoading ? (
            <div className="flex items-center justify-center space-x-1">
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-pulse"></span>
            </div>
            ) : (
            <p className="whitespace-pre-wrap">{message.text}</p>
            )}
        </div>
        
        {message.sources && message.sources.length > 0 && (
          <div className="border-t border-slate-600/50 px-5 py-2">
            <h4 className="text-xs font-bold text-slate-400 mb-2">Sources:</h4>
            <ul className="text-sm space-y-1">
              {message.sources.map((source, index) => (
                <li key={index} className="flex items-center gap-2">
                  <span className="text-cyan-400">&#8226;</span>
                  <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline truncate block" title={source.uri}>
                    {source.title || new URL(source.uri).hostname}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

      </div>
       {isModel && !isLoading && onPlayAudio && message.text && (
        <button 
          onClick={() => onPlayAudio(message.text)} 
          className="self-center ml-2 text-slate-500 hover:text-white transition-colors duration-200 p-1 rounded-full" 
          aria-label="Play audio response"
          title="Play audio"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 3.5a.75.75 0 01.75.75v11.5a.75.75 0 01-1.5 0V4.25A.75.75 0 0110 3.5zM5.5 6.5A.75.75 0 016.25 7.25v5.5a.75.75 0 01-1.5 0V7.25A.75.75 0 015.5 6.5zM14.5 6.5a.75.75 0 01.75.75v5.5a.75.75 0 01-1.5 0V7.25A.75.75 0 0114.5 6.5z" />
          </svg>
        </button>
      )}
      {!isModel && userAvatar}
    </div>
  );
};

export default ChatMessageBubble;
