import React from 'react';
import { User, Bot, Sparkles } from 'lucide-react';

// Format timestamp helper
function formatTime(timestamp) {
  if (!timestamp) return '';
  try {
    const date = typeof timestamp === 'string' || typeof timestamp === 'number'
      ? new Date(timestamp)
      : timestamp;
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

// Inline markdown-like formatting renderer
function formatInlineText(text) {
  if (!text) return null;

  // Split by inline markdown: bold (**text**), italic (*text*), inline code (`code`), or link [text](url)
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 rounded bg-black/10 text-xs font-mono"
        >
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
          className="underline hover:opacity-80 font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }

    return part;
  });
}

// Block markdown parser (paragraphs, bullet lists, numbered lists, headings)
function renderFormattedContent(content) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let currentList = [];
  let isNumberedList = false;

  const flushList = () => {
    if (currentList.length > 0) {
      const ListTag = isNumberedList ? 'ol' : 'ul';
      elements.push(
        <ListTag
          key={`list-${elements.length}`}
          className={`my-2 space-y-1 pl-5 ${
            isNumberedList ? 'list-decimal' : 'list-disc'
          }`}
        >
          {currentList.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {formatInlineText(item)}
            </li>
          ))}
        </ListTag>
      );
      currentList = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      return;
    }

    // Bullet lists: - item or * item
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (isNumberedList && currentList.length > 0) {
        flushList();
      }
      isNumberedList = false;
      currentList.push(line.slice(2));
      return;
    }

    // Numbered lists: 1. item
    const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      if (!isNumberedList && currentList.length > 0) {
        flushList();
      }
      isNumberedList = true;
      currentList.push(numberedMatch[2]);
      return;
    }

    // If regular text or heading, flush any active list first
    flushList();

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={idx} className="font-bold text-sm sm:text-base mt-2 mb-1">
          {formatInlineText(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={idx} className="font-bold text-base sm:text-lg mt-2 mb-1">
          {formatInlineText(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={idx} className="font-bold text-lg sm:text-xl mt-2 mb-1">
          {formatInlineText(line.slice(2))}
        </h2>
      );
    } else {
      elements.push(
        <p key={idx} className="leading-relaxed my-1">
          {formatInlineText(line)}
        </p>
      );
    }
  });

  flushList();

  return elements;
}

export default function ChatMessage({ message = {}, className = '' }) {
  const { role = 'assistant', content = '', timestamp = null } = message;
  const isUser = role === 'user';
  const timeString = formatTime(timestamp);

  return (
    <div
      className={`flex items-end gap-2.5 my-3 ${
        isUser ? 'justify-end' : 'justify-start'
      } ${className}`}
    >
      {/* Assistant Avatar */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] flex items-center justify-center text-white shrink-0 shadow-xs mb-1">
          <Sparkles className="w-4 h-4" />
        </div>
      )}

      {/* Message Bubble Container */}
      <div
        className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`px-4 py-3 text-sm shadow-xs transition-all ${
            isUser
              ? 'bg-blue-600 text-white rounded-2xl rounded-br-md font-normal'
              : 'bg-white text-slate-800 border border-slate-200/90 rounded-2xl rounded-bl-md'
          }`}
        >
          {renderFormattedContent(content)}
        </div>

        {/* Timestamp */}
        {timeString && (
          <span className="text-[11px] text-slate-400 mt-1 px-1">
            {timeString}
          </span>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 shrink-0 mb-1">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}
