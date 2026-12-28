import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, FileText, Sparkles } from 'lucide-react';
import { chatAPI, documentAPI } from '../services/api';
import CitationModal from '../components/CitationModal';

const STYLES = ['Detailed Explanation', 'Concise Answer', 'Summary', 'Key Points', 'Comparative Analysis'];

export default function ResearchPage() {
  const [searchParams] = useSearchParams();
  const [docs, setDocs] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [conversationId, setConversationId] = useState(
    searchParams.get('conv') ? Number(searchParams.get('conv')) : null
  );
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [style, setStyle] = useState('Detailed Explanation');
  const [temperature, setTemperature] = useState(0.2);
  const [loading, setLoading] = useState(false);
  const [followUps, setFollowUps] = useState([]);
  const [activeCitation, setActiveCitation] = useState(null);

  useEffect(() => {
    documentAPI.list().then((res) => setDocs(res.data)).catch(console.error);
  }, []);

  useEffect(() => {
    if (conversationId) {
      chatAPI.getMessages(conversationId).then((res) => setMessages(res.data)).catch(console.error);
    }
  }, [conversationId]);

  const toggleDoc = (id) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAsk = async (promptText) => {
    const q = (promptText ?? question).trim();
    if (!q || loading) return;
    setQuestion('');
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', content: q }]);
    setLoading(true);
    try {
      const res = await chatAPI.ask({
        question: q,
        conversation_id: conversationId,
        document_ids: selectedDocIds.length > 0 ? selectedDocIds : null,
        response_style: style,
        temperature,
      });
      setConversationId(res.data.conversation_id);
      setFollowUps(res.data.follow_up_questions || []);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: res.data.answer,
          sources: res.data.sources,
          response_time_ms: res.data.response_time_ms,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: err.response?.data?.detail || 'Failed to generate answer. Ensure GROQ_API_KEY is set.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid h-[calc(100vh-4rem)] gap-5 lg:grid-cols-4">
      <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-1 overflow-y-auto">
        <h3 className="text-sm font-semibold text-white">Document Filter</h3>
        <p className="mt-1 text-xs text-slate-400">
          {selectedDocIds.length === 0 ? 'Searching all indexed documents' : `Filtered to ${selectedDocIds.length} doc(s)`}
        </p>
        <div className="mt-3 space-y-2">
          {docs.map((d) => (
            <button
              key={d.id}
              onClick={() => toggleDoc(d.id)}
              className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                selectedDocIds.includes(d.id)
                  ? 'border-blue-500 bg-blue-500/15 text-blue-300'
                  : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
              }`}
            >
              <FileText size={14} className="shrink-0" />
              <span className="truncate">{d.filename}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-800 pt-4">
          <label className="block text-xs text-slate-400">
            Response Style
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs text-white"
            >
              {STYLES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-slate-400">
            Temperature: {temperature}
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="mt-1 w-full"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 lg:col-span-3 overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
              <Sparkles size={32} className="text-blue-400 mb-3" />
              <p className="text-base font-medium text-white">Ask anything about your documents</p>
              <p className="text-xs mt-1">Answers are grounded in your uploaded files with clickable citations.</p>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-4 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'ml-auto max-w-2xl bg-blue-600/20 border border-blue-500/30 text-white'
                  : 'mr-auto max-w-3xl bg-slate-950/80 border border-slate-800 text-slate-200'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                  {m.sources.map((s, idx) => (
                    <button
                      key={`${s.chunk_id}-${idx}`}
                      onClick={() => setActiveCitation(s)}
                      className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-[11px] text-blue-300 hover:bg-blue-500/20"
                    >
                      [{idx + 1}] {s.filename} · p.{s.page_number || '?'} ({(s.score * 100).toFixed(0)}%)
                    </button>
                  ))}
                </div>
              )}
              {m.response_time_ms && (
                <p className="mt-2 text-[11px] text-slate-500">Generated in {m.response_time_ms} ms</p>
              )}
            </div>
          ))}
          {loading && <p className="text-sm text-blue-400">Retrieving chunks and generating answer...</p>}
        </div>

        {followUps.length > 0 && (
          <div className="flex flex-wrap gap-2 px-5 pb-2">
            {followUps.map((f) => (
              <button
                key={f}
                onClick={() => handleAsk(f)}
                className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300 hover:border-blue-500"
              >
                {f}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="flex gap-2 border-t border-slate-800 p-4"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question across your documents..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            <Send size={16} /> Ask
          </button>
        </form>
      </div>

      <CitationModal citation={activeCitation} onClose={() => setActiveCitation(null)} />
    </div>
  );
}