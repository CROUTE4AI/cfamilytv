import React from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { DIVISIONS, NavSection } from '../types';

interface NetworkViewProps {
  onNavigate: (section: NavSection) => void;
}

const CONTENT_PILLARS = [
  {
    index: '01.',
    title: 'Family Talk & Interviews',
    phase: 'Phase 1 Priority',
    summary:
      'Podcasts, founder conversations, community leaders, and business spotlights that require low production overhead and zero third-party licensing.',
  },
  {
    index: '02.',
    title: 'Family Living',
    phase: 'Phase 1 Priority',
    summary:
      'Practical cooking, home care, personal finance education, parenting, and wellness guides tailored for everyday households.',
  },
  {
    index: '03.',
    title: 'Family Business Network',
    phase: 'Phase 1 Revenue Anchor',
    summary:
      'Local business profiles, commercial demonstrations, and sponsored programs designed to connect neighborhood companies with viewers.',
  },
  {
    index: '04.',
    title: 'Family Movies & Documentaries',
    phase: 'Rights-Cleared Catalog',
    summary:
      'Independent short films, public-domain classics, and creator-licensed documentaries streamed with clear distribution permissions.',
  },
  {
    index: '05.',
    title: 'Family News',
    phase: 'Community Desk',
    summary:
      'Local events, neighborhood reporting, education updates, and human-interest features published alongside sponsored articles.',
  },
  {
    index: '06.',
    title: 'Family Sports',
    phase: 'Permission-Verified',
    summary:
      'Youth athletics, coach interviews, and community sports recaps produced with verified venue and broadcast permissions.',
  },
];

export const NetworkView: React.FC<NetworkViewProps> = ({ onNavigate }) => {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <section className="max-w-3xl space-y-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Family House Hold Services Inc.</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">NAICS 516210</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
          Five connected divisions built around viewer trust and direct ad sales.
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          Rather than spending upfront on costly licenses or paid streaming servers, cfamilys.com
          operates on a zero-cost cloud architecture: free-tier Firebase accounts and database,
          embeddable video distribution, and direct sponsorship inventory.
        </p>
      </section>

      {/* 5 Divisions Grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Network Divisions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DIVISIONS.map((div) => (
            <div
              key={div.name}
              className="rounded-xl border border-[#232834] bg-[#131720] p-5 space-y-2"
            >
              <div className="text-xs font-mono text-amber-400">{div.index}</div>
              <h3 className="text-base font-semibold text-white">{div.name}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{div.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Content Sections */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Programming Categories</h2>
            <p className="text-sm text-slate-400 mt-1">
              Recommended launch slate starts with original talk, living, and local business
              stories.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
          >
            Publish a Program in Studio
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CONTENT_PILLARS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[#232834] bg-[#131720] p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono text-amber-400">{item.index}</span>
                <span aria-hidden="true">·</span>
                <span>{item.phase}</span>
              </div>
              <h3 className="text-base font-semibold text-white">{item.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{item.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Licensing & Rights Protection */}
      <section className="rounded-xl border border-[#232834] bg-[#131720] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
            <ShieldCheck className="w-4 h-4" />
            Distribution Rights &amp; Compliance
          </div>
          <h3 className="text-lg font-semibold text-white">
            Verify broadcast permissions before monetizing third-party footage
          </h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Publicly accessible videos are not automatically cleared for commercial streaming or
            advertising. Keep documented creator agreements, DMCA takedown workflows, and sponsor
            disclosures active in the Studio Compliance tab.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="px-4 py-2.5 rounded-lg border border-[#2D3545] bg-[#161B25] text-xs font-semibold text-white hover:border-amber-500 transition-colors whitespace-nowrap shrink-0 self-start md:self-center cursor-pointer"
        >
          Review Legal Policies
        </button>
      </section>
    </div>
  );
};
