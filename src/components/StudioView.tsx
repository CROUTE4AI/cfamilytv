import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CheckCircle2, Film, FileText, Megaphone, Plus, Shield, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AD_PRODUCTS,
  ActiveAd,
  AdInquiry,
  ADMIN_EMAIL,
  CATEGORIES,
  DIVISIONS,
  GENERATED_THUMBNAILS,
  LEGAL_DOCUMENTS,
  MAX_LENGTHS,
  NetworkDivision,
  STARTER_VIDEOS,
  VideoCategory,
  VideoProgram,
} from '../types';

interface StudioViewProps {
  user: User | null;
  videos: VideoProgram[];
  activeAds: ActiveAd[];
  onSignIn: () => void;
  onRefreshCatalog: () => Promise<void>;
  onRefreshAds: () => Promise<void>;
}

type StudioTab = 'catalog' | 'ads' | 'legal';

export const StudioView: React.FC<StudioViewProps> = ({
  user,
  videos,
  activeAds,
  onSignIn,
  onRefreshCatalog,
  onRefreshAds,
}) => {
  const [tab, setTab] = useState<StudioTab>('catalog');
  const [seeding, setSeeding] = useState(false);
  const [seedDone, setSeedDone] = useState(false);

  // Add video form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<VideoCategory>('Family Talk');
  const [division, setDivision] = useState<NetworkDivision>('Family TV Network');
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState(GENERATED_THUMBNAILS[0].url);
  const [duration, setDuration] = useState('12:00');
  const [featured, setFeatured] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [studioMsg, setStudioMsg] = useState<string | null>(null);

  // Ad inquiries
  const [inquiries, setInquiries] = useState<AdInquiry[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);

  const isAdmin = Boolean(user?.email === ADMIN_EMAIL && user?.emailVerified);

  useEffect(() => {
    let active = true;
    async function checkSeedAndInquiries() {
      if (!user) return;
      try {
        const sentinel = await getDoc(doc(db, 'meta', 'catalogSeed'));
        if (active) setSeedDone(sentinel.exists());
      } catch {
        // Ignore if not seeded yet
      }

      if (tab === 'ads') {
        setLoadingInquiries(true);
        try {
          const q = isAdmin
            ? query(collection(db, 'adInquiries'), orderBy('createdAt', 'desc'), limit(30))
            : query(
                collection(db, 'adInquiries'),
                where('ownerUid', '==', user.uid),
                limit(20)
              );
          const snap = await getDocs(q);
          if (active) {
            const mapped = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerUid: String(data.ownerUid || ''),
                businessName: String(data.businessName || ''),
                contactName: String(data.contactName || ''),
                contactEmail: String(data.contactEmail || ''),
                adProduct: String(data.adProduct || ''),
                monthlyBudget: Number(data.monthlyBudget || 0),
                headline: String(data.headline || ''),
                targetUrl: String(data.targetUrl || ''),
                notes: String(data.notes || ''),
                status: (data.status as AdInquiry['status']) || 'pending',
                createdAt:
                  typeof data.createdAt?.toDate === 'function'
                    ? data.createdAt.toDate().toISOString()
                    : String(data.createdAt || ''),
                updatedAt:
                  typeof data.updatedAt?.toDate === 'function'
                    ? data.updatedAt.toDate().toISOString()
                    : String(data.updatedAt || ''),
              };
            });
            mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            setInquiries(mapped);
          }
        } catch (error) {
          if (active) {
            handleFirestoreError(error, OperationType.LIST, 'adInquiries');
          }
        } finally {
          if (active) setLoadingInquiries(false);
        }
      }
    }
    void checkSeedAndInquiries();
    return () => {
      active = false;
    };
  }, [user, tab, isAdmin]);

  const handleSeedStarterCatalog = async () => {
    if (!user || !isAdmin || seeding || seedDone) return;
    setSeeding(true);
    setStudioMsg(null);
    try {
      const sentinelRef = doc(db, 'meta', 'catalogSeed');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) {
        setSeedDone(true);
        setStudioMsg('Starter catalog has already been published.');
        return;
      }
      const batch = writeBatch(db);
      for (const item of STARTER_VIDEOS) {
        batch.set(doc(db, 'videos', item.id), {
          ...item,
          creatorUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(sentinelRef, {
        seededBy: user.uid,
        seededAt: serverTimestamp(),
      });
      await batch.commit();
      setSeedDone(true);
      setStudioMsg('Published all 6 starter programs into your live Firestore catalog.');
      await onRefreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'videos');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanUrl = videoUrl.trim();
    const cleanThumb = thumbnailUrl.trim();
    const cleanDur = duration.trim();
    if (cleanTitle.length < 2 || cleanDesc.length < 4 || !cleanUrl) {
      setStudioMsg('Please enter a title, description, and valid YouTube, Vimeo, or MP4 URL.');
      return;
    }

    setPublishing(true);
    setStudioMsg(null);
    const vidId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'videos', vidId), {
        id: vidId,
        title: cleanTitle.slice(0, MAX_LENGTHS.videoTitle),
        description: cleanDesc.slice(0, MAX_LENGTHS.videoDescription),
        category,
        division,
        videoUrl: cleanUrl.slice(0, MAX_LENGTHS.videoUrl),
        thumbnailUrl: cleanThumb.slice(0, MAX_LENGTHS.thumbnailUrl),
        duration: cleanDur.slice(0, MAX_LENGTHS.duration) || '10:00',
        creatorUid: user.uid,
        creatorName: (user.displayName || 'Network Creator').slice(0, MAX_LENGTHS.displayName),
        featured: isAdmin ? featured : false,
        status: 'published',
        likesCount: 0,
        viewsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setTitle('');
      setDescription('');
      setVideoUrl('');
      setFeatured(false);
      setStudioMsg('Episode published live to the streaming catalog.');
      await onRefreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `videos/${vidId}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    try {
      await deleteDoc(doc(db, 'videos', videoId));
      await onRefreshCatalog();
      setStudioMsg('Episode removed from catalog.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `videos/${videoId}`);
    }
  };

  const handleApproveInquiry = async (inquiry: AdInquiry) => {
    if (!isAdmin) return;
    const matchedProduct = AD_PRODUCTS.find((p) => p.name === inquiry.adProduct);
    const placement = matchedProduct?.placement || 'homepage_banner';
    const adId = `ad_${inquiry.id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'adInquiries', inquiry.id), {
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'activeAds', adId), {
        id: adId,
        businessName: inquiry.businessName.slice(0, MAX_LENGTHS.businessName),
        adProduct: inquiry.adProduct,
        placement,
        headline: inquiry.headline.slice(0, MAX_LENGTHS.adHeadline),
        ctaLabel: 'Visit Sponsor',
        targetUrl: inquiry.targetUrl.slice(0, MAX_LENGTHS.targetUrl),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setInquiries((prev) =>
        prev.map((q) => (q.id === inquiry.id ? { ...q, status: 'approved' } : q))
      );
      await onRefreshAds();
      setStudioMsg(`Published live sponsor placement for ${inquiry.businessName}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `activeAds/${adId}`);
    }
  };

  const handleToggleAdStatus = async (ad: ActiveAd) => {
    if (!isAdmin) return;
    const nextStatus = ad.status === 'active' ? 'paused' : 'active';
    try {
      await updateDoc(doc(db, 'activeAds', ad.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await onRefreshAds();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `activeAds/${ad.id}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#232834] pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Network Operations</span>
            <span aria-hidden="true">·</span>
            <span>{isAdmin ? 'Administrator Access' : 'Creator & Advertiser Portal'}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Network Studio</h1>
        </div>

        <div className="flex items-center gap-1.5 bg-[#131720] border border-[#232834] p-1 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              tab === 'catalog' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            Catalog
          </button>
          <button
            type="button"
            onClick={() => setTab('ads')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              tab === 'ads' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Ad Campaigns
          </button>
          <button
            type="button"
            onClick={() => setTab('legal')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              tab === 'legal' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Legal &amp; Rights
          </button>
        </div>
      </div>

      {!user && tab !== 'legal' && (
        <div className="rounded-xl border border-[#232834] bg-[#131720] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Sign in to manage programming &amp; campaigns</h2>
            <p className="text-sm text-slate-400">
              Use your Google account to publish episodes, seed the starter catalog, or review ad
              inquiries.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      )}

      {studioMsg && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-400" />
          <span>{studioMsg}</span>
        </div>
      )}

      {/* TAB 1: CATALOG MANAGER */}
      {tab === 'catalog' && (
        <div className="space-y-8">
          {isAdmin && !seedDone && (
            <div className="rounded-xl border border-amber-500/30 bg-[#131720] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-white">
                  Publish 6 Starter Network Programs to Firestore
                </h2>
                <p className="text-xs text-slate-400">
                  Save the curated starter catalog once into your live database so likes, views, and
                  comments persist for all visitors.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSeedStarterCatalog()}
                disabled={seeding}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? 'Publishing...' : 'Publish Starter Catalog'}
              </button>
            </div>
          )}

          {/* Publish New Episode Form */}
          <form
            onSubmit={(e) => void handleCreateVideo(e)}
            className="rounded-xl border border-[#232834] bg-[#131720] p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white inline-flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                Publish Episode or Video Program
              </h2>
              <span className="text-xs text-slate-400">Zero-cost YouTube / Vimeo / MP4 URL</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Program Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={MAX_LENGTHS.videoTitle}
                  placeholder="Episode title"
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Video URL (YouTube, Vimeo, or direct MP4)
                </label>
                <input
                  type="url"
                  required
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  maxLength={MAX_LENGTHS.videoUrl}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VideoCategory)}
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Network Division</label>
                <select
                  value={division}
                  onChange={(e) => setDivision(e.target.value as NetworkDivision)}
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  {DIVISIONS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Cover Thumbnail</label>
                <select
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  {GENERATED_THUMBNAILS.map((t) => (
                    <option key={t.url} value={t.url}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Duration (MM:SS)</label>
                <input
                  type="text"
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  maxLength={MAX_LENGTHS.duration}
                  placeholder="14:30"
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm font-mono text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={MAX_LENGTHS.videoDescription}
                  placeholder="Episode summary and broadcast rights note..."
                  className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              {isAdmin ? (
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-amber-500"
                  />
                  Set as Featured Homepage Premiere
                </label>
              ) : (
                <span className="text-xs text-slate-500">
                  Only publish videos you hold distribution rights for.
                </span>
              )}

              <button
                type="submit"
                disabled={publishing}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
              >
                {user ? (publishing ? 'Publishing...' : 'Publish Program') : 'Sign In to Publish'}
              </button>
            </div>
          </form>

          {/* Catalog Table */}
          <div className="rounded-xl border border-[#232834] bg-[#131720] overflow-hidden">
            <div className="border-b border-[#232834] px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Published Program Ledger</h3>
              <span className="text-xs text-slate-400 tabular-nums">{videos.length} items</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#232834] text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Title</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Creator</th>
                    <th className="px-4 py-3 font-medium text-right">Duration</th>
                    <th className="px-4 py-3 font-medium text-right">Likes</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D222D]">
                  {videos.map((v) => (
                    <tr key={v.id} className="hover:bg-[#181D29]">
                      <td className="px-5 py-3 font-medium text-white max-w-xs truncate">
                        {v.title}
                      </td>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{v.category}</td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{v.creatorName}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                        {v.duration}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                        {v.likesCount}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {!v.isPreviewOnly && (v.creatorUid === user?.uid || isAdmin) ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteVideo(v.id)}
                            aria-label={`Delete ${v.title}`}
                            className="p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AD CAMPAIGNS & INQUIRIES */}
      {tab === 'ads' && (
        <div className="space-y-8">
          <div className="rounded-xl border border-[#232834] bg-[#131720] overflow-hidden">
            <div className="border-b border-[#232834] px-5 py-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                {isAdmin ? 'All Advertiser Campaign Inquiries' : 'Your Submitted Ad Inquiries'}
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">{inquiries.length} records</span>
            </div>

            {loadingInquiries ? (
              <div className="p-6 text-xs text-slate-400">Loading inquiries...</div>
            ) : inquiries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No advertiser inquiries submitted yet. Visit the Advertise page to submit a
                campaign.
              </div>
            ) : (
              <div className="divide-y divide-[#1D222D]">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-semibold text-white">{inq.businessName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{inq.adProduct}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-amber-400">
                          ${inq.monthlyBudget}/mo
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Status: {inq.status}</span>
                      </div>
                      <p className="text-sm text-slate-200">{inq.headline}</p>
                      <p className="text-xs text-slate-500">
                        Contact: {inq.contactName} ({inq.contactEmail}) · {inq.targetUrl}
                      </p>
                    </div>

                    {isAdmin && inq.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handleApproveInquiry(inq)}
                        className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Approve &amp; Go Live
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Public Ads */}
          <div className="rounded-xl border border-[#232834] bg-[#131720] overflow-hidden">
            <div className="border-b border-[#232834] px-5 py-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Live Network Ad Placements</h2>
              <span className="text-xs text-slate-400 tabular-nums">{activeAds.length} creatives</span>
            </div>
            {activeAds.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No approved sponsors active yet. Approve an inquiry above to display live ads.
              </div>
            ) : (
              <div className="divide-y divide-[#1D222D]">
                {activeAds.map((ad) => (
                  <div
                    key={ad.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-semibold text-white">{ad.businessName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ad.placement}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ad.status}</span>
                      </div>
                      <p className="text-sm text-slate-200">{ad.headline}</p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void handleToggleAdStatus(ad)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#2D3545] text-xs font-medium text-slate-200 hover:border-amber-500 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {ad.status === 'active' ? 'Pause Ad' : 'Activate Ad'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LEGAL & COMPLIANCE */}
      {tab === 'legal' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {LEGAL_DOCUMENTS.map((docItem) => (
            <section
              key={docItem.title}
              className="rounded-xl border border-[#232834] bg-[#131720] p-6 space-y-3"
            >
              <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                <Shield className="w-4 h-4" />
                cfamilys.com Governance
              </div>
              <h2 className="text-lg font-bold text-white">{docItem.title}</h2>
              <p className="text-xs text-slate-400">{docItem.summary}</p>
              <ul className="space-y-2 pt-2 text-sm text-slate-300 list-disc list-inside leading-relaxed">
                {docItem.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
