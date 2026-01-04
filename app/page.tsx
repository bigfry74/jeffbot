'use client';

import { useChat } from 'ai/react';
import { useEffect, useRef, useState, memo, useCallback } from 'react';
import Link from 'next/link';
import NameEntry from './components/NameEntry';

// --- TYPES ---
interface MessagePart {
  type: 'text';
  text: string;
}

interface IChatMessage {
  id: string;
  role: string;
  content: string;
  parts?: MessagePart[];
}

interface Identity {
  id: string;
  name: string;
}

// --- SUB-COMPONENT: The Message Bubble ---
const ChatMessage = memo(({ 
  message, 
  userName 
}: { 
  message: IChatMessage; 
  userName: string 
}) => {
  const isUser = message.role === 'user';
  const hasParts = message.parts && message.parts.length > 0;
  
  // Robust Leakage Shield: Catch any programming-like syntax or tool names
  const LEAK_PATTERNS = /print\(|default_api|proclaimToTheMasses|recallFromMemory|readThePage|tool_call/gi;
  const isToolCallLeaking = !isUser && LEAK_PATTERNS.test(message.content);

  return (
    <div className={`flex ${isUser ? 'justify-end pl-12' : 'justify-start pr-12'}`}>
      <div
        className={`relative px-8 py-6 shadow-xl border-t border-l border-white/20 transition-all ${
          isUser
            ? 'bg-gradient-to-br from-blue-900 to-indigo-950 text-blue-50 rounded-bl-3xl rounded-tl-3xl rounded-tr-sm border-r-4 border-b-4 border-blue-950'
            : 'bg-[#fffdf0] text-amber-950 rounded-br-3xl rounded-tr-3xl rounded-tl-sm border-r-4 border-b-4 border-amber-900/20'
        }`}
      >
        <div className={`text-[9px] font-black uppercase tracking-[0.3em] mb-3 pb-1 border-b ${
          isUser ? 'border-blue-400/30 text-blue-300' : 'border-amber-900/10 text-amber-900/40'
        }`}>
          {isUser ? userName : "Sir Jeff o' Kirkby"}
        </div>

        <div className="text-lg italic leading-relaxed">
          {hasParts ? (
            message.parts?.map((part, i) => 
              part.type === 'text' ? <span key={i}>{part.text}</span> : null
            )
          ) : (
            <span>
              {isToolCallLeaking 
                ? message.content.split(LEAK_PATTERNS)[0] 
                : message.content}
              {isToolCallLeaking && (
                <span className="block mt-2 text-[10px] font-bold text-red-900/40 uppercase tracking-tighter">
                  ✠ [The word has been heralded to the masses] ✠
                </span>
              )}
            </span>
          )}
        </div>

        {!isUser && (
          <div className="absolute top-0 right-0 p-1 text-[10px] opacity-10">✠</div>
        )}
      </div>
    </div>
  );
});
ChatMessage.displayName = 'ChatMessage';

// --- SUB-COMPONENT: The Active Chat Interface ---
function ChatInterface({ userId, userName }: { userId: string, userName: string }) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lockRef = useRef(false);
  const [files, setFiles] = useState<FileList | undefined>(undefined);

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: '/api/chat',
    maxSteps: 5,
    body: {
      userId: userId
    },
    onResponse: () => { lockRef.current = false; },
    onError: () => { lockRef.current = false; }
  });

  const handlePetition = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (lockRef.current || isLoading || (!input.trim() && !files)) return;
    lockRef.current = true;
    
    handleSubmit(e, {
        experimental_attachments: files
    });
    setFiles(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [input, files, isLoading, handleSubmit]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-screen bg-[#f3e5ab] text-amber-950 font-serif relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(69,39,0,0.2)] z-20"></div>

      <header className="p-6 border-b-4 border-double border-amber-900/40 bg-[#e6d595] fixed top-0 w-full z-30 flex justify-between items-center shadow-2xl">
        <div className="flex flex-col items-start bg-amber-900/5 p-2 rounded border border-amber-900/10">
          <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-amber-900/60">Traveler Identity</span>
          <span className="text-red-900 font-black italic">{userName}</span>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden sm:block text-3xl drop-shadow-md">⚔️</div>
          <div className="text-center">
            <h1 className="text-2xl font-black tracking-[0.15em] uppercase text-red-950 drop-shadow-sm">Sir Jeff</h1>
            <div className="flex items-center justify-center gap-2">
              <span className="h-[1px] w-8 bg-amber-900/30"></span>
              <p className="text-[10px] text-amber-800 uppercase font-bold tracking-widest">Knight of the Kirkby Skip</p>
              <span className="h-[1px] w-8 bg-amber-900/30"></span>
            </div>
          </div>
          <div className="hidden sm:block text-3xl drop-shadow-md">⚔️</div>
        </div>

        <Link 
          href={`/memories?userId=${userId}`} 
          className="group flex items-center gap-2 bg-red-900/90 text-amber-50 px-4 py-2 rounded-sm border-2 border-amber-950 shadow-[4px_4px_0px_0px_rgba(69,26,3,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all active:scale-95"
        >
          <span className="text-xs font-bold uppercase tracking-widest">His Mind</span>
          <span className="group-hover:rotate-12 transition-transform">🧠</span>
        </Link>
      </header>

      <main className="flex-1 overflow-y-auto pt-32 pb-48 px-4 scrollbar-thin scrollbar-thumb-amber-900/20">
        <div className="max-w-3xl mx-auto space-y-8">
          {messages.length === 0 && (
            <div className="text-center mt-20 space-y-6 opacity-40">
              <div className="text-8xl">🏰</div>
              <p className="italic text-2xl font-light tracking-wide">
                &quot;Speak thy piece, {userName}, for the shadow of Grimace grows long...&quot;
              </p>
            </div>
          )}
          
          {messages.map((m) => (
            <ChatMessage key={m.id} message={m as any as IChatMessage} userName={userName} />
          ))}
          
          {isLoading && (
            <div className="flex justify-start animate-pulse">
              <div className="bg-[#fffdf0]/50 px-6 py-3 border-2 border-dashed border-amber-900/20 rounded-lg italic text-amber-900/60 text-sm">
                ⚔️ Jeff is searching his mind...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="fixed bottom-0 w-full bg-[#e6d595] border-t-8 border-double border-amber-900/40 p-6 z-30 shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">
        <form onSubmit={handlePetition} className="max-w-3xl mx-auto flex flex-col gap-2">
          {/* File Preview Area */}
          {files && files.length > 0 && (
            <div className="flex gap-2 mb-2 bg-[#fffdf0] p-2 border-2 border-amber-900/20 rounded shadow-inner animate-in fade-in slide-in-from-bottom-2">
              <div className="relative group">
                <div className="w-16 h-16 bg-amber-900/10 border border-amber-900/20 rounded flex items-center justify-center overflow-hidden">
                   <img 
                     src={URL.createObjectURL(files[0])} 
                     className="w-full h-full object-cover grayscale sepia contrast-125" 
                     alt="Evidence preview" 
                   />
                </div>
                <button 
                  type="button"
                  onClick={() => setFiles(undefined)}
                  className="absolute -top-2 -right-2 bg-red-900 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] shadow-lg hover:bg-red-800"
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-[10px] font-black uppercase text-red-900 tracking-widest">Surveillance Locked</span>
                <span className="text-[9px] italic text-amber-900/60 truncate max-w-[200px]">{files[0].name}</span>
              </div>
            </div>
          )}

          <div className="flex gap-4">
            <div className="relative flex-1">
                <input
                className="w-full bg-[#fffdf0] text-amber-950 rounded-sm pl-6 pr-12 py-5 border-2 border-amber-900/40 shadow-inner focus:outline-none focus:border-red-900 focus:ring-1 focus:ring-red-900 transition-all placeholder:text-amber-900/30 italic text-lg"
                value={input}
                onChange={handleInputChange}
                placeholder={`Petition the Knight, ${userName}...`}
                aria-label="Message Sir Jeff"
                disabled={isLoading}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xl opacity-20 pointer-events-none">🧠</div>
            </div>
            
            <input 
                type="file" 
                className="hidden" 
                ref={fileInputRef} 
                accept="image/*"
                onChange={(e) => setFiles(e.target.files || undefined)}
            />

            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                title="Attach Evidence"
                className={`bg-amber-900/10 hover:bg-amber-900/20 text-amber-900 border-2 border-amber-900/30 px-4 transition-all flex items-center justify-center ${files ? 'bg-red-900/10 border-red-900/30 text-red-900' : ''}`}
            >
                <span className="text-xl">📸</span>
            </button>

            <button
                type="submit"
                disabled={isLoading || (!input.trim() && !files)}
                className="group bg-red-900 hover:bg-red-800 text-amber-50 rounded-sm px-8 border-b-4 border-red-950 shadow-lg active:border-b-0 active:translate-y-[4px] transition-all disabled:opacity-50 disabled:grayscale"
            >
                <div className="flex flex-col items-center">
                <span className="font-black uppercase tracking-widest text-sm">Send</span>
                <span className="text-[10px] font-bold opacity-60">Petition</span>
                </div>
            </button>
          </div>
        </form>
        <p className="text-center text-[9px] uppercase tracking-[0.4em] mt-4 opacity-30 font-bold">
          Protected by the Kirkby Templar Watch
        </p>
      </footer>
    </div>
  );
}

// --- HELPER: Root Domain Cookie Setter ---
const setGlobalCookie = (name: string, value: string) => {
  const isProduction = typeof window !== 'undefined' && window.location.hostname.includes('gammonverse.co.uk');
  const domainPart = isProduction ? 'domain=.gammonverse.co.uk;' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; ${domainPart} max-age=31536000; SameSite=Lax; Secure`;
};

// --- MAIN COMPONENT: The Gatekeeper ---
export default function Chat() {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [loading, setLoading] = useState(true);

  const saveIdentity = useCallback((id: string, name: string) => {
    localStorage.setItem('funny-bot-id', id);
    localStorage.setItem('funny-bot-name', name);
    setGlobalCookie('userId', id);
    setGlobalCookie('userName', name);
    setIdentity({ id, name });
  }, []);

  useEffect(() => {
    try {
      const getCookieMap = () => document.cookie.split('; ').reduce((acc, curr) => {
        const [key, value] = curr.split('=');
        if (key && value) acc[key.trim()] = value.trim();
        return acc;
      }, {} as Record<string, string>);

      let cookies = getCookieMap();
      let currentId = cookies['userId'];
      let currentName = cookies['userName'] ? decodeURIComponent(cookies['userName']) : '';

      if (!currentId) {
        currentId = localStorage.getItem('funny-bot-id') || crypto.randomUUID();
      }
      if (!currentName) {
        currentName = localStorage.getItem('funny-bot-name') || '';
      }

      if (currentName) {
        saveIdentity(currentId, currentName);
      } else {
        localStorage.setItem('funny-bot-id', currentId);
        setGlobalCookie('userId', currentId);
        setIdentity({ id: currentId, name: '' }); 
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Failed to initialize traveler identity:', error);
      setLoading(false);
    }
  }, [saveIdentity]);

  const handleNameSet = (name: string) => {
    if (identity?.id) {
      saveIdentity(identity.id, name);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[#f3e5ab] flex items-center justify-center text-amber-900 animate-pulse font-serif">
        <div className="text-center">
          <div className="text-6xl mb-4">🏰</div>
          <p className="uppercase tracking-widest font-bold">Opening the Gates...</p>
        </div>
      </div>
    );
  }

  if (!identity?.name) {
    return <NameEntry onNameSet={handleNameSet} />;
  }

  return <ChatInterface userId={identity.id} userName={identity.name} />;
}