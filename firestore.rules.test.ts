/**
 * Security Rule Contract Verification Suite for cfamilys.com
 * Mirrors the 12 adversarial payloads defined in security_spec.md.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-assigned admin role on user registration',
    targetPath: '/users/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing admin email',
    targetPath: '/activeAds/ad_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow field injection on video create',
    targetPath: '/videos/vid_shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-user read on private PII document',
    targetPath: '/users/victim_uid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unauthorized list query on advertiser inquiries',
    targetPath: '/adInquiries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path variable ID poisoning',
    targetPath: '/videos/invalid.id$123',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized comment payload > 500 chars',
    targetPath: '/videos/vid_1/comments/c_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Author UID spoofing on community post',
    targetPath: '/posts/post_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged createdAt timestamp',
    targetPath: '/videos/vid_time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Arbitrary likesCount inflation without atomic like doc',
    targetPath: '/videos/vid_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-admin write to public activeAds',
    targetPath: '/activeAds/ad_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Non-admin list of draft videos',
    targetPath: '/videos',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
