import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, FileSearch, ShieldCheck, Layers, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen px-6 py-10 md:px-16">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600">
            <Sparkles size={20} />
          </div>
          <span className="text-xl font-bold text-white">ResearchMate AI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="rounded-xl px-4 py-2 text-sm text-slate-300 hover:text-white">
            Sign In
          </Link>
          <Link
            to="/auth"
            className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2 text-sm font-medium text-white shadow hover:opacity-95"
          >
            Get Started
          </Link>
        </div>
      </header>

      <section className="mx-auto mt-20 max-w-4xl text-center">
        <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1 text-xs font-medium text-blue-300">
          Powered by FAISS · Hugging Face · Groq LLM
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white md:text-6xl">
          Turn your documents into a{' '}
          <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            verified research assistant
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
          Upload PDFs, Word docs, and text files. Ask complex questions across multiple sources and
          receive grounded answers with clickable page-level citations.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 font-medium text-white shadow-lg hover:opacity-95"
          >
            Launch Workspace <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <section className="mx-auto mt-24 grid max-w-6xl gap-6 md:grid-cols-3">
        {[
          {
            icon: FileSearch,
            title: 'Semantic Multi-Doc Search',
            desc: 'Chunked with LangChain, embedded with all-MiniLM-L6-v2, and indexed per user in FAISS.',
          },
          {
            icon: ShieldCheck,
            title: 'Grounded Citations',
            desc: 'Every response includes clickable source excerpts, page numbers, and similarity scores.',
          },
          {
            icon: Layers,
            title: 'RAG Evaluation Suite',
            desc: 'Measure Precision@K, Recall@K, MRR, faithfulness, and latency directly inside the app.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur"
          >
            <item.icon className="text-blue-400" size={24} />
            <h3 className="mt-4 text-lg font-semibold text-white">{item.title}</h3>
            <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}