export type NavSection = 'watch' | 'network' | 'community' | 'advertise' | 'studio';

export type VideoCategory =
  | 'Family Movies'
  | 'Family Talk'
  | 'Family News'
  | 'Family Sports'
  | 'Family Living'
  | 'Family Business Network';

export type NetworkDivision =
  | 'Family Streaming'
  | 'Family TV Network'
  | 'Family Social'
  | 'Family News & Media'
  | 'Family Advertising';

export type PostTopic =
  | 'General'
  | 'Creator Spotlight'
  | 'Production'
  | 'Local Business'
  | 'Community';

export type AdPlacement =
  | 'homepage_banner'
  | 'category_banner'
  | 'preroll_15s'
  | 'featured_sponsor';

export interface PublicUser {
  uid: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  role: 'member' | 'creator' | 'admin';
  followersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VideoProgram {
  id: string;
  title: string;
  description: string;
  category: VideoCategory;
  division: NetworkDivision;
  videoUrl: string;
  thumbnailUrl: string;
  duration: string;
  creatorUid: string;
  creatorName: string;
  featured: boolean;
  status: 'published' | 'draft';
  likesCount: number;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
  isPreviewOnly?: boolean;
}

export interface VideoComment {
  id: string;
  videoId: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorUid: string;
  authorName: string;
  topic: PostTopic;
  body: string;
  status: 'published' | 'archived';
  likesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdInquiry {
  id: string;
  ownerUid: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  adProduct: string;
  monthlyBudget: number;
  headline: string;
  targetUrl: string;
  notes?: string;
  status: 'pending' | 'approved' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface ActiveAd {
  id: string;
  businessName: string;
  adProduct: string;
  placement: AdPlacement;
  headline: string;
  ctaLabel: string;
  targetUrl: string;
  status: 'active' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export const ADMIN_EMAIL = 'croute4ai@gmail.com';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const MAX_LENGTHS = {
  displayName: 80,
  bio: 280,
  videoTitle: 140,
  videoDescription: 1200,
  videoUrl: 600,
  thumbnailUrl: 600,
  duration: 20,
  commentText: 500,
  postBody: 800,
  businessName: 120,
  contactName: 80,
  contactEmail: 160,
  adHeadline: 140,
  targetUrl: 300,
  adNotes: 600,
  ctaLabel: 40,
} as const;

export const CATEGORIES: VideoCategory[] = [
  'Family Talk',
  'Family Living',
  'Family Business Network',
  'Family Movies',
  'Family News',
  'Family Sports',
];

export const DIVISIONS: { name: NetworkDivision; summary: string; index: string }[] = [
  {
    index: '01.',
    name: 'Family Streaming',
    summary: 'Independent movies, short films, series, and licensed documentaries.',
  },
  {
    index: '02.',
    name: 'Family TV Network',
    summary: 'Original programming, founder interviews, and scheduled broadcasts.',
  },
  {
    index: '03.',
    name: 'Family Social',
    summary: 'Creator profiles, viewer discussions, follows, and community feeds.',
  },
  {
    index: '04.',
    name: 'Family News & Media',
    summary: 'Neighborhood reporting, lifestyle features, and local sports coverage.',
  },
  {
    index: '05.',
    name: 'Family Advertising',
    summary: 'Direct video commercials, homepage banners, and business spotlights.',
  },
];

export const POST_TOPICS: PostTopic[] = [
  'General',
  'Creator Spotlight',
  'Production',
  'Local Business',
  'Community',
];

export interface AdProductSpec {
  id: string;
  name: string;
  priceLabel: string;
  monthlyValue: number;
  placement: AdPlacement;
  description: string;
  defaultTargetQty: number;
}

export const AD_PRODUCTS: AdProductSpec[] = [
  {
    id: 'homepage_banner',
    name: 'Homepage Banner',
    priceLabel: '$100/mo',
    monthlyValue: 100,
    placement: 'homepage_banner',
    description: 'High-visibility widescreen sponsor banner below the primary broadcast hero.',
    defaultTargetQty: 5,
  },
  {
    id: 'category_banner',
    name: 'Category Page Banner',
    priceLabel: '$50/mo',
    monthlyValue: 50,
    placement: 'category_banner',
    description: 'Targeted placement across Family Talk, Living, Movies, News, or Business feeds.',
    defaultTargetQty: 0,
  },
  {
    id: 'preroll_15s',
    name: '15-Second Video Commercial',
    priceLabel: '$75/mo',
    monthlyValue: 75,
    placement: 'preroll_15s',
    description: 'Skippable pre-roll sponsor slate ahead of on-demand episodes.',
    defaultTargetQty: 0,
  },
  {
    id: 'preroll_30s',
    name: '30-Second Video Commercial',
    priceLabel: '$125/mo',
    monthlyValue: 125,
    placement: 'preroll_15s',
    description: 'Extended pre-roll commercial spot with direct campaign link.',
    defaultTargetQty: 8,
  },
  {
    id: 'sponsored_article',
    name: 'Sponsored Feature Story',
    priceLabel: '$100',
    monthlyValue: 100,
    placement: 'category_banner',
    description: 'Editorial spotlight published in Family News & Media with disclosure.',
    defaultTargetQty: 5,
  },
  {
    id: 'business_profile',
    name: 'Featured Business Profile',
    priceLabel: '$50/mo',
    monthlyValue: 50,
    placement: 'category_banner',
    description: 'Listed company showcase inside the Family Business Network directory.',
    defaultTargetQty: 5,
  },
  {
    id: 'sponsored_program',
    name: 'Sponsored Video Program',
    priceLabel: '$250+',
    monthlyValue: 250,
    placement: 'featured_sponsor',
    description: 'Dedicated episode or product demonstration produced for your brand.',
    defaultTargetQty: 3,
  },
  {
    id: 'featured_sponsor',
    name: 'Homepage Featured Sponsor',
    priceLabel: '$300/mo',
    monthlyValue: 300,
    placement: 'featured_sponsor',
    description: 'Network-wide top sponsor slot across homepage and theater views.',
    defaultTargetQty: 0,
  },
];

const BASE = import.meta.env.BASE_URL;

export const GENERATED_THUMBNAILS: { label: string; url: string }[] = [
  {
    label: 'Network Broadcast Studio',
    url: `${BASE}src/assets/images/hero_network_premiere_1797057121137.jpg`,
  },
  {
    label: 'Family Talk Studio',
    url: `${BASE}src/assets/images/cat_family_talk_1797057122050.jpg`,
  },
  {
    label: 'Independent Cinema Shoot',
    url: `${BASE}src/assets/images/cat_family_movies_1797057120352.jpg`,
  },
  {
    label: 'Family Living Kitchen',
    url: `${BASE}src/assets/images/cat_family_living_1797057120193.jpg`,
  },
  {
    label: 'Local Business Spotlight',
    url: `${BASE}src/assets/images/cat_business_network_1797057120587.jpg`,
  },
  {
    label: 'Community News & Sports',
    url: `${BASE}src/assets/images/cat_family_news_sports_1797057122468.jpg`,
  },
];

export const STARTER_VIDEOS: Omit<VideoProgram, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'prog_independent_studio_launch',
    title: 'Building an Independent Community Media Network From Zero',
    description:
      'Inside the launch of Family House Hold Media Network: how local creators, neighborhood businesses, and independent storytellers collaborate without studio gatekeepers.',
    category: 'Family Talk',
    division: 'Family TV Network',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnailUrl: `${BASE}src/assets/images/hero_network_premiere_1797057121137.jpg`,
    duration: '18:40',
    creatorUid: 'network_editorial',
    creatorName: 'Family House Hold Studio',
    featured: true,
    status: 'published',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'prog_founders_roundtable',
    title: 'Main Street Founders: Scaling Without Losing Your Soul',
    description:
      'Two independent founders sit down in the walnut studio to break down direct sponsorship sales, lean video production, and building loyal audiences.',
    category: 'Family Talk',
    division: 'Family TV Network',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnailUrl: `${BASE}src/assets/images/cat_family_talk_1797057122050.jpg`,
    duration: '26:15',
    creatorUid: 'studio_talk',
    creatorName: 'Marcus & Elena Vance',
    featured: false,
    status: 'published',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'prog_sunday_table_living',
    title: 'The Sunday Table: Budget-Friendly Whole-Food Dinners',
    description:
      'Practical kitchen prep, seasonal produce shopping, and family-friendly recipes filmed in natural morning light for busy households.',
    category: 'Family Living',
    division: 'Family Streaming',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumbnailUrl: `${BASE}src/assets/images/cat_family_living_1797057120193.jpg`,
    duration: '14:22',
    creatorUid: 'living_kitchen',
    creatorName: 'Claire Bennett',
    featured: false,
    status: 'published',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'prog_artisan_leather_spotlight',
    title: 'Crafted Locally: Inside Oakridge Leather Goods',
    description:
      'A Family Business Network commercial spotlight showing how small workshops use short-form documentary video to turn neighborhood foot traffic into national orders.',
    category: 'Family Business Network',
    division: 'Family Advertising',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    thumbnailUrl: `${BASE}src/assets/images/cat_business_network_1797057120587.jpg`,
    duration: '08:45',
    creatorUid: 'business_desk',
    creatorName: 'Family Business Desk',
    featured: false,
    status: 'published',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'prog_golden_hour_short_film',
    title: 'Block by Block: Independent Street Cinema Documentary',
    description:
      'A behind-the-lens short film profiling neighborhood filmmakers shooting dramatic narratives on modest budgets with natural golden-hour light.',
    category: 'Family Movies',
    division: 'Family Streaming',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    thumbnailUrl: `${BASE}src/assets/images/cat_family_movies_1797057120352.jpg`,
    duration: '32:10',
    creatorUid: 'cinema_collective',
    creatorName: 'Northside Cinema Collective',
    featured: false,
    status: 'published',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'prog_friday_night_track_report',
    title: 'Friday Trackside: High School Athletics & Community Pride',
    description:
      'Post-practice interviews with local coaches, student athletes, and community organizers keeping youth sports accessible.',
    category: 'Family Sports',
    division: 'Family News & Media',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    thumbnailUrl: `${BASE}src/assets/images/cat_family_news_sports_1797057122468.jpg`,
    duration: '11:05',
    creatorUid: 'news_sports_desk',
    creatorName: 'cfamilys Sports Desk',
    featured: false,
    status: 'published',
    likesCount: 0,
    viewsCount: 0,
  },
];

export const LEGAL_DOCUMENTS: { title: string; summary: string; points: string[] }[] = [
  {
    title: 'Terms of Service',
    summary: 'Governs viewer access, creator uploads, and commercial sponsorship on cfamilys.com.',
    points: [
      'Operated by Family House Hold Services Inc. (NAICS 516210 — Media Streaming Distribution Services, Social Networks, and Other Media Networks).',
      'Creators retain ownership of original uploads while granting cfamilys.com a non-exclusive license to stream and display approved ads alongside their content.',
      'Automated scraping, unauthorized redistribution of network streams, and impersonation are strictly prohibited.',
    ],
  },
  {
    title: 'Copyright & DMCA Policy',
    summary: 'Protects rights-holders before movies, sports, music, or third-party clips are published.',
    points: [
      'Only upload or embed content you own, produced, or hold documented distribution and monetization rights to broadcast.',
      'Publicly available videos on external sites are not automatically cleared for commercial redistribution.',
      'Rights holders may submit takedown notices directly to legal@cfamilys.com with specific URLs and ownership verification.',
    ],
  },
  {
    title: 'Privacy & PII Protection',
    summary: 'Separates public creator profiles from private account and advertiser contact records.',
    points: [
      'Google Sign-In authentication secures member and advertiser accounts without storing plaintext passwords.',
      'Email addresses and commercial inquiry contacts are stored in isolated private records accessible only to the owner and authorized network administrators.',
    ],
  },
  {
    title: 'Advertising Disclosure & Community Guidelines',
    summary: 'Clear separation between editorial programming and paid commercial placements.',
    points: [
      'All banner placements, sponsored articles, and pre-roll commercials are explicitly labeled "Sponsored" for viewer transparency.',
      'Community discussions and comments must remain constructive, family-accessible, and free of harassment or deceptive spam.',
    ],
  },
];
