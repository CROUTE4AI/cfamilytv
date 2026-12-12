import React from 'react';
import type { NavSection } from '../types';

interface FooterProps {
  onNavigate: (section: NavSection) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-[#232834] bg-[#0B0D11]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="text-sm font-bold text-white">Family House Hold Services Inc.</div>
          <p className="text-xs text-slate-400">
            cfamilys.com · NAICS 516210 — Media Streaming Distribution, Social Networks &amp; Content
            Providers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
          <button
            type="button"
            onClick={() => onNavigate('watch')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Watch
          </button>
          <button
            type="button"
            onClick={() => onNavigate('network')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Divisions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('community')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Community
          </button>
          <button
            type="button"
            onClick={() => onNavigate('advertise')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Advertise
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Legal &amp; Studio
          </button>
        </div>
      </div>
    </footer>
  );
};
