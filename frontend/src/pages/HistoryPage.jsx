import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Trash2, Search } from 'lucide-react';
import { chatAPI } from '../services/api';

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const load = () => chatAPI.listConversations().then((res) => setItems(res.data)).catch(console.error);
  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    await chatAPI.deleteConversation(id);
    load();
  };

  const filtered = items.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Conversation History</h2>
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations..."
          className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-4 py-2 text-sm text-white"
        />
      </div>
      <div className="space-y-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <button
              onClick={() => navigate(`/research?conv=${c.id}`)}
              className="flex items-center gap-3 text-left"
            >
              <MessageSquare size={18} className="text-blue-400" />
              <span className="font-medium text-white">{c.title}</span>
            </button>
            <button
              onClick={() => handleDelete(c.id)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-sm text-slate-500">No conversations found.</p>}
      </div>
    </div>
  );
}