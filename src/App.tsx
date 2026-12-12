/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AdvertiseView } from './components/AdvertiseView';
import { CommunityView } from './components/CommunityView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { NetworkView } from './components/NetworkView';
import { OfflineIndicator } from './components/PWAInstall';
import { StudioView } from './components/StudioView';
import { VideoTheaterModal } from './components/VideoTheaterModal';
import { WatchView } from './components/WatchView';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  ActiveAd,
  MAX_LENGTHS,
  NavSection,
  NetworkDivision,
  STARTER_VIDEOS,
  VideoCategory,
  VideoProgram,
} from './types';

function NetworkApp() {
  const [activeSection, setActiveSection] = useState<NavSection>('watch');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [videos, setVideos] = useState<VideoProgram[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<VideoProgram | null>(null);

  const [activeAds, setActiveAds] = useState<ActiveAd[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  const ensureUserProfile = useCallback(async (signedUser: User) => {
    const publicRef = doc(db, 'users', signedUser.uid);
    const privateRef = doc(db, `users/${signedUser.uid}/private`, 'info');
    try {
      const existing = await getDoc(publicRef);
      if (!existing.exists()) {
        const batch = writeBatch(db);
        batch.set(publicRef, {
          uid: signedUser.uid,
          displayName: (signedUser.displayName || 'Network Member').slice(0, MAX_LENGTHS.displayName),
          photoURL: (signedUser.photoURL || '').slice(0, 500),
          bio: 'Member of Family House Hold Media Network.',
          role: 'member',
          followersCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(privateRef, {
          uid: signedUser.uid,
          email: (signedUser.email || '').slice(0, MAX_LENGTHS.contactEmail),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${signedUser.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
      if (current) {
        void ensureUserProfile(current);
      }
    });
    return unsub;
  }, [ensureUserProfile]);

  const fetchCatalog = useCallback(async () => {
    setLoadingVideos(true);
    try {
      const q = query(
        collection(db, 'videos'),
        where('status', '==', 'published'),
        limit(30)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        const now = new Date().toISOString();
        setVideos(
          STARTER_VIDEOS.map((item) => ({
            ...item,
            createdAt: now,
            updatedAt: now,
            isPreviewOnly: true,
          }))
        );
      } else {
        const mapped = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            description: String(data.description || ''),
            category: (data.category as VideoCategory) || 'Family Talk',
            division: (data.division as NetworkDivision) || 'Family Streaming',
            videoUrl: String(data.videoUrl || ''),
            thumbnailUrl: String(data.thumbnailUrl || ''),
            duration: String(data.duration || '10:00'),
            creatorUid: String(data.creatorUid || ''),
            creatorName: String(data.creatorName || 'Family House Hold Studio'),
            featured: Boolean(data.featured),
            status: (data.status as 'published' | 'draft') || 'published',
            likesCount: Number(data.likesCount || 0),
            viewsCount: Number(data.viewsCount || 0),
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
        setVideos(mapped);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'videos');
    } finally {
      setLoadingVideos(false);
    }
  }, []);

  const fetchAds = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'activeAds'),
        where('status', '==', 'active'),
        limit(12)
      );
      const snap = await getDocs(q);
      setActiveAds(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            businessName: String(data.businessName || ''),
            adProduct: String(data.adProduct || ''),
            placement: (data.placement as ActiveAd['placement']) || 'homepage_banner',
            headline: String(data.headline || ''),
            ctaLabel: String(data.ctaLabel || 'Visit Sponsor'),
            targetUrl: String(data.targetUrl || 'https://cfamilys.com'),
            status: (data.status as ActiveAd['status']) || 'active',
            createdAt:
              typeof data.createdAt?.toDate === 'function'
                ? data.createdAt.toDate().toISOString()
                : String(data.createdAt || ''),
            updatedAt:
              typeof data.updatedAt?.toDate === 'function'
                ? data.updatedAt.toDate().toISOString()
                : String(data.updatedAt || ''),
          };
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'activeAds');
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
    void fetchAds();
  }, [fetchCatalog, fetchAds]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in was cancelled or blocked by your browser popup settings.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleVideoCountsChanged = (videoId: string, deltaLikes: number) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId ? { ...v, likesCount: Math.max(0, v.likesCount + deltaLikes) } : v
      )
    );
  };

  const homepageAd = useMemo(
    () =>
      activeAds.find(
        (ad) => ad.placement === 'homepage_banner' || ad.placement === 'featured_sponsor'
      ) || null,
    [activeAds]
  );

  const prerollAd = useMemo(
    () =>
      activeAds.find((ad) => ad.placement === 'preroll_15s') || homepageAd,
    [activeAds, homepageAd]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D11] text-[#F8FAFC]">
      <Header
        activeSection={activeSection}
        onNavigate={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {authError && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center justify-between">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-amber-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'watch' && (
          <WatchView
            videos={videos}
            loadingVideos={loadingVideos}
            homepageAd={homepageAd}
            onSelectVideo={setSelectedVideo}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'network' && <NetworkView onNavigate={setActiveSection} />}

        {activeSection === 'community' && (
          <CommunityView user={user} onSignIn={() => void handleSignIn()} />
        )}

        {activeSection === 'advertise' && (
          <AdvertiseView user={user} onSignIn={() => void handleSignIn()} />
        )}

        {activeSection === 'studio' && (
          <StudioView
            user={user}
            videos={videos}
            activeAds={activeAds}
            onSignIn={() => void handleSignIn()}
            onRefreshCatalog={fetchCatalog}
            onRefreshAds={fetchAds}
          />
        )}
      </main>

      <Footer onNavigate={setActiveSection} />

      {selectedVideo && (
        <VideoTheaterModal
          video={selectedVideo}
          user={user}
          activePrerollAd={prerollAd}
          onClose={() => setSelectedVideo(null)}
          onSignIn={() => void handleSignIn()}
          onNavigate={setActiveSection}
          onVideoCountsChanged={handleVideoCountsChanged}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NetworkApp />
    </ErrorBoundary>
  );
}
