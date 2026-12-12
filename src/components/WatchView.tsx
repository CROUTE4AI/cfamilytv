import React, { useMemo, useState } from 'react';
import { ArrowRight, Film, Play, Search } from 'lucide-react';
import {
  ActiveAd,
  CATEGORIES,
  DIVISIONS,
  NavSection,
  VideoCategory,
  VideoProgram,
} from '../types';
import { PWAInstallButton } from './PWAInstall';

interface WatchViewProps {
  videos: VideoProgram[];
  loadingVideos: boolean;
  homepageAd: ActiveAd | null;
  onSelectVideo: (video: VideoProgram) => void;
  onNavigate: (section: NavSection) => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  videos,
  loadingVideos,
  homepageAd,
  onSelectVideo,
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<VideoCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const featuredVideo = useMemo(
    () => videos.find((v) => v.featured) || videos[0] || null,
    [videos]
  );

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((v) => {
      const catOk = selectedCategory === 'All' || v.category === selectedCategory;
      const searchOk =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.creatorName.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [videos, selectedCategory, searchQuery]);

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Broadcast Split */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Family House Hold Services Inc.</span>
                <span aria-hidden="true">·</span>
                <span>cfamilys.com</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">NAICS 516210</span>
              </div>

              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
                Independent streaming, community, and local business voices.
              </h1>

              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                Watch original talk shows, family living series, independent films, and neighborhood
                business spotlights—built to connect viewers and direct commercial sponsors.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {featuredVideo && (
                <button
                  type="button"
                  onClick={() => onSelectVideo(featuredVideo)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  Watch Premiere
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('advertise')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#2D3545] bg-[#131720] text-sm font-semibold text-white hover:border-amber-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Advertise With Us
                <ArrowRight className="w-4 h-4" />
              </button>

              <PWAInstallButton />
            </div>
          </div>

          <div className="lg:col-span-6">
            <button
              type="button"
              onClick={() => featuredVideo && onSelectVideo(featuredVideo)}
              className="group relative block w-full h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-[#232834] bg-[#131720] text-left cursor-pointer"
            >
              <img
                src={
                  featuredVideo?.thumbnailUrl ||
                  `${import.meta.env.BASE_URL}src/assets/images/hero_network_premiere_1797057121137.jpg`
                }
                alt={featuredVideo?.title || 'Family House Hold Media Network Broadcast Studio'}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D11] via-[#0B0D11]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                <div className="space-y-1 max-w-lg">
                  <div className="flex items-center gap-2 text-xs text-amber-300">
                    <span>Featured Premiere</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredVideo?.category || 'Family Talk'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {featuredVideo?.duration || '18:40'}
                    </span>
                  </div>
                  <p className="text-lg sm:text-xl font-semibold text-white leading-snug">
                    {featuredVideo?.title ||
                      'Building an Independent Community Media Network From Zero'}
                  </p>
                </div>
                <span className="h-11 w-11 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 group-hover:bg-amber-400 transition-colors">
                  <Play className="w-5 h-5 fill-slate-950" />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Full-Width 5 Divisions Strip below Hero Split */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#232834] rounded-xl bg-[#131720] divide-y sm:divide-y-0 sm:divide-x divide-[#232834] overflow-hidden">
          {DIVISIONS.map((div) => (
            <button
              key={div.name}
              type="button"
              onClick={() => {
                if (div.name === 'Family Social') onNavigate('community');
                else if (div.name === 'Family Advertising') onNavigate('advertise');
                else onNavigate('network');
              }}
              className="p-4 text-left hover:bg-[#191E29] transition-colors cursor-pointer space-y-1.5"
            >
              <div className="text-xs font-mono text-amber-400">{div.index}</div>
              <div className="text-sm font-semibold text-white">{div.name}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{div.summary}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Sponsored Homepage Banner Placement */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#232834] bg-[#131720] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Sponsored Placement</span>
              <span aria-hidden="true">·</span>
              <span>
                {homepageAd ? homepageAd.businessName : 'Homepage Banner Inventory ($100/mo)'}
              </span>
            </div>
            <p className="text-sm sm:text-base font-medium text-white">
              {homepageAd
                ? homepageAd.headline
                : 'Reach households, creators, and local founders across cfamilys.com — reserve this homepage banner slot.'}
            </p>
          </div>
          {homepageAd ? (
            <a
              href={homepageAd.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              {homepageAd.ctaLabel || 'Learn More'}
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('advertise')}
              className="px-4 py-2 rounded-lg border border-amber-500/50 text-amber-300 text-xs font-semibold hover:bg-amber-500/10 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
            >
              Book Banner Space
            </button>
          )}
        </div>
      </section>

      {/* Program Library + Category Filters */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Featured Programming</h2>
            <p className="text-sm text-slate-400 mt-1">
              Click any episode to launch the theater player, pre-roll ad preview, and viewer
              discussion.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shows or creators..."
              className="w-full rounded-lg border border-[#232834] bg-[#131720] pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Interactive Category Segmented Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'bg-[#131720] border border-[#232834] text-slate-300 hover:text-white'
            }`}
          >
            All Programming
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-[#131720] border border-[#232834] text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Video Grid */}
        {loadingVideos ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#232834] bg-[#131720] overflow-hidden animate-pulse"
              >
                <div className="aspect-video bg-[#1C212D]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-32 bg-[#1C212D] rounded" />
                  <div className="h-5 w-3/4 bg-[#1C212D] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="rounded-xl border border-[#232834] bg-[#131720] p-10 text-center space-y-3">
            <Film className="w-8 h-8 text-slate-500 mx-auto" />
            <h3 className="text-base font-semibold text-white">No matching programs found</h3>
            <p className="text-sm text-slate-400">
              Adjust your search filter or publish new episodes in the Network Studio.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg border border-[#2D3545] text-xs font-semibold text-white hover:border-amber-500 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVideos.map((video) => (
              <article
                key={video.id}
                className="group rounded-xl border border-[#232834] bg-[#131720] overflow-hidden hover:border-[#394256] transition-colors flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectVideo(video)}
                  className="relative aspect-video bg-[#0B0D11] overflow-hidden text-left cursor-pointer"
                >
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono tabular-nums text-white">
                    {video.duration}
                  </span>
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{video.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{video.creatorName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="text-left text-base font-semibold text-white hover:text-amber-400 transition-colors leading-snug cursor-pointer"
                    >
                      {video.title}
                    </button>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {video.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#1D222D] pt-3 text-xs text-slate-400 tabular-nums">
                    <span>
                      {video.viewsCount.toLocaleString()} views · {video.likesCount} likes
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                    >
                      Play Episode
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
