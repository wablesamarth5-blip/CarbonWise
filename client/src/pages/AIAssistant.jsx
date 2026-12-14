import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, CpuIcon, LeafIcon, SparklesIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { askAiAssistant } from '../services/api.js';
import { formatCarbon, formatPrice } from '../utils/formatters.js';

const MAX_MESSAGE_LENGTH = 1000;

const SUGGESTED_QUESTIONS = [
  'Should I buy a used Arduino Uno for a college lab project?',
  'How does reusing electronic sensors help reduce e-waste?',
  'What should I inspect before buying a second-hand microcontroller?',
  'Are there any sensors or boards available right now for a weather project?',
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setError('');
    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await askAiAssistant(trimmed);
      const data = response.data || {};

      const aiMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        answer: data.answer,
        recommendation: data.recommendation,
        relatedProducts: Array.isArray(data.relatedProducts) ? data.relatedProducts : [],
        disclaimer: data.disclaimer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      setError(err.message || 'Unable to get a response from the AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            <SparklesIcon className="h-3.5 w-3.5" />
            <span>Powered by Google Gemini</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Sustainability AI Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ask about component reuse, e-waste reduction, condition checks, or live campus stock.
          </p>
        </div>
      </div>

      {/* Sustainability & AI disclosure */}
      <StatusBanner
        variant="info"
        message="Responses are generated live by Google Gemini using available marketplace listings as context. Carbon figures are indicative estimates only, not scientifically verified lifecycle measurements. Always verify component datasheets before purchasing."
      />

      {error && (
        <StatusBanner
          variant="error"
          title="Assistant Error"
          message={error}
          onDismiss={() => setError('')}
        />
      )}

      {/* Chat container */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs">
        {/* Messages area */}
        <div className="min-h-[380px] max-h-[540px] space-y-5 overflow-y-auto bg-emerald-50/20 p-4 sm:p-6">
          {messages.length === 0 && !loading && (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <LeafIcon className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">
                Start a sustainability conversation
              </h2>
              <p className="mt-1 max-w-md text-sm text-slate-600">
                Choose a suggested question below or type your own question about second-hand
                electronics and environmental impact.
              </p>

              <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(question)}
                    className="rounded-xl border border-emerald-200 bg-white p-3 text-left text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-emerald-400 hover:bg-emerald-50/70 hover:text-emerald-900"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-emerald-600 px-4 py-3 text-sm text-white shadow-xs sm:max-w-[75%]">
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  <p className="mt-1.5 text-right text-[11px] text-emerald-100">{msg.timestamp}</p>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex justify-start">
                <div className="max-w-[92%] space-y-3 rounded-2xl rounded-tl-xs border border-emerald-100 bg-white p-4 text-sm text-slate-800 shadow-xs sm:max-w-[85%] sm:p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <SparklesIcon className="h-4 w-4" />
                    <span>CarbonWise AI</span>
                    <span className="ml-auto font-normal text-slate-400">{msg.timestamp}</span>
                  </div>

                  <p className="whitespace-pre-wrap leading-relaxed text-slate-700">
                    {msg.answer}
                  </p>

                  {msg.recommendation && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Recommendation
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-emerald-950">
                        {msg.recommendation}
                      </p>
                    </div>
                  )}

                  {msg.relatedProducts?.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Related Marketplace Listings
                      </p>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {msg.relatedProducts.map((item) => (
                          <Link
                            key={item.id}
                            to={`/products/${item.id}`}
                            className="group flex flex-col justify-between rounded-xl border border-emerald-100 bg-emerald-50/30 p-3 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 group-hover:text-emerald-700">
                                <CpuIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                                <span className="line-clamp-1">{item.title}</span>
                              </span>
                              <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                              <span>
                                {item.category} · {item.condition}
                              </span>
                              <span className="font-bold text-emerald-700">
                                {formatPrice(item.price)}
                              </span>
                            </div>
                            {item.carbonEstimate && (
                              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                                ~{formatCarbon(item.carbonEstimate.estimatedCarbonSaved)} est. saved
                              </p>
                            )}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.disclaimer && (
                    <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                      {msg.disclaimer}
                    </p>
                  )}
                </div>
              </div>
            )
          )}

          {/* Loading animation */}
          {loading && (
            <div className="flex justify-start" aria-live="polite">
              <div className="inline-flex items-center gap-3 rounded-2xl rounded-tl-xs border border-emerald-100 bg-white px-4 py-3 text-sm text-slate-600 shadow-xs">
                <div className="flex items-center gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-600 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-600 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-600" />
                </div>
                <span className="text-xs font-medium text-emerald-800">
                  Consulting Gemini &amp; marketplace inventory...
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Suggested quick prompts when chat already started */}
        {messages.length > 0 && (
          <div className="flex gap-2 overflow-x-auto border-t border-emerald-100 bg-emerald-50/30 px-4 py-2.5">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(question)}
                className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        {/* Input bar */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2 border-t border-emerald-100 bg-white p-4 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <label htmlFor="ai-message-input" className="sr-only">
              Ask a sustainability question
            </label>
            <input
              id="ai-message-input"
              type="text"
              value={input}
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Arduino reuse, e-waste, or available components..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-16 pl-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none disabled:bg-slate-50"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[11px] text-slate-400">
              {input.length}/{MAX_MESSAGE_LENGTH}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SparklesIcon className="h-4 w-4" />
            <span>{loading ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
