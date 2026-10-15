import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  Plus,
  Compass,
  MapPin,
  Calendar,
  AlertCircle,
  Menu,
  X,
  ChevronRight,
  MessageSquare,
  Trash2,
  Heart,
  Smile,
  Zap,
  Coffee,
  Coins,
  UtensilsCrossed,
  ShieldCheck,
  Sliders,
  ThumbsUp,
  ThumbsDown,
  BrainCircuit,
  CheckCircle2,
  Info,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { chatWithAI, submitAIFeedback, getAIModelStats } from '../services/api';
import { useLocation as useUserLocation } from '../context/LocationContext';

const MOOD_OPTIONS = [
  { id: 'auto', label: 'Auto Vibe', emoji: '✨', description: 'Auto-detects mood & intent from your messages', color: '#0ea5e9' },
  { id: 'stressed', label: 'Peace & Detox', emoji: '🔋', description: 'Mental reset, quiet valleys & calming nature', color: '#0ea5e9' },
  { id: 'adventurous', label: 'Thrill & Action', emoji: '⚡', description: 'Rafting, treks, high passes & adrenaline', color: '#f59e0b' },
  { id: 'romantic', label: 'Romantic & Cozy', emoji: '💖', description: 'Candlelight, sunsets & couples retreats', color: '#ec4899' },
  { id: 'spiritual', label: 'Spiritual & Soul', emoji: '🧘', description: 'Sacred ghats, ancient temples & ashrams', color: '#8b5cf6' },
  { id: 'budget', label: 'Smart Saver', emoji: '💸', description: 'Backpacking, hostels & student-friendly spots', color: '#10b981' },
  { id: 'foodie', label: 'Foodie Trail', emoji: '🍕', description: 'Street chaat, royal dhabas & authentic flavours', color: '#ef4444' },
  { id: 'relaxed', label: 'Chill & Leisure', emoji: '😌', description: 'Beaches, cafes, hammocks & unhurried walks', color: '#14b8a6' },
];

const MOOD_PROMPTS = {
  auto: [
    'Plan a trip to Varanasi under ₹5,000',
    'Bohot thak gaya hu shanti chahiye',
    'Best street food spots in Old Delhi',
    'Suggest high-thrill river rafting spots',
    'Romantic getaway in Udaipur for couple',
    'Weekend getaway near my location',
  ],
  stressed: [
    'Bohot stress hai, quiet & peaceful hill station suggest karo',
    '2-day tea plantation mental detox in Munnar or Wayanad',
    'Secret river valley in Himachal with zero crowd',
    'Shanti aur sukoon bhari trip under ₹10,000',
  ],
  adventurous: [
    'High adrenaline river rafting & cliff jumping in Rishikesh',
    'Spiti Valley road trip & Chandratal off-roading',
    'Bir Billing paragliding & high-altitude trekking',
    'Scuba diving and cliff jumping in Goa',
  ],
  romantic: [
    'Most romantic lakefront stay in Udaipur under ₹12,000',
    'Private Kerala backwaters houseboat for couple',
    'Candlelit dinner with scenic mountain sunset view',
    '4-day honeymoon itinerary in Manali or Shimla',
  ],
  spiritual: [
    'Morning Assi Ghat Ganga Aarti & sunrise boat ride in Varanasi',
    'Golden Temple Amritsar spiritual weekend guide',
    'Peaceful ashrams in Rishikesh for meditation & yoga',
    'Kashi Vishwanath darshan & Sarnath exploration',
  ],
  budget: [
    'Student budget trip to Himachal under ₹5,000',
    'Best backpacker hostels (Zostel/goSTOPS) in Rajasthan',
    'How to travel Varanasi on ₹1,200 per day',
    'Cheap train routes and free walking tours in India',
  ],
  foodie: [
    'Lucknow Galouti kababs & Tunday Kababi food trail',
    'Best Amritsari Kulcha, Lassi & Dal Makhani spots',
    'Old Delhi street chaat & Paranthe Wali Gali guide',
    'Must-try street food and lassi in Varanasi',
  ],
  relaxed: [
    'Chill South Goa beach shacks with sunset vibes',
    'Pondicherry French Colony cafes and slow walking',
    'Landour colonial walk with coffee & quiet mountain breeze',
    'Relaxed 3-day beach & hammock vacation',
  ],
};

const INITIAL_CONVERSATION = [
  {
    id: 'intro-1',
    role: 'assistant',
    content:
      "Namaste! I'm your **Autonomous TripNest AI Travel Model** 🧠.\n\nI don't just match keywords — I **evaluate your current situation** (stress levels, budget constraints, adrenaline appetite, travel style), make **independent travel decisions**, and **learn directly from my mistakes** via reinforcement learning.\n\nTry giving me a situation in English or Hinglish! If I recommend something too crowded, too expensive, or not your vibe, click the 👎 button to penalize and train my policy in real time.",
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    detectedMood: {
      id: 'auto',
      label: 'Autonomous Travel Model',
      emoji: '🧠',
      color: '#0ea5e9',
      toneName: 'Autonomous Agent'
    },
    adaptivePersona: 'Autonomous Travel Model',
    isHinglish: false,
    autonomousModel: {
      decisionAction: 'Autonomous Travel Policy',
      confidence: 0.95,
      reasoning: {
        situationSummary: 'Initial calibration & ready for input',
        policyScore: 4.0,
        mistakeAdjustmentNote: 'Operating with baseline Q-values & ready to learn online.'
      }
    }
  },
];

// Helper to format basic markdown-style text (headings, bold, lists, paragraphs)
const formatMarkdownText = (content) => {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let currentList = [];

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="list-disc pl-5 my-2 space-y-1">
          {currentList.map((item, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: item }} />
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('### ')) {
      flushList();
      const heading = trimmed.substring(4);
      elements.push(
        <h4 key={`h3-${idx}`} className="text-sm font-bold text-slate-800 mt-3 mb-1.5 flex items-center gap-1.5">
          {heading}
        </h4>
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const itemContent = trimmed.substring(2);
      const parsedItem = itemContent.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      currentList.push(parsedItem);
    } else if (/^\d+\.\s/.test(trimmed)) {
      const itemContent = trimmed.replace(/^\d+\.\s/, '');
      const parsedItem = itemContent.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      currentList.push(parsedItem);
    } else {
      flushList();
      if (trimmed === '') {
        elements.push(<div key={`space-${idx}`} className="h-1.5" />);
      } else {
        const parsedLine = trimmed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        elements.push(
          <p
            key={`p-${idx}`}
            className="my-1 text-inherit"
            dangerouslySetInnerHTML={{ __html: parsedLine }}
          />
        );
      }
    }
  });

  flushList();
  return elements;
};

export default function AITravelGuide() {
  const { currentLocation } = useUserLocation();
  const [messages, setMessages] = useState(INITIAL_CONVERSATION);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  const [lastFailedMessage, setLastFailedMessage] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Mood & Autonomous Model State
  const [selectedMood, setSelectedMood] = useState('auto');
  const [activePersona, setActivePersona] = useState('Autonomous Travel Model');
  const [currentVibeInfo, setCurrentVibeInfo] = useState(null);

  // Feedback & Reinforcement Learning State
  const [feedbackRecords, setFeedbackRecords] = useState({});
  const [activeMistakeMsgId, setActiveMistakeMsgId] = useState(null);
  const [mistakeReason, setMistakeReason] = useState('not_my_vibe');
  const [mistakeNote, setMistakeNote] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState(null);

  // Inspection Drawer State
  const [inspectedMsgId, setInspectedMsgId] = useState(null);

  // Telemetry from ML Model
  const [modelTelemetry, setModelTelemetry] = useState({
    totalDecisions: 1,
    totalApprovals: 0,
    totalMistakes: 0,
    accuracyScore: 100,
    learningRate: 0.20,
    penaltyWeights: {},
    recentMistakes: []
  });

  // Saved topics for context drawer
  const [recentTopics] = useState([
    'Golden Triangle Tour (Delhi-Agra-Jaipur)',
    'Kerala Houseboat Stays & Backwaters',
    'Himachal Backpacking Treks',
    'Spiritual Varanasi Ghats Itinerary',
  ]);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, activeMistakeMsgId]);

  // Load telemetry from server on mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await getAIModelStats();
        if (res?.data) {
          setModelTelemetry(res.data);
        }
      } catch (err) {
        console.warn('Could not load telemetry:', err);
      }
    };
    fetchStats();
  }, []);

  // Handle Send Message
  const handleSendMessage = async (textToSend) => {
    const query = typeof textToSend === 'string' ? textToSend : inputMessage;
    if (!query || !query.trim() || isTyping) return;

    const userMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage('');
    setError(null);
    setLastFailedMessage(null);
    setIsTyping(true);

    try {
      const chatContext = {
        location: currentLocation ? `${currentLocation.lat}, ${currentLocation.lng}` : null,
        historyCount: messages.length,
      };

      const moodPayload = selectedMood === 'auto' ? null : selectedMood;
      const response = await chatWithAI(userMessage.content, chatContext, moodPayload);

      // Extract telemetry from backend response
      const data = response?.data || response || {};
      const replyContent =
        data.reply ||
        data.message ||
        data.answer ||
        "I'm here to help you travel India! Let me know if you would like me to detail hotels, transport, or daily schedules.";

      const detectedMood = data.detectedMood || null;
      const autonomousModel = data.autonomousModel || null;
      const adaptivePersona = autonomousModel?.decisionAction || data.adaptivePersona || (detectedMood ? detectedMood.toneName : 'Autonomous Agent');
      const isHinglish = data.isHinglish || false;

      if (detectedMood) {
        setCurrentVibeInfo(detectedMood);
      }
      if (adaptivePersona) {
        setActivePersona(adaptivePersona);
      }

      const botMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: replyContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        detectedMood,
        adaptivePersona,
        isHinglish,
        autonomousModel
      };

      setMessages((prev) => [...prev, botMessage]);

      // Update local decision count
      setModelTelemetry((prev) => ({
        ...prev,
        totalDecisions: prev.totalDecisions + 1
      }));
    } catch (err) {
      console.error('AI Chat Error:', err);
      setError('Unable to receive a response from TripNest AI right now. Please check your connection or try again.');
      setLastFailedMessage(query.trim());
    } finally {
      setIsTyping(false);
    }
  };

  // Submit Feedback (Reinforcement Learning)
  const handleFeedbackSubmit = async (msg, feedbackType, specificMistake = null, customNote = '') => {
    setIsSubmittingFeedback(true);
    try {
      const payload = {
        feedbackType,
        mistakeType: specificMistake,
        userNote: customNote,
        situationState: msg.autonomousModel?.situation || {},
        actionTaken: msg.autonomousModel?.actionId || msg.adaptivePersona || 'UNKNOWN_ACTION',
        messageId: msg.id
      };

      const res = await submitAIFeedback(payload);
      const data = res?.data || {};

      setFeedbackRecords((prev) => ({
        ...prev,
        [msg.id]: {
          type: feedbackType,
          mistakeType: specificMistake,
          note: customNote,
          adjustment: data.adjustmentSummary || (feedbackType === 'positive' ? 'Reward (+1.0) applied.' : 'Penalty (-1.5) applied.')
        }
      }));

      // Update telemetry state
      if (data.stats) {
        setModelTelemetry(data.stats);
      } else {
        setModelTelemetry((prev) => ({
          ...prev,
          totalApprovals: feedbackType === 'positive' ? prev.totalApprovals + 1 : prev.totalApprovals,
          totalMistakes: feedbackType === 'negative' ? prev.totalMistakes + 1 : prev.totalMistakes
        }));
      }

      setFeedbackToast({
        type: feedbackType,
        text: data.adjustmentSummary || (feedbackType === 'positive' ? 'Reinforcement reward (+1.0) logged! Model policy strengthened.' : 'Mistake registered! Policy penalized to prevent repetition.')
      });
      setTimeout(() => setFeedbackToast(null), 5000);

      // If user indicated a mistake, trigger an immediate self-correcting response!
      if (feedbackType === 'negative') {
        const correctionPrompt = `[Model Self-Correction]: The user marked the previous plan as '${specificMistake?.replace('_', ' ')}' with note: "${customNote || 'adjust plan'}". Please provide a corrected, adjusted recommendation taking this feedback into account.`;
        handleSendMessage(correctionPrompt);
      }
    } catch (err) {
      console.error('Feedback submission error:', err);
    } finally {
      setIsSubmittingFeedback(false);
      setActiveMistakeMsgId(null);
      setMistakeNote('');
    }
  };

  // Retry last message
  const handleRetry = () => {
    if (lastFailedMessage) {
      handleSendMessage(lastFailedMessage);
    }
  };

  // Start fresh chat
  const handleNewChat = () => {
    setMessages(INITIAL_CONVERSATION);
    setError(null);
    setLastFailedMessage(null);
    setInputMessage('');
    setSelectedMood('auto');
    setActivePersona('Autonomous Travel Model');
    setCurrentVibeInfo(null);
    setActiveMistakeMsgId(null);
  };

  const currentPrompts = MOOD_PROMPTS[selectedMood] || MOOD_PROMPTS.auto;

  return (
    <div className="h-[calc(100vh-64px)] bg-slate-50 flex overflow-hidden font-sans">
      {/* Context & Model Telemetry Sidebar (Desktop) */}
      <aside className="hidden lg:flex flex-col w-84 bg-white border-r border-slate-200">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white font-bold text-xs shadow-sm hover:shadow-md transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat Session</span>
          </button>
        </div>

        {/* Autonomous Model Brain Telemetry Card */}
        <div className="p-4 border-b border-slate-100 bg-gradient-to-br from-slate-50 via-sky-50/30 to-indigo-50/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <BrainCircuit className="w-4 h-4 text-[#0ea5e9]" />
              <span>Autonomous ML Brain</span>
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Self-Learning</span>
            </span>
          </div>

          <div className="bg-white rounded-xl p-3 border border-sky-100/90 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs text-slate-500">Autonomous Policy:</span>
              <span className="text-xs font-bold text-slate-800 truncate max-w-[150px]">{activePersona}</span>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                <div className="text-[10px] text-slate-400 font-medium">Decisions</div>
                <div className="text-sm font-extrabold text-slate-800">{modelTelemetry.totalDecisions || 1}</div>
              </div>
              <div className="bg-emerald-50/60 p-2 rounded-lg border border-emerald-100">
                <div className="text-[10px] text-emerald-600 font-medium">Approved</div>
                <div className="text-sm font-extrabold text-emerald-700">+{modelTelemetry.totalApprovals || 0}</div>
              </div>
              <div className="bg-rose-50/60 p-2 rounded-lg border border-rose-100">
                <div className="text-[10px] text-rose-600 font-medium">Mistakes</div>
                <div className="text-sm font-extrabold text-rose-700">{modelTelemetry.totalMistakes || 0}</div>
              </div>
            </div>

            {/* Learning Status */}
            <div className="pt-1 text-[11px] text-slate-600 space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-medium">Reinforcement Rate:</span>
                <span className="font-semibold text-sky-600">α = {modelTelemetry.learningRate || 0.2}</span>
              </div>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-medium">Mistake Avoidance:</span>
                <span className="font-semibold text-emerald-600">Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Saved Topics & Presets */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Popular Indian Routes
            </h4>
            <div className="space-y-1.5">
              {recentTopics.map((topic, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(`Tell me all about ${topic}`)}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-[#0ea5e9] text-xs font-medium flex items-center gap-2 group transition"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0ea5e9]" />
                  <span className="truncate">{topic}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-sky-50/70 rounded-2xl p-3.5 border border-sky-200/60 space-y-1.5">
            <div className="flex items-center gap-1.5 text-sky-900 font-bold text-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#0ea5e9]" />
              <span>How Reinforcement Learning Works</span>
            </div>
            <p className="text-[11px] text-sky-800 leading-relaxed">
              When you give feedback (👍 or 👎), the model records numerical rewards and updates its policy weights so it never repeats the same mistake!
            </p>
          </div>
        </div>

        {/* User Context Footer */}
        <div className="p-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-medium text-slate-600">Engine: tripnest-autonomous-v1</span>
          </div>
          <button
            onClick={handleNewChat}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition"
            title="Reset Conversation"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/50">
          <div className="w-80 bg-white h-full p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b">
                <span className="font-bold text-slate-800 text-sm">TripNest Chat</span>
                <button onClick={() => setSidebarOpen(false)} className="p-1 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <button
                onClick={() => {
                  handleNewChat();
                  setSidebarOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a5f] text-white font-bold text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>New Chat</span>
              </button>
              <div className="space-y-2 pt-2">
                <span className="text-xs font-semibold text-slate-400">Quick Topics</span>
                {recentTopics.map((topic, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      handleSendMessage(`Tell me about ${topic}`);
                      setSidebarOpen(false);
                    }}
                    className="w-full text-left text-xs p-2 rounded-lg hover:bg-slate-100 block truncate"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Chat Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-white z-10 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-slate-100 text-slate-600"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] flex items-center justify-center text-white shadow-sm">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <span>TripNest Autonomous Model</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
              </h3>
              <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                <span>Situation-Aware Decision Engine</span>
                <span className="text-slate-300">•</span>
                <span className="text-sky-600 font-semibold">{activePersona}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Online Learning Active</span>
            </span>
            <button
              onClick={handleNewChat}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Global Feedback Toast Notification */}
        {feedbackToast && (
          <div className={`px-4 py-2 text-xs font-medium flex items-center justify-between transition-all ${
            feedbackToast.type === 'positive'
              ? 'bg-emerald-500 text-white'
              : 'bg-indigo-600 text-white'
          }`}>
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-4 h-4" />
              <span>{feedbackToast.text}</span>
            </div>
            <button onClick={() => setFeedbackToast(null)} className="opacity-80 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mood Vibe Selector Bar */}
        <div className="px-4 py-2 bg-gradient-to-r from-slate-100/90 via-sky-50/50 to-slate-100/90 border-b border-slate-200/80 overflow-x-auto no-scrollbar flex items-center gap-2">
          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-600 whitespace-nowrap uppercase tracking-wider pr-1">
            <Sliders className="w-3.5 h-3.5 text-[#0ea5e9]" />
            <span>Target Vibe:</span>
          </div>
          {MOOD_OPTIONS.map((mood) => {
            const isSelected = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                onClick={() => {
                  setSelectedMood(mood.id);
                  if (mood.id !== 'auto') {
                    setActivePersona(mood.label);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition active:scale-95 ${
                  isSelected
                    ? 'bg-[#1e3a5f] text-white shadow-xs font-semibold'
                    : 'bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 shadow-2xs'
                }`}
                title={mood.description}
              >
                <span>{mood.emoji}</span>
                <span>{mood.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Suggested Prompts Chips Bar */}
        <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-100 overflow-x-auto no-scrollbar flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>Try Prompt:</span>
          </span>
          {currentPrompts.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(prompt)}
              className="px-3 py-1 rounded-full bg-white hover:bg-sky-50 text-slate-700 hover:text-[#0ea5e9] border border-slate-200 hover:border-sky-300 text-xs font-medium whitespace-nowrap shadow-2xs transition active:scale-95"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-gradient-to-b from-slate-50/40 via-white to-slate-50/20">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const mood = msg.detectedMood;
            const modelDecision = msg.autonomousModel;
            const feedback = feedbackRecords[msg.id];
            const isMistakePanelOpen = activeMistakeMsgId === msg.id;
            const isInspected = inspectedMsgId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold shadow-sm ${
                    isUser
                      ? 'bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9]'
                      : 'bg-gradient-to-tr from-[#0284c7] to-[#14b8a6]'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Bubble Container */}
                <div className="flex flex-col space-y-2 max-w-full">
                  <div
                    className={`rounded-2xl p-4 text-sm leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-[#1e3a5f] text-white rounded-tr-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                    }`}
                  >
                    {/* Persona / Autonomous Policy Badge for Assistant */}
                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                        <div
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                          style={{
                            backgroundColor: `${mood?.color || '#0ea5e9'}12`,
                            borderColor: `${mood?.color || '#0ea5e9'}30`,
                            color: mood?.color || '#0ea5e9',
                          }}
                        >
                          <span>{mood?.emoji || '🧠'}</span>
                          <span>{modelDecision?.decisionAction || msg.adaptivePersona || 'Autonomous Policy'}</span>
                          {msg.isHinglish && (
                            <span className="text-[10px] font-normal opacity-75 border-l border-current pl-1.5 ml-0.5">
                              Hinglish Mode
                            </span>
                          )}
                        </div>

                        {/* Inspect Decision Button */}
                        {modelDecision?.reasoning && (
                          <button
                            onClick={() => setInspectedMsgId(isInspected ? null : msg.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                            title="Inspect ML decision rationale"
                          >
                            <BrainCircuit className="w-3 h-3 text-[#0ea5e9]" />
                            <span>{isInspected ? 'Hide Rationale' : 'Inspect Decision'}</span>
                            {isInspected ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Inspected Decision Telemetry Panel */}
                    {!isUser && isInspected && modelDecision?.reasoning && (
                      <div className="mb-3 p-3 rounded-xl bg-slate-900 text-slate-100 text-xs space-y-2 border border-slate-800">
                        <div className="flex items-center justify-between text-[11px] font-bold text-sky-400">
                          <span className="flex items-center gap-1">
                            <BrainCircuit className="w-3.5 h-3.5" />
                            <span>Autonomous Model Decision Rationale</span>
                          </span>
                          <span className="text-emerald-400">Confidence: {(modelDecision.confidence * 100).toFixed(0)}%</span>
                        </div>
                        <div className="text-[11px] text-slate-300 leading-relaxed">
                          <strong>Situation State:</strong> {modelDecision.reasoning.situationSummary}
                        </div>
                        <div className="text-[11px] text-slate-300 leading-relaxed">
                          <strong>Learned Rules Applied:</strong> {modelDecision.reasoning.mistakeAdjustmentNote}
                        </div>
                      </div>
                    )}

                    {/* Main Formatted Markdown Content */}
                    <div className="font-normal">{formatMarkdownText(msg.content)}</div>

                    {/* Assistant Footer: Feedback & Timestamp */}
                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                      {!isUser ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 font-medium">Was this decision good?</span>
                          {feedback ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{feedback.type === 'positive' ? 'Helpful (+1.0)' : 'Mistake Logged (-1.5)'}</span>
                            </span>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleFeedbackSubmit(msg, 'positive')}
                                disabled={isSubmittingFeedback}
                                className="p-1 rounded-md hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 transition"
                                title="Good decision (+1 reward to policy)"
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setActiveMistakeMsgId(isMistakePanelOpen ? null : msg.id)}
                                disabled={isSubmittingFeedback}
                                className="p-1 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                                title="Mistake / Not what I wanted (penalize & teach model)"
                              >
                                <ThumbsDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div />
                      )}

                      <div
                        className={`text-[10px] ${
                          isUser ? 'text-sky-200/80' : 'text-slate-400'
                        }`}
                      >
                        {msg.timestamp}
                      </div>
                    </div>
                  </div>

                  {/* Mistake Correction Interactive Popover */}
                  {!isUser && isMistakePanelOpen && (
                    <div className="bg-white border border-rose-200 rounded-2xl p-4 shadow-md space-y-3 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <BrainCircuit className="w-4 h-4 text-rose-500" />
                          <span>Teach Model: What was the mistake?</span>
                        </span>
                        <button
                          onClick={() => setActiveMistakeMsgId(null)}
                          className="p-1 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Mistake Category Chips */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {[
                          { id: 'too_expensive', label: '💸 Too Expensive' },
                          { id: 'too_crowded', label: '👥 Too Crowded' },
                          { id: 'too_hectic', label: '🏃 Too Hectic' },
                          { id: 'not_my_vibe', label: '❌ Not My Vibe' },
                          { id: 'already_visited', label: '📍 Already Visited' },
                          { id: 'other', label: '⚠️ Other Issue' },
                        ].map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setMistakeReason(item.id)}
                            className={`p-1.5 rounded-lg text-[11px] font-medium border text-left transition ${
                              mistakeReason === item.id
                                ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      {/* Custom feedback input */}
                      <input
                        type="text"
                        value={mistakeNote}
                        onChange={(e) => setMistakeNote(e.target.value)}
                        placeholder="Optional tip: (e.g. 'I want offbeat pine forest homestays, not luxury resorts')..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400 bg-slate-50"
                      />

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          onClick={() => setActiveMistakeMsgId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 transition"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleFeedbackSubmit(msg, 'negative', mistakeReason, mistakeNote)}
                          disabled={isSubmittingFeedback}
                          className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
                        >
                          <span>Penalize & Self-Correct (-1.5)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex gap-3 max-w-xl mr-auto">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#0284c7] to-[#14b8a6] flex items-center justify-center flex-shrink-0 text-white">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce" />
                <span
                  className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-[#0ea5e9] animate-bounce"
                  style={{ animationDelay: '0.3s' }}
                />
                <span className="text-xs text-slate-500 font-medium ml-2">
                  TripNest Model is making autonomous decision & checking mistake penalties...
                </span>
              </div>
            </div>
          )}

          {/* Error Message with Retry */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <span>{error}</span>
              </div>
              {lastFailedMessage && (
                <button
                  onClick={handleRetry}
                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputMessage);
            }}
            className="flex items-center gap-2 max-w-4xl mx-auto"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Give a situation in English or Hinglish (e.g., 'Bohot thak gaya hu shanti chahiye' or 'Budget trip to Varanasi under 5000')..."
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-sm font-medium bg-slate-50 focus:bg-white transition"
              disabled={isTyping}
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || isTyping}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-bold text-sm shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 active:scale-95"
            >
              <span>Send</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
          <p className="text-center text-[11px] text-slate-400 mt-2">
            TripNest Autonomous ML Model evaluates situation state vectors and updates its policy weights via reinforcement feedback.
          </p>
        </div>
      </div>
    </div>
  );
}
