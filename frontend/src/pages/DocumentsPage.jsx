import React, { useEffect, useState } from 'react';
import { Upload, Trash2, FileText, Search } from 'lucide-react';
import { documentAPI } from '../services/api';

export default function DocumentsPage() {
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadDocs = () => {
    documentAPI.list().then((res) => setDocs(res.data)).catch(console.error);
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (files) => {
    setError('');
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        await documentAPI.upload(file);
      }
      loadDocs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await documentAPI.remove(id);
    loadDocs();
  };

  const filtered = docs.filter((d) => d.filename.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Document Library</h2>
        <p className="text-sm text-slate-400">Upload PDF, DOCX, or TXT files to index them in your isolated FAISS vector store.</p>
      </div>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleUpload(e.dataTransfer.files);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/50 p-10 text-center hover:border-blue-500 transition"
      >
        <Upload size={28} className="text-blue-400" />
        <p className="mt-3 text-sm font-medium text-white">
          {uploading ? 'Extracting, chunking & indexing...' : 'Drag & drop files here, or click to browse'}
        </p>
        <p className="mt-1 text-xs text-slate-400">Supported: .pdf, .docx, .txt (up to 20 MB)</p>
        <input
          type="file"
          multiple
          accept=".pdf,.docx,.txt"
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
        />
      </label>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>
      )}

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search documents..."
          className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-4 py-2 text-sm text-white outline-none focus:border-blue-500"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">File</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Size</th>
              <th className="px-5 py-3">Chunks</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((d) => (
              <tr key={d.id} className="hover:bg-slate-800/30">
                <td className="flex items-center gap-2 px-5 py-3 text-white">
                  <FileText size={16} className="text-blue-400" />
                  {d.filename}
                </td>
                <td className="px-5 py-3 uppercase text-slate-400">{d.file_type}</td>
                <td className="px-5 py-3 text-slate-400">{(d.file_size / 1024).toFixed(1)} KB</td>
                <td className="px-5 py-3 text-slate-300">{d.total_chunks}</td>
                <td className="px-5 py-3">
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-400">
                    {d.processing_status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => handleDelete(d.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                  No documents found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}