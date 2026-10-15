import React, { useState, useRef, useEffect } from 'react';
import {
  SendHorizontal,
  Bot,
  Sparkles,
  RotateCcw,
  Compass,
  MapPin,
  Calendar,
  Wallet,
} from 'lucide-react';
import ChatMessage from './ChatMessage';
import Button from './ui/Button';

const DEFAULT_SUGGESTED_PROMPTS = [
  'Plan a 3-day weekend itinerary for Goa under ₹15,000',
  'What are the best boutique stays in Jaipur for couples?',
  'Top hidden viewpoints & cafes in Manali',
  'Family-friendly 5-day Kerala backwaters & Munnar guide',
];

export default function ChatWindow({
  messages = [],
  onSendMessage,
  isLoading = false,
  suggestedPrompts = DEFAULT_SUGGESTED_PROMPTS,
  onNewChat,
  className = '',
}) {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isLoading) return;

    if (onSendMessage) {
      onSendMessage(trimmed);
    }
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePromptClick = (prompt) => {
    if (isLoading) return;
    if (onSendMessage) {
      onSendMessage(prompt);
    }
  };

  const showSuggestions = messages.length <= 1;

  return (
    <div
      className={`flex flex-col h-full min-h-[500px] max-h-[850px] bg-slate-50 rounded-2xl border border-slate-200/90 shadow-lg overflow-hidden ${className}`}
    >
      {/* Chat Window Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-800 text-base leading-tight">
                TripNest AI Assistant
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                Online
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Personalized itineraries, stay recommendations & budgets
            </p>
          </div>
        </div>

        {onNewChat && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onNewChat}
            icon={RotateCcw}
            className="text-slate-600 hover:text-[#1e3a5f]"
          >
            New Chat
          </Button>
        )}
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2">
        {/* Empty State */}
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-100 to-teal-100 flex items-center justify-center text-[#1e3a5f] mb-4 shadow-sm">
              <Compass className="w-8 h-8 text-[#0ea5e9]" />
            </div>

            <h4 className="text-xl font-bold text-slate-800 mb-2">
              Ask me anything about travel!
            </h4>
            <p className="text-sm text-slate-500 leading-relaxed mb-6">
              I can help craft custom day-by-day itineraries, discover secret gems, find budget-friendly hotels, and estimate travel costs.
            </p>

            <div className="grid grid-cols-2 gap-3 w-full max-w-sm mb-6 text-left">
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#0ea5e9] shrink-0" />
                <span className="text-xs font-medium text-slate-700">Trip Itineraries</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#14b8a6] shrink-0" />
                <span className="text-xs font-medium text-slate-700">Local Hotspots</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs flex items-center gap-2.5">
                <Wallet className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-xs font-medium text-slate-700">Cost Breakdown</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs flex items-center gap-2.5">
                <Bot className="w-4 h-4 text-[#1e3a5f] shrink-0" />
                <span className="text-xs font-medium text-slate-700">AI Advice</span>
              </div>
            </div>
          </div>
        )}

        {/* Messages List */}
        {messages.map((msg, index) => (
          <ChatMessage key={msg.id || index} message={msg} />
        ))}

        {/* Loading Indicator Animation */}
        {isLoading && (
          <div className="flex items-center gap-2.5 my-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] flex items-center justify-center text-white shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl rounded-bl-md px-4 py-3 shadow-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2 h-2 rounded-full bg-[#14b8a6] animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2 h-2 rounded-full bg-[#1e3a5f] animate-bounce" />
                <span className="text-xs text-slate-400 font-medium ml-2">
                  TripNest is thinking...
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts Chips */}
      {showSuggestions && suggestedPrompts && suggestedPrompts.length > 0 && (
        <div className="px-4 py-2 bg-slate-50/90 border-t border-slate-100">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Try asking:
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestedPrompts.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePromptClick(prompt)}
                disabled={isLoading}
                className="text-xs text-slate-700 hover:text-[#1e3a5f] bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-200 rounded-full px-3 py-1.5 transition-all text-left shadow-2xs hover:shadow-xs"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2.5"
      >
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Ask anything about places, hotels, or itineraries..."
            className="w-full py-2.5 px-4 text-sm text-slate-800 placeholder-slate-400 bg-slate-100 rounded-xl border border-transparent focus:bg-white focus:border-[#0ea5e9] focus:ring-4 focus:ring-[#0ea5e9]/15 outline-none transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          aria-label="Send message"
          className="w-10 h-10 rounded-xl bg-[#1e3a5f] hover:bg-[#152a45] active:bg-[#0f1f33] text-white flex items-center justify-center transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm hover:shadow active:scale-95 shrink-0"
        >
          <SendHorizontal className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
