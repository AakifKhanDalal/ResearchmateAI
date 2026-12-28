import React from 'react';
import { X, FileText } from 'lucide-react';

export default function CitationModal({ citation, onClose }) {
  if (!citation) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-500/20 p-2 text-blue-400">
              <FileText size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-white">{citation.filename}</h3>
              <p className="text-xs text-slate-400">
                Page {citation.page_number || 'N/A'} · Chunk #{citation.chunk_index} · Relevance{' '}
                {(citation.score * 100).toFixed(1)}%
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <div className="mt-4 max-h-96 overflow-y-auto rounded-xl bg-slate-950 p-4 text-sm leading-relaxed text-slate-300 border border-slate-800 whitespace-pre-wrap">
          {citation.excerpt}
        </div>
      </div>
    </div>
  );
}