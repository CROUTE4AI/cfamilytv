import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  ExternalLink,
  Heart,
  MessageSquare,
  Play,
  Send,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ActiveAd,
  ADMIN_EMAIL,
  MAX_LENGTHS,
  NavSection,
  VideoComment,
  VideoProgram,
} from '../types';

interface VideoTheaterModalProps {
  video: VideoProgram;
  user: User | null;
  activePrerollAd: ActiveAd | null;
  onClose: () => void;
  onSignIn: () => void;
  onNavigate: (section: NavSection) => void;
  onVideoCountsChanged: (videoId: string, deltaLikes: number) => void;
}

function parseEmbedUrl(rawUrl: string): { type: 'youtube' | 'vimeo' | 'mp4'; src: string } {
  const url = rawUrl.trim();
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/
  );
  if (ytMatch && ytMatch[1]) {
    return { type: 'youtube', src: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1` };
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return { type: 'vimeo', src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1` };
  }
  return { type: 'mp4', src: url };
}

export const VideoTheaterModal: React.FC<VideoTheaterModalProps> = ({
  video,
  user,
  activePrerollAd,
  onClose,
  onSignIn,
  onNavigate,
  onVideoCountsChanged,
}) => {
  const [showPreroll, setShowPreroll] = useState(true);
  const [prerollSeconds, setPrerollSeconds] = useState(5);
  const [videoLoadFailed, setVideoLoadFailed] = useState(false);

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(video.likesCount);
  const [following, setFollowing] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);
  const [togglingFollow, setTogglingFollow] = useState(false);

  const [comments, setComments] = useState<VideoComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const isAdmin = Boolean(user?.email === ADMIN_EMAIL && user?.emailVerified);
  const parsedStream = useMemo(() => parseEmbedUrl(video.videoUrl), [video.videoUrl]);

  useEffect(() => {
    setShowPreroll(true);
    setPrerollSeconds(5);
    setVideoLoadFailed(false);
    setLikeCount(video.likesCount);
  }, [video.id, video.likesCount]);

  useEffect(() => {
    if (!showPreroll) return;
    if (prerollSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setPrerollSeconds((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [showPreroll, prerollSeconds]);

  useEffect(() => {
    let active = true;
    async function loadTheaterState() {
      if (video.isPreviewOnly) {
        setComments([]);
        setLiked(false);
        setFollowing(false);
        return;
      }

      setLoadingComments(true);
      try {
        const commentsPath = `videos/${video.id}/comments`;
        const q = query(
          collection(db, commentsPath),
          orderBy('createdAt', 'desc'),
          limit(30)
        );
        const snap = await getDocs(q);
        if (active) {
          setComments(
            snap.docs.map((d) => ({
              ...(d.data() as Omit<VideoComment, 'id'>),
              id: d.id,
            }))
          );
        }
      } catch (error) {
        if (active) {
          handleFirestoreError(error, OperationType.LIST, `videos/${video.id}/comments`);
        }
      } finally {
        if (active) setLoadingComments(false);
      }

      if (user) {
        try {
          const likeSnap = await getDoc(doc(db, `videos/${video.id}/likes`, user.uid));
          if (active) setLiked(likeSnap.exists());
        } catch (error) {
          if (active) {
            handleFirestoreError(error, OperationType.GET, `videos/${video.id}/likes/${user.uid}`);
          }
        }

        if (video.creatorUid && video.creatorUid !== user.uid) {
          try {
            const followSnap = await getDoc(
              doc(db, `users/${video.creatorUid}/followers`, user.uid)
            );
            if (active) setFollowing(followSnap.exists());
          } catch {
            // Creator may not have a public user profile document yet
          }
        }
      }
    }

    void loadTheaterState();
    return () => {
      active = false;
    };
  }, [video.id, video.creatorUid, video.isPreviewOnly, user]);

  const handleToggleLike = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    if (video.isPreviewOnly) {
      setFeedbackMsg('Publish the starter catalog in Studio to save likes to the live database.');
      return;
    }
    if (togglingLike) return;
    setTogglingLike(true);
    setFeedbackMsg(null);
    const likeRef = doc(db, `videos/${video.id}/likes`, user.uid);
    const videoRef = doc(db, 'videos', video.id);
    try {
      const batch = writeBatch(db);
      if (liked) {
        batch.delete(likeRef);
        batch.update(videoRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
        await batch.commit();
        setLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
        onVideoCountsChanged(video.id, -1);
      } else {
        batch.set(likeRef, {
          uid: user.uid,
          videoId: video.id,
          createdAt: serverTimestamp(),
        });
        batch.update(videoRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
        await batch.commit();
        setLiked(true);
        setLikeCount((c) => c + 1);
        onVideoCountsChanged(video.id, 1);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `videos/${video.id}/likes/${user.uid}`);
    } finally {
      setTogglingLike(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    if (video.creatorUid === user.uid || togglingFollow) return;
    setTogglingFollow(true);
    setFeedbackMsg(null);
    const followRef = doc(db, `users/${video.creatorUid}/followers`, user.uid);
    try {
      const batch = writeBatch(db);
      if (following) {
        batch.delete(followRef);
        await batch.commit();
        setFollowing(false);
      } else {
        batch.set(followRef, {
          followerUid: user.uid,
          creatorUid: video.creatorUid,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        setFollowing(true);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `users/${video.creatorUid}/followers/${user.uid}`
      );
    } finally {
      setTogglingFollow(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const clean = commentText.trim();
    if (!clean || submittingComment) return;
    if (video.isPreviewOnly) {
      setFeedbackMsg('Publish the starter catalog in Studio before posting live comments.');
      return;
    }
    if (clean.length > MAX_LENGTHS.commentText) {
      setFeedbackMsg(`Comments must be under ${MAX_LENGTHS.commentText} characters.`);
      return;
    }

    setSubmittingComment(true);
    setFeedbackMsg(null);
    const commentId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const commentPath = `videos/${video.id}/comments`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, commentPath, commentId), {
        id: commentId,
        videoId: video.id,
        authorUid: user.uid,
        authorName: (user.displayName || 'Network Member').slice(0, MAX_LENGTHS.displayName),
        text: clean,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      setComments((prev) => [
        {
          id: commentId,
          videoId: video.id,
          authorUid: user.uid,
          authorName: (user.displayName || 'Network Member').slice(0, MAX_LENGTHS.displayName),
          text: clean,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setCommentText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${commentPath}/${commentId}`);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, `videos/${video.id}/comments`, commentId));
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `videos/${video.id}/comments/${commentId}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
    >
      <div className="mx-auto max-w-5xl rounded-xl border border-[#232834] bg-[#131720] overflow-hidden">
        {/* Top Theater Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#232834] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{video.division}</span>
              <span aria-hidden="true">·</span>
              <span>{video.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{video.duration}</span>
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-white truncate mt-0.5">
              {video.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="p-2 rounded-lg border border-[#232834] text-slate-300 hover:text-white hover:bg-[#1C212D] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Player Stage */}
        <div className="relative aspect-video bg-black">
          {showPreroll ? (
            <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8 bg-gradient-to-br from-[#131720] via-[#0B0D11] to-[#1A140B]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium tracking-wide text-amber-400">
                  Sponsored Pre-Roll Placement
                </span>
                <button
                  type="button"
                  onClick={() => setShowPreroll(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-[#2D3545] bg-[#161B25] text-xs font-semibold text-white hover:border-amber-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {prerollSeconds > 0 ? `Skip Ad (${prerollSeconds}s)` : 'Watch Program Now'}
                </button>
              </div>

              <div className="max-w-xl space-y-3">
                <p className="text-xs text-slate-400">
                  {activePrerollAd ? activePrerollAd.businessName : 'Family Business Network'}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  {activePrerollAd
                    ? activePrerollAd.headline
                    : 'Put your business in front of cfamilys.com viewers before every premiere.'}
                </h3>
                <p className="text-sm text-slate-300">
                  {activePrerollAd
                    ? `${activePrerollAd.adProduct} · Verified Network Sponsor`
                    : '15-second and 30-second video commercials start at $75/month with direct campaign tracking.'}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {activePrerollAd ? (
                    <a
                      href={activePrerollAd.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 transition-colors"
                    >
                      {activePrerollAd.ctaLabel || 'Visit Sponsor'}
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate('advertise');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      Reserve This 15s Spot ($75/mo)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPreroll(false)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2D3545] text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Start Episode
                  </button>
                </div>
              </div>

              <div className="text-xs text-slate-500">
                Advertising Disclosure · Family House Hold Services Inc.
              </div>
            </div>
          ) : parsedStream.type === 'youtube' || parsedStream.type === 'vimeo' ? (
            <iframe
              src={parsedStream.src}
              title={video.title}
              className="h-full w-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : videoLoadFailed ? (
            <div className="relative h-full w-full">
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-50"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/55">
                <p className="text-sm font-medium text-white max-w-md">
                  Stream playback is unavailable offline or blocked by the external video host.
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  You can update this episode&apos;s YouTube, Vimeo, or MP4 stream link anytime in
                  Studio.
                </p>
              </div>
            </div>
          ) : (
            <video
              src={parsedStream.src}
              poster={video.thumbnailUrl}
              controls
              autoPlay
              playsInline
              onError={() => setVideoLoadFailed(true)}
              className="h-full w-full object-contain bg-black"
            />
          )}
        </div>

        {/* Program Details + Social Actions + Comments */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232834] pb-4">
              <div>
                <p className="text-xs text-slate-400">Presented by</p>
                <p className="text-sm font-semibold text-white">{video.creatorName}</p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleToggleLike()}
                  disabled={togglingLike}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    liked
                      ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                      : 'border-[#2D3545] bg-[#161B25] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-amber-400 text-amber-400' : ''}`} />
                  {liked ? 'Liked' : 'Like'} ({likeCount})
                </button>

                {video.creatorUid !== user?.uid && (
                  <button
                    type="button"
                    onClick={() => void handleToggleFollow()}
                    disabled={togglingFollow}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      following
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                        : 'border-[#2D3545] bg-[#161B25] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {following ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Follow Creator
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{video.description}</p>

            {feedbackMsg && (
              <p className="text-xs text-amber-300 border border-amber-500/30 bg-amber-500/10 rounded-lg px-3 py-2">
                {feedbackMsg}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#232834] pt-4 lg:pt-0 lg:pl-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-400" />
                Viewer Discussion ({comments.length})
              </h3>
            </div>

            <form onSubmit={(e) => void handlePostComment(e)} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={MAX_LENGTHS.commentText}
                placeholder={user ? 'Add a viewer comment...' : 'Sign in to join discussion'}
                className="flex-1 min-w-0 rounded-lg border border-[#232834] bg-[#0B0D11] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={submittingComment}
                aria-label="Post comment"
                className="px-3.5 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </form>

            <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
              {loadingComments ? (
                <p className="text-xs text-slate-400">Loading comments...</p>
              ) : comments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No viewer comments yet. Start the conversation on this episode.
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="border-b border-[#1D222D] pb-2.5 last:border-b-0 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-200">{c.authorName}</p>
                      <p className="text-xs text-slate-300 mt-0.5 break-words">{c.text}</p>
                    </div>
                    {(c.authorUid === user?.uid || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteComment(c.id)}
                        aria-label="Delete comment"
                        className="p-1 text-slate-500 hover:text-red-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
