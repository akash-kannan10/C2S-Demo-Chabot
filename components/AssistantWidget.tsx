import React, { useState, useEffect, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import { PulseIndicator } from './PulseIndicator';
import { Mic, X, Trash2, MessageCircle, Send, Loader2 } from 'lucide-react';
import { Message } from '../types';

// Vapi Configuration
const VAPI_PUBLIC_KEY = '89fc6730-a2fe-41e6-90b4-4d184243d234';
const VAPI_AGENT_ID = '1cbebdc0-0e21-4168-a36b-e089099caba8';

const vapi = new Vapi(VAPI_PUBLIC_KEY);

export const AssistantWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the Clean2Shine assistant. How can I help you with our cleaning services today?',
      timestamp: new Date()
    }
  ]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentStartRequest = useRef(false); // Guard against StrictMode double-call

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSpeaking]);

  // Auto-Start Vapi on mount
  useEffect(() => {
    const initVapi = async () => {
      if (sentStartRequest.current) return;
      sentStartRequest.current = true;

      setConnecting(true);
      try {
        // Ensure any previous session is dead
        try {
          await vapi.stop();
        } catch (e) {
          // ignore stop errors
        }
        // Small buffer to allow cleanup
        await new Promise(resolve => setTimeout(resolve, 500));

        await vapi.start(VAPI_AGENT_ID);
      } catch (err) {
        console.error("Auto-start failed", err);
        setConnecting(false);
        sentStartRequest.current = false; // Allow retry
      }
    };

    // Delay start to ensure page load completes and previous HMR cleans up
    const timer = setTimeout(() => {
      setIsOpen(true); // Auto-open the widget UI
      initVapi();
    }, 1500); // Increased delay slightly

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onCallStart = () => {
      console.log('Call started');
      setIsListening(true);
      setConnecting(false);
    };

    const onCallEnd = () => {
      console.log('Call ended');
      setIsListening(false);
      setIsSpeaking(false);
      setConnecting(false);
      sentStartRequest.current = false; // Reset guard
    };

    const onSpeechStart = () => {
      console.log('Agent started speaking');
      setIsSpeaking(true);
    };

    const onSpeechEnd = () => {
      console.log('Agent stopped speaking');
      setIsSpeaking(false);
    };

    const onMessage = (message: any) => {
      // Handle Conversation Update (Source of Truth from LLM)
      if (message.type === 'conversation-update') {
        const vapiMsgs = message.conversation;
        if (Array.isArray(vapiMsgs)) {
          // Map Vapi messages to our format
          const formattedMsgs: Message[] = vapiMsgs
            .filter((m: any) => m.role === 'user' || m.role === 'assistant')
            .map((m: any, idx: number) => ({
              id: `vapi-${idx}`,
              role: m.role,
              text: m.content ?? "",
              timestamp: new Date()
            }))
            .filter(m => m.text && m.text.trim() !== "");

          setMessages([
            {
              id: 'welcome',
              role: 'assistant',
              text: 'Hello! I am the Clean2Shine assistant. How can I help you with our cleaning services today?',
              timestamp: new Date()
            },
            ...formattedMsgs
          ]);
        }
      }
    };

    const onError = (e: any) => {
      console.error('Vapi error:', e);
      setIsListening(false);
      setConnecting(false);
      sentStartRequest.current = false; // Reset guard

      // Detailed error for debugging
      const errorMsg = e instanceof Error ? e.message : (typeof e === 'object' ? JSON.stringify(e) : String(e));
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        text: `Connection Error: ${errorMsg}`,
        timestamp: new Date()
      }]);
    };

    // Attach listeners
    vapi.on('call-start', onCallStart);
    vapi.on('call-end', onCallEnd);
    vapi.on('speech-start', onSpeechStart);
    vapi.on('speech-end', onSpeechEnd);
    vapi.on('message', onMessage);
    vapi.on('error', onError);

    // CLEANUP listeners on unmount to prevent double events
    return () => {
      vapi.off('call-start', onCallStart);
      vapi.off('call-end', onCallEnd);
      vapi.off('speech-start', onSpeechStart);
      vapi.off('speech-end', onSpeechEnd);
      vapi.off('message', onMessage);
      vapi.off('error', onError);
    };
  }, []);

  const toggleMic = async () => {
    if (isListening || connecting) {
      vapi.stop();
      setIsListening(false);
      setConnecting(false);
    } else {
      setConnecting(true);
      try {
        await vapi.start(VAPI_AGENT_ID);
      } catch (err) {
        console.error("Failed to start Vapi", err);
        setConnecting(false);
      }
    }
  };

  const clearChat = () => {
    setMessages([messages[0]]);
    if (isListening) vapi.stop();
  };

  const retryConnection = async () => {
    setMessages(prev => prev.filter(m => !m.text.includes('Connection Error'))); // Clear errors
    if (isListening) return;
    setConnecting(true);
    try {
      await vapi.start(VAPI_AGENT_ID);
    } catch (err) {
      console.error("Retry failed", err);
      setConnecting(false);
    }
  };

  const handleInputSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const text = inputText;
    setInputText('');

    // Send to Vapi
    if (isListening) {
      vapi.send({
        type: "add-message",
        message: {
          role: "user",
          content: text
        }
      });
    } else {
      // Auto-connect if not listening
      setConnecting(true);
      try {
        await vapi.start(VAPI_AGENT_ID);
        // Wait for start, then send. 
        // Vapi is async, start() resolves when connected?
        // Let's assume yes, but add small delay just in case of race.
        setTimeout(() => {
          vapi.send({
            type: "add-message",
            message: {
              role: "user",
              content: text
            }
          });
        }, 500);
      } catch (err) {
        console.error("Failed to auto-connect", err);
        setConnecting(false);
      }
    }
  };

  const toggleOpen = () => setIsOpen(!isOpen);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4 font-sans">
      {/* Widget Container */}
      <div
        className={`bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100 transition-all duration-300 ease-in-out origin-bottom-right
        ${isOpen ? 'h-[550px] sm:h-[600px] opacity-100 scale-100' : 'h-0 opacity-0 scale-95 pointer-events-none'}
        fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 w-auto sm:w-[380px] z-50`}
      >
        {/* Header */}
        <div className="bg-[#00A99D] p-4 flex items-center justify-between text-white shrink-0 shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
              <span className="font-bold text-sm">C2S</span>
            </div>
            <div>
              <h2 className="font-bold text-lg leading-tight">Clean2Shine</h2>
              <p className="text-[10px] opacity-90 uppercase tracking-wide">Organic Cleaning Expert</p>
            </div>
          </div>
          <div className="flex gap-1">
            <button
              onClick={clearChat}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
              title="Clear Chat"
            >
              <Trash2 size={18} />
            </button>
            <button
              onClick={toggleOpen}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f8fafc] scrollbar-hide">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${msg.role === 'user'
                  ? 'bg-[#00A99D] text-white rounded-tr-none'
                  : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                  } ${msg.text.includes('Connection Error') ? 'bg-red-50 text-red-600 border-red-100' : ''}`}
              >
                {msg.text}
                {/* Retry Button for Errors */}
                {msg.text.includes('Connection Error') && (
                  <button
                    onClick={retryConnection}
                    className="block mt-2 text-xs font-bold underline hover:text-red-800"
                  >
                    Click to Retry
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Status Indicator */}
          {(isListening || connecting) && (
            <div className="flex justify-start animate-fade-in">
              <div className="bg-gray-100 text-gray-500 rounded-full px-3 py-1 text-xs flex items-center gap-2">
                {connecting ? <Loader2 size={12} className="animate-spin" /> : <div className="w-2 h-2 bg-[#00A99D] rounded-full animate-pulse" />}
                {connecting ? "Connecting..." : isSpeaking ? "Speaking..." : "Listening..."}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-white border-t border-gray-100 shrink-0">
          <form
            onSubmit={handleInputSubmit}
            className="flex items-center gap-2 bg-gray-50 p-2 rounded-full border border-gray-200 focus-within:border-[#00A99D] focus-within:ring-1 focus-within:ring-[#00A99D]/20 transition-all"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-transparent border-none outline-none text-sm px-2 text-gray-700 placeholder:text-gray-400"
            />

            {/* Voice Toggle in Input */}
            <div className="h-6 w-[1px] bg-gray-300 mx-1"></div>

            <button
              type="button"
              onClick={toggleMic}
              className={`p-2 rounded-full transition-all duration-300 ${isListening || connecting
                ? 'bg-red-50 text-red-500 hover:bg-red-100'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-[#00A99D]'
                }`}
              title={isListening ? "Stop Voice" : "Start Voice"}
            >
              {connecting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Mic size={18} className={isListening ? "animate-pulse" : ""} />
              )}
            </button>

            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2 bg-[#00A99D] text-white rounded-full hover:bg-[#008f85] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              <Send size={16} className="ml-0.5" />
            </button>
          </form>
          <div className="text-center mt-2">
            <p className="text-[10px] text-gray-400">
              Tap the microphone for voice chat or type above
            </p>
          </div>
        </div>
      </div>

      {/* Floating Toggle Button */}
      <button
        onClick={toggleOpen}
        className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-white transition-all duration-300 transform hover:scale-105 z-50
            ${isOpen ? 'bg-gray-400 rotate-90 opacity-0 pointer-events-none' : 'bg-[#00A99D] opacity-100 rotate-0'}
        `}
        style={{ position: 'absolute', bottom: 0, right: 0 }}
      >
        <MessageCircle size={28} />
      </button>

    </div>
  );
};