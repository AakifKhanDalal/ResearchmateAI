import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-2xl font-bold text-white">Settings</h2>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <div>
          <p className="text-xs text-slate-400">Name</p>
          <p className="text-base font-medium text-white">{user?.name}</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Email</p>
          <p className="text-base font-medium text-white">{user?.email}</p>
        </div>
        <div className="border-t border-slate-800 pt-4 text-sm text-slate-400">
          <p>LLM Provider: <span className="text-white font-medium">Groq API</span></p>
          <p className="mt-1">Embedding Model: <span className="text-white font-medium">sentence-transformers/all-MiniLM-L6-v2</span></p>
          <p className="mt-1">Vector Database: <span className="text-white font-medium">FAISS (Per-User Isolated Index)</span></p>
        </div>
      </div>
    </div>
  );
}