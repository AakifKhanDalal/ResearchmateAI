import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { evaluationAPI } from '../services/api';

export default function EvaluationPage() {
  const [metrics, setMetrics] = useState(null);
  const [results, setResults] = useState([]);
  const [query, setQuery] = useState('');
  const [expected, setExpected] = useState('');
  const [running, setRunning] = useState(false);

  const load = () => {
    evaluationAPI.metrics().then((res) => setMetrics(res.data)).catch(console.error);
    evaluationAPI.results().then((res) => setResults(res.data)).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const handleRun = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setRunning(true);
    try {
      await evaluationAPI.run({ query, expected_answer: expected || null });
      setQuery('');
      setExpected('');
      load();
    } finally {
      setRunning(false);
    }
  };

  const chartData = [
    { name: 'Retrieval Rel.', score: metrics?.avg_retrieval_relevance ?? 0 },
    { name: 'Faithfulness', score: metrics?.avg_faithfulness ?? 0 },
    { name: 'Answer Rel.', score: metrics?.avg_answer_relevance ?? 0 },
    { name: 'Precision@K', score: metrics?.avg_precision_at_k ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">RAG Evaluation & Analytics</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Evaluated Queries</p>
          <p className="mt-1 text-2xl font-bold text-white">{metrics?.total_evaluated ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Avg Retrieval Relevance</p>
          <p className="mt-1 text-2xl font-bold text-blue-400">{metrics?.avg_retrieval_relevance ?? '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Avg Faithfulness</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400">{metrics?.avg_faithfulness ?? '—'}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Avg Response Time</p>
          <p className="mt-1 text-2xl font-bold text-violet-400">
            {metrics?.avg_response_time_ms ? `${metrics.avg_response_time_ms} ms` : '—'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="mb-3 font-semibold text-white">Run Evaluation Query</h3>
        <form onSubmit={handleRun} className="grid gap-3 md:grid-cols-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Test question..."
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Expected answer (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            disabled={running}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-medium text-white"
          >
            {running ? 'Evaluating...' : 'Run Evaluation'}
          </button>
        </form>
      </div>

      <div className="h-64 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="mb-2 text-sm font-semibold text-white">Quality Metrics Overview</h3>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={chartData}>
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
            <YAxis domain={[0, 1]} stroke="#94a3b8" fontSize={12} />
            <Tooltip />
            <Bar dataKey="score" fill="#6366f1" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2">
        {results.map((r) => (
          <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm">
            <p className="font-medium text-white">{r.query}</p>
            <p className="mt-1 text-xs text-slate-400">
              Similarity: {r.retrieval_metrics?.avg_similarity ?? '—'} · Faithfulness:{' '}
              {r.answer_metrics?.faithfulness ?? '—'} · Time: {r.response_time_ms} ms
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}