import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  RotateCcw,
  AlertCircle,
  X
} from 'lucide-react';
import { chatWithAI } from '../services/api';

const STARTER_PROMPTS = [
  'Plan a 3-day budget trip to Varanasi',
  'Best street food spots in Old Delhi',
  '3-day Jaipur trip under ₹10,000',
  'Hotels in Goa for a weekend'
];

function createInitialMessages() {
  return [
    {
      id: 'intro-1',
      role: 'assistant',
      content:
        "Namaste! I'm **TripNest AI**. Ask me anything about Indian travel — itineraries, places to visit, hotels, food, or budgets in English or Hinglish.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isIntro: true
    }
  ];
}

function formatInlineNodes(text) {
  if (!text) return null;
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index} className="italic">{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={index}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-600 underline hover:text-sky-700 font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

function FormattedMessage({ content, isUser }) {
  if (!content) return null;
  const lines = content.split('\n');
  const elements = [];
  let currentList = [];
  let isOrdered = false;

  const flushList = () => {
    if (currentList.length === 0) return;
    const ListTag = isOrdered ? 'ol' : 'ul';
    elements.push(
      <ListTag
        key={`list-${elements.length}`}
        className={`${isOrdered ? 'list-decimal' : 'list-disc'} pl-5 my-2 space-y-1`}
      >
        {currentList.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {isUser ? item : formatInlineNodes(item)}
          </li>
        ))}
      </ListTag>
    );
    currentList = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      elements.push(<div key={`sp-${idx}`} className="h-1.5" />);
      return;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (isOrdered && currentList.length > 0) flushList();
      isOrdered = false;
      currentList.push(trimmed.slice(2));
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (!isOrdered && currentList.length > 0) flushList();
      isOrdered = true;
      currentList.push(orderedMatch[1]);
      return;
    }

    flushList();

    if (trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const text = trimmed.replace(/^#{1,3}\s+/, '');
      elements.push(
        <h4 key={`h-${idx}`} className="text-sm font-bold text-slate-900 mt-2.5 mb-1">
          {formatInlineNodes(text)}
        </h4>
      );
    } else {
      elements.push(
        <p key={`p-${idx}`} className="my-1 leading-relaxed">
          {isUser ? trimmed : formatInlineNodes(trimmed)}
        </p>
      );
    }
  });

  flushList();
  return <>{elements}</>;
}

export default function AITravelGuide() {
  const [messages, setMessages] = useState(createInitialMessages);
  const [conversationId, setConversationId] = useState(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  const [lastFailedMessage, setLastFailedMessage] = useState(null);
  const [notice, setNotice] = useState(null);

  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend) => {
    const query = typeof textToSend === 'string' ? textToSend : inputMessage;
    if (!query || !query.trim() || isTyping) return;

    const trimmedQuery = query.trim();
    const userMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: trimmedQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const historyForBackend = messages
      .filter((m) => !m.isIntro && (m.role === 'user' || m.role === 'assistant'))
      .slice(-16)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage('');
    setError(null);
    setLastFailedMessage(null);
    setIsTyping(true);

    try {
      const response = await chatWithAI(trimmedQuery, {}, {
        conversationId: conversationId || undefined,
        messages: historyForBackend
      });

      const data = response?.data || response || {};
      if (data.conversationId) {
        setConversationId(data.conversationId);
      }

      if (data.aiError || data.openaiError) {
        setNotice(data.aiError || data.openaiError);
      } else {
        setNotice(null);
      }

      const botMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content:
          data.reply ||
          data.message ||
          "I'm ready to help plan your trip across India. Tell me your destination, dates, or budget!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error('AI Chat Error:', err);
      setError(
        err?.response?.data?.message ||
          'Unable to reach TripNest AI right now. Please try again.'
      );
      setLastFailedMessage(trimmedQuery);
    } finally {
      setIsTyping(false);
    }
  };

  const handleNewChat = () => {
    setMessages(createInitialMessages());
    setConversationId(null);
    setError(null);
    setLastFailedMessage(null);
    setNotice(null);
    setInputMessage('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputMessage);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* Page Header — matches Hotels, Trip Planner, and My Trips */}
      <div className="bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white py-12 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3 border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI Travel Assistant</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              AI Travel Guide
            </h1>
            <p className="mt-2 text-sky-100 text-sm max-w-xl">
              Chat naturally in English or Hinglish for day-by-day itineraries, food spots, hotel ideas, and ₹ budget estimates across India.
            </p>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#1e3a5f] hover:bg-slate-100 font-bold text-xs sm:text-sm shadow-md transition active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#0ea5e9]" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-4">
        {/* Dismissible API Notice */}
        {notice && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-amber-900 text-xs sm:text-sm flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 text-amber-700 hover:text-amber-900 cursor-pointer shrink-0"
              aria-label="Dismiss notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Chat Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[600px] overflow-hidden">
          {/* Messages Scroll Area (scrolls internally only) */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-2xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white ${
                      isUser
                        ? 'bg-[#1e3a5f]'
                        : 'bg-gradient-to-tr from-[#0284c7] to-[#14b8a6]'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#1e3a5f] text-white rounded-tr-none'
                        : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-none'
                    }`}
                  >
                    <div className="break-words">
                      <FormattedMessage content={msg.content} isUser={isUser} />
                    </div>
                    <div className={`text-[10px] mt-1.5 text-right ${isUser ? 'text-sky-200/80' : 'text-slate-400'}`}>
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Starter Prompts before first user message */}
            {messages.length <= 1 && !isTyping && (
              <div className="flex flex-wrap gap-2 pt-2">
                {STARTER_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="px-3.5 py-1.5 rounded-full bg-white hover:bg-sky-50 text-slate-700 hover:text-[#0ea5e9] border border-slate-200 hover:border-sky-300 text-xs font-medium transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-3 mr-auto">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#0284c7] to-[#14b8a6] flex items-center justify-center shrink-0 text-white">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" style={{ animationDelay: '0.15s' }} />
                  <span className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" style={{ animationDelay: '0.3s' }} />
                </div>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{error}</span>
                </div>
                {lastFailedMessage && (
                  <button
                    type="button"
                    onClick={() => handleSendMessage(lastFailedMessage)}
                    className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold text-xs hover:bg-rose-700 transition flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Input Bar */}
          <div className="p-4 border-t border-slate-200 bg-white">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputMessage);
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your trip..."
                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-sm bg-slate-50 focus:bg-white transition resize-none max-h-32"
                disabled={isTyping}
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isTyping}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-bold text-sm shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer shrink-0"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
