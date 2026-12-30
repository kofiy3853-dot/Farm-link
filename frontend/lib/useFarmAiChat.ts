'use client';

import { useState, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import axios from 'axios';
import api from '@/lib/api';

export interface FarmAiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

const makeId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function formatChatError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as { code?: string; error?: string } | undefined;

    if (status === 429 || data?.code === 'RATE_LIMIT_EXCEEDED') {
      return 'Hourly AI chat limit reached. Please wait a little while before sending another message.';
    }
    if (status === 503 || data?.code === 'AI_NOT_CONFIGURED') {
      return 'ASK FARM AI is not configured on this server yet.';
    }
    if (status === 502 || data?.code === 'AI_UPSTREAM_ERROR') {
      return 'The AI service could not generate a response right now. Please try again shortly.';
    }
    if (status === 400 && data?.error) {
      return data.error;
    }
  }
  return 'Unable to reach ASK FARM AI right now. Please check your connection and try again.';
}

/** Shared state and multi-turn API client for ASK FARM AI chat widgets. */
export function useFarmAiChat(initialGreeting: string) {
  const pathname = usePathname();
  const [messages, setMessages] = useState<FarmAiMessage[]>([
    { id: 'greeting', role: 'assistant', content: initialGreeting },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const inFlightRef = useRef(false);

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? input).trim();
      if (!text || inFlightRef.current) return;

      inFlightRef.current = true;
      if (overrideText === undefined) setInput('');
      setIsLoading(true);

      const historyPayload = messagesRef.current
        .filter((m) => m.id !== 'greeting' && !m.isError)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const userMsg: FarmAiMessage = {
        id: makeId(),
        role: 'user',
        content: text,
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const { data } = await api.post('/insights/chat', {
          message: text,
          history: historyPayload,
          // Zod caps context.page at 100 chars; deep routes would otherwise 400.
          context: pathname ? { page: pathname.slice(0, 100) } : undefined,
        });
        const reply =
          typeof data?.reply === 'string' && data.reply.trim()
            ? data.reply.trim()
            : 'I received your message, but could not generate a reply.';

        setMessages((prev) => [
          ...prev,
          { id: makeId(), role: 'assistant', content: reply },
        ]);
      } catch (error) {
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: 'assistant',
            content: formatChatError(error),
            isError: true,
          },
        ]);
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [input, pathname]
  );

  const resetChat = useCallback(() => {
    if (inFlightRef.current) return;
    setMessages([{ id: 'greeting', role: 'assistant', content: initialGreeting }]);
    setInput('');
  }, [initialGreeting]);

  return {
    messages,
    input,
    setInput,
    isLoading,
    sendMessage,
    resetChat,
  };
}
