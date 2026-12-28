import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, MessageSquare, HelpCircle, Database } from 'lucide-react';
import { dashboardAPI } from '../services/api';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    dashboardAPI.getStats().then((res) => setStats(res.data)).catch(console.error);
  }, []);

  const cards = [
    { label: 'Uploaded Documents', value: stats?.total_documents ?? 0, icon: FileText, color: 'text-blue-400' },
    { label: 'Conversations', value: stats?.total_conversations ?? 0, icon: MessageSquare, color: 'text-violet-400' },
    { label: 'Questions Asked', value: stats?.total_questions ?? 0, icon: HelpCircle, color: 'text-cyan-400' },
    { label: 'Indexed Chunks', value: stats?.total_chunks ?? 0, icon: Database, color: 'text-emerald-400' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Research Dashboard</h2>
        <p className="text-sm text-slate-400">Overview of your indexed knowledge base and research activity.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <c.icon size={20} className={c.color} />
            <p className="mt-3 text-3xl font-bold text-white">{c.value}</p>
            <p className="text-xs text-slate-400">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-white">Recent Conversations</h3>
            <Link to="/research" className="text-xs text-blue-400 hover:underline">Open Workspace</Link>
          </div>
          <div className="space-y-2">
            {(stats?.recent_conversations || []).map((conv) => (
              <Link
                key={conv.id}
                to={`/research?conv=${conv.id}`}
                className="block rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-3 text-sm text-slate-200 hover:border-blue-500/40"
              >
                {conv.title}
              </Link>
            ))}
            {(!stats || stats.recent_conversations.length === 0) && (
              <p className="text-sm text-slate-500">No conversations yet. Start a new research chat.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-white">Recent Documents</h3>
            <Link to="/documents" className="text-xs text-blue-400 hover:underline">Manage Library</Link>
          </div>
          <div className="space-y-2">
            {(stats?.recent_documents || []).map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-3 text-sm"
              >
                <span className="truncate text-slate-200">{doc.filename}</span>
                <span className="ml-2 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-400">
                  {doc.processing_status}
                </span>
              </div>
            ))}
            {(!stats || stats.recent_documents.length === 0) && (
              <p className="text-sm text-slate-500">No documents uploaded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}