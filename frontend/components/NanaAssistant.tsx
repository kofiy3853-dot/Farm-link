'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Leaf, Sparkles, RotateCcw } from 'lucide-react';
import { useFarmAiChat } from '@/lib/useFarmAiChat';
import AiMessageContent from '@/components/AiMessageContent';

const STARTER_PROMPTS = [
  'Current marketplace prices',
  'Best maize storage tips',
  'How does escrow work?',
];

export default function NanaAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const { messages, input, setInput, isLoading, sendMessage, resetChat } = useFarmAiChat(
    "Hello! I'm ASK FARM AI, your AI farming assistant. How can I help you today?"
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    const onOpenAi = (event: Event) => {
      const prompt = (event as CustomEvent<{ prompt?: string }>).detail?.prompt;
      setIsOpen(true);
      if (typeof prompt === 'string' && prompt.trim()) {
        void sendMessage(prompt);
      }
    };
    window.addEventListener('farmlink:open-ai', onOpenAi);
    return () => window.removeEventListener('farmlink:open-ai', onOpenAi);
  }, [sendMessage]);

  return (
    <div style={{ position: 'fixed', bottom: '1.25rem', right: '1.25rem', zIndex: 900 }}>
      {/* Chat Window */}
      {isOpen && (
        <div
          className="glass-card animate-fade-in"
          style={{
            position: 'absolute',
            bottom: '76px',
            right: '0',
            width: 'min(380px, calc(100vw - 2rem))',
            height: 'min(500px, calc(100vh - 7rem))',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            backgroundColor: 'rgba(13, 17, 16, 0.96)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), 0 0 40px rgba(16, 185, 129, 0.1)',
            borderRadius: '24px',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1.15rem 1.25rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'linear-gradient(to right, rgba(16, 185, 129, 0.1), transparent)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 15px rgba(16, 185, 129, 0.4)',
                }}
              >
                <Sparkles size={19} color="white" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 800, color: 'white', fontSize: '1.1rem', lineHeight: 1 }}>
                  ASK FARM AI
                </span>
                <span style={{ color: 'var(--primary-color)', fontSize: '0.75rem', fontWeight: 600 }}>
                  FarmLink Assistant
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {messages.length > 1 && (
                <button
                  onClick={resetChat}
                  disabled={isLoading}
                  aria-label="Reset conversation"
                  title="New conversation"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <RotateCcw size={16} />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close Assistant"
                title="Close Assistant"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              padding: '1.25rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
            className="hide-scrollbar"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '8px',
                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  }}
                >
                  {msg.role === 'assistant' && (
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: msg.isError
                          ? 'rgba(239, 68, 68, 0.16)'
                          : 'rgba(16, 185, 129, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Leaf size={14} color={msg.isError ? '#f87171' : 'var(--primary-color)'} />
                    </div>
                  )}
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '16px',
                      borderBottomLeftRadius: msg.role === 'assistant' ? '4px' : '16px',
                      borderBottomRightRadius: msg.role === 'user' ? '4px' : '16px',
                      backgroundColor:
                        msg.role === 'user'
                          ? 'var(--primary-color)'
                          : msg.isError
                            ? 'rgba(239, 68, 68, 0.12)'
                            : 'rgba(255, 255, 255, 0.05)',
                      color:
                        msg.role === 'user'
                          ? 'white'
                          : msg.isError
                            ? '#fca5a5'
                            : 'var(--text-main)',
                      fontSize: '0.9rem',
                      lineHeight: 1.5,
                      border:
                        msg.role === 'assistant'
                          ? msg.isError
                            ? '1px solid rgba(239, 68, 68, 0.35)'
                            : '1px solid rgba(255, 255, 255, 0.1)'
                          : 'none',
                      maxWidth: '85%',
                      wordBreak: 'break-word',
                    }}
                  >
                    {msg.role === 'assistant' ? (
                      <AiMessageContent content={msg.content} />
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              </div>
            ))}

            {messages.length === 1 && !isLoading && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingLeft: '36px' }}>
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '999px',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      backgroundColor: 'rgba(16, 185, 129, 0.08)',
                      color: '#6ee7b7',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Sparkles size={14} color="var(--primary-color)" className="animate-spin" />
                </div>
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: '16px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    gap: '4px',
                  }}
                >
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--text-muted)', animation: 'pulse 1.5s infinite' }} />
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--text-muted)', animation: 'pulse 1.5s infinite 0.2s' }} />
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--text-muted)', animation: 'pulse 1.5s infinite 0.4s' }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            style={{
              padding: '1rem 1.15rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              backgroundColor: 'rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '20px',
                padding: '4px 4px 4px 16px',
              }}
            >
              <input
                type="text"
                value={input}
                maxLength={2000}
                disabled={isLoading}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask FARM AI anything..."
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  outline: 'none',
                  fontSize: '0.9rem',
                }}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                title="Send message"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '16px',
                  backgroundColor:
                    input.trim() && !isLoading ? 'var(--primary-color)' : 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
                  color: 'white',
                  transition: 'background-color 0.2s',
                }}
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="assistant-fab animate-fade-in hover:scale-105"
          aria-label="Open Assistant"
          title="Open Assistant"
        >
          <Bot size={32} color="white" />
        </button>
      )}
    </div>
  );
}
