'use client';

import { useState, useRef, useEffect } from 'react';
import ChatMessage from '../../components/ChatMessage.js';
import Link from 'next/link';

export default function FinderPage() {
  const [mode, setMode] = useState('search'); // 'search' | 'chat'
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Simple search mode
  async function handleSearch(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    setLoading(true);
    setSearchQuery(input.trim());
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(input.trim())}`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (err) {
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }

  // Chat mode
  async function handleChat(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMessage = { role: 'user', content: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages.map(m => ({ role: m.role, content: m.content })) })
      });
      const data = await res.json();
      if (data.error) {
        setMessages([...newMessages, { role: 'assistant', content: `⚠️ ${data.error}` }]);
      } else {
        setMessages([...newMessages, { role: 'assistant', content: data.content }]);
      }
    } catch (err) {
      setMessages([...newMessages, { role: 'assistant', content: `Error de conexion: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Mode tabs */}
      <div className="flex gap-2 mb-4">
        <button onClick={() => setMode('search')}
          className={`px-4 py-2 rounded-lg text-sm transition-colors ${mode === 'search' ? 'bg-cyan-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
          Busqueda rapida
        </button>
        <button onClick={() => setMode('chat')}
          className={`px-4 py-2 rounded-lg text-sm transition-colors ${mode === 'chat' ? 'bg-cyan-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
          Chat AI
        </button>
      </div>

      {/* Search mode */}
      {mode === 'search' && (
        <>
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              placeholder="Buscar skills por palabra clave... (ej: pdf, marketing, docker)"
              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
              disabled={loading} />
            <button type="submit" disabled={loading || !input.trim()}
              className="px-6 py-3 bg-cyan-600 text-white rounded-xl text-sm font-medium hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              {loading ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          <div className="flex-1 overflow-y-auto">
            {searchResults.length === 0 && !searchQuery && (
              <div className="text-center text-gray-500 mt-16">
                <p className="text-2xl mb-2">Skill Finder</p>
                <p className="text-sm">Busca entre 1300+ skills disponibles por palabra clave.</p>
                <p className="text-xs mt-4 text-gray-600">Ej: "pdf", "marketing", "docker", "copywriting", "security"</p>
              </div>
            )}
            {searchResults.length === 0 && searchQuery && (
              <div className="text-center text-gray-500 mt-16">
                <p className="text-sm">No se encontraron skills para "{searchQuery}"</p>
                <p className="text-xs mt-2 text-gray-600">Proba con otras palabras clave</p>
              </div>
            )}
            {searchResults.length > 0 && (
              <div>
                <p className="text-sm text-gray-400 mb-3">{searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''} para "{searchQuery}"</p>
                <div className="space-y-3">
                  {searchResults.map((skill, i) => (
                    <div key={i} className="border border-gray-700 rounded-xl p-4 bg-gray-800/50 hover:bg-gray-800 transition-colors">
                      <h3 className="font-semibold text-cyan-400 text-sm">{skill.name}</h3>
                      <p className="text-gray-400 text-xs mt-1">{skill.description}</p>
                      {skill.tags && skill.tags.length > 0 && (
                        <div className="flex gap-1 mt-2 flex-wrap">
                          {skill.tags.map((tag, j) => (
                            <span key={j} className="text-xs px-2 py-0.5 bg-gray-700 rounded-full text-gray-400">{tag}</span>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2 mt-3">
                        <a href={skill.githubUrl} target="_blank" rel="noopener noreferrer"
                          className="text-xs px-3 py-1 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors">
                          Ver en GitHub
                        </a>
                        <Link href={`/import?url=${encodeURIComponent(skill.githubUrl)}`}
                          className="text-xs px-3 py-1 rounded-lg bg-cyan-700 text-white hover:bg-cyan-600 transition-colors">
                          Importar
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Chat mode */}
      {mode === 'chat' && (
        <>
          <div className="flex-1 overflow-y-auto pb-4">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 mt-16">
                <p className="text-2xl mb-2">Chat AI</p>
                <p className="text-sm">Describe lo que necesitas y Claude te recomienda la skill ideal.</p>
                <p className="text-xs mt-2 text-yellow-500/70">Requiere creditos en tu cuenta de Anthropic (console.anthropic.com)</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <ChatMessage key={i} role={msg.role} content={msg.content} />
            ))}
            {loading && (
              <div className="flex justify-start mb-4">
                <div className="bg-gray-800 rounded-2xl px-4 py-3 text-gray-400 text-sm">Buscando skills...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleChat} className="flex gap-2 pt-4 border-t border-gray-800">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              placeholder="Describe que skill necesitas..."
              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
              disabled={loading} />
            <button type="submit" disabled={loading || !input.trim()}
              className="px-6 py-3 bg-cyan-600 text-white rounded-xl text-sm font-medium hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              Enviar
            </button>
          </form>
        </>
      )}
    </div>
  );
}
