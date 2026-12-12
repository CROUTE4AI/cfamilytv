import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Heart, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_EMAIL,
  CommunityPost,
  MAX_LENGTHS,
  POST_TOPICS,
  PostTopic,
} from '../types';

interface CommunityViewProps {
  user: User | null;
  onSignIn: () => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({ user, onSignIn }) => {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [topicFilter, setTopicFilter] = useState<PostTopic | 'All'>('All');
  const [topic, setTopic] = useState<PostTopic>('General');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAdmin = Boolean(user?.email === ADMIN_EMAIL && user?.emailVerified);

  useEffect(() => {
    let active = true;
    async function fetchPosts() {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'posts'),
          where('status', '==', 'published'),
          limit(30)
        );
        const snap = await getDocs(q);
        if (active) {
          const mapped = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorUid: String(data.authorUid || ''),
              authorName: String(data.authorName || 'Network Member'),
              topic: (data.topic as PostTopic) || 'General',
              body: String(data.body || ''),
              status: (data.status as 'published' | 'archived') || 'published',
              likesCount: Number(data.likesCount || 0),
              createdAt:
                typeof data.createdAt?.toDate === 'function'
                  ? data.createdAt.toDate().toISOString()
                  : String(data.createdAt || new Date().toISOString()),
              updatedAt:
                typeof data.updatedAt?.toDate === 'function'
                  ? data.updatedAt.toDate().toISOString()
                  : String(data.updatedAt || new Date().toISOString()),
            };
          });
          mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setPosts(mapped);
        }
      } catch (error) {
        if (active) {
          handleFirestoreError(error, OperationType.LIST, 'posts');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchPosts();
    return () => {
      active = false;
    };
  }, []);

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const clean = body.trim();
    if (clean.length < 2) {
      setStatusMessage('Please write at least 2 characters before posting.');
      return;
    }
    if (clean.length > MAX_LENGTHS.postBody) {
      setStatusMessage(`Post cannot exceed ${MAX_LENGTHS.postBody} characters.`);
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    const postId = `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'posts', postId), {
        id: postId,
        authorUid: user.uid,
        authorName: (user.displayName || 'Network Member').slice(0, MAX_LENGTHS.displayName),
        topic,
        body: clean,
        status: 'published',
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      const nowIso = new Date().toISOString();
      setPosts((prev) => [
        {
          id: postId,
          authorUid: user.uid,
          authorName: (user.displayName || 'Network Member').slice(0, MAX_LENGTHS.displayName),
          topic,
          body: clean,
          status: 'published',
          likesCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      setBody('');
      setStatusMessage('Community update published.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikePost = async (post: CommunityPost) => {
    if (!user) {
      onSignIn();
      return;
    }
    const alreadyLiked = Boolean(likedIds[post.id]);
    const likeRef = doc(db, `posts/${post.id}/likes`, user.uid);
    const postRef = doc(db, 'posts', post.id);
    try {
      const batch = writeBatch(db);
      if (alreadyLiked) {
        batch.delete(likeRef);
        batch.update(postRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
        await batch.commit();
        setLikedIds((prev) => ({ ...prev, [post.id]: false }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === post.id ? { ...p, likesCount: Math.max(0, p.likesCount - 1) } : p
          )
        );
      } else {
        batch.set(likeRef, {
          uid: user.uid,
          postId: post.id,
          createdAt: serverTimestamp(),
        });
        batch.update(postRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
        await batch.commit();
        setLikedIds((prev) => ({ ...prev, [post.id]: true }));
        setPosts((prev) =>
          prev.map((p) => (p.id === post.id ? { ...p, likesCount: p.likesCount + 1 } : p))
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `posts/${post.id}/likes/${user.uid}`);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteDoc(doc(db, 'posts', postId));
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
    }
  };

  const visiblePosts =
    topicFilter === 'All' ? posts : posts.filter((p) => p.topic === topicFilter);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Family Social</span>
          <span aria-hidden="true">·</span>
          <span>Creator &amp; Viewer Discussions</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Community Network</h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Share episode announcements, pitch guest interviews, or highlight local businesses on
          cfamilys.com.
        </p>
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => void handlePublishPost(e)}
        className="rounded-xl border border-[#232834] bg-[#131720] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquarePlus className="w-4 h-4 text-amber-400" />
            Post to Family Social
          </div>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value as PostTopic)}
            aria-label="Select post topic"
            className="rounded-lg border border-[#232834] bg-[#0B0D11] px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
          >
            {POST_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={MAX_LENGTHS.postBody}
          placeholder={
            user
              ? 'Share a creator update, production callout, or business spotlight...'
              : 'Sign in with Google to publish a community update...'
          }
          className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
        />

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500 tabular-nums">
            {body.length} / {MAX_LENGTHS.postBody}
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {user ? 'Publish Update' : 'Sign In to Post'}
          </button>
        </div>

        {statusMessage && <p className="text-xs text-amber-300">{statusMessage}</p>}
      </form>

      {/* Topic Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTopicFilter('All')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            topicFilter === 'All'
              ? 'bg-amber-500 text-slate-950 font-semibold'
              : 'bg-[#131720] border border-[#232834] text-slate-300 hover:text-white'
          }`}
        >
          All Topics
        </button>
        {POST_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopicFilter(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              topicFilter === t
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'bg-[#131720] border border-[#232834] text-slate-300 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-[#232834] bg-[#131720] p-5 h-28 animate-pulse"
            />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="rounded-xl border border-[#232834] bg-[#131720] p-10 text-center space-y-2">
          <h3 className="text-base font-semibold text-white">No community posts yet</h3>
          <p className="text-sm text-slate-400">
            Be the first creator or viewer to start a discussion in this topic.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border border-[#232834] bg-[#131720] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">{post.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                {(post.authorUid === user?.uid || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => void handleDeletePost(post.id)}
                    aria-label="Delete post"
                    className="p-1.5 rounded text-slate-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                {post.body}
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => void handleLikePost(post)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer tabular-nums ${
                    likedIds[post.id] ? 'text-amber-400' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${likedIds[post.id] ? 'fill-amber-400 text-amber-400' : ''}`}
                  />
                  {post.likesCount} likes
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
