# Security Specification — Family House Hold Media Network (`cfamilys.com`)

## 1. Data Invariants
1. **No Self-Assigned Privileges**: A newly created `/users/{userId}` document must have `role == 'member'` and `followersCount == 0`. Users cannot elevate `role` on create or update.
2. **Strict PII Isolation**: Emails and advertiser contact details never appear in public `/users/{userId}` or `/activeAds/{adId}` documents. User emails live solely in `/users/{userId}/private/info` (owner/admin read-only) and advertiser inquiries live in `/adInquiries/{inquiryId}` (owner/admin read-only).
3. **Immutable Ownership & Timestamps**: `uid`, `creatorUid`, `authorUid`, `ownerUid`, and `createdAt` cannot be modified after creation. Every `create` requires `createdAt == request.time`, and every `update` requires `updatedAt == request.time`.
4. **Atomic Like Synchronization**: Creating or deleting `/videos/{videoId}/likes/{userId}` or `/posts/{postId}/likes/{userId}` must atomically increment or decrement the parent `likesCount` in the same Firestore batch (`getAfter`).
5. **Query Security Enforcement**: Public `allow list` operations on `/videos`, `/posts`, and `/activeAds` strictly filter `resource.data.status` (`'published'` or `'active'`), while `/adInquiries` strictly enforces `resource.data.ownerUid == request.auth.uid || isAdmin()`.
6. **Admin Verification**: Administrative actions (`isAdmin()`) require both `request.auth.token.email_verified == true` and verified admin identity (`croute4ai@gmail.com` or trusted `/admins/{uid}` document).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Signup**: `POST /users/{uid}` with `{ role: "admin" }`. -> **DENIED**.
2. **Email Spoofing Admin Bypass**: Request with `email: "croute4ai@gmail.com"` and `email_verified: false`. -> **DENIED**.
3. **Shadow Field Injection on Video Create**: `POST /videos/{id}` with extra undocumented field `isVerified: true`. -> **DENIED**.
4. **PII Leak Attempt on Private Info**: Non-owner `GET /users/{otherUid}/private/info`. -> **DENIED**.
5. **PII Scrape Attempt on Ad Inquiries**: Non-admin `LIST /adInquiries` without `ownerUid == auth.uid`. -> **DENIED**.
6. **ID Poisoning**: Creating `/videos/{id}` with a 300-character or invalid-character ID (`"../admin"`). -> **DENIED**.
7. **Denial-of-Wallet Oversized String**: Creating a comment with `text` > 500 characters. -> **DENIED**.
8. **Ownership Spoofing**: Creating `/posts/{id}` with `authorUid` set to another user's UID. -> **DENIED**.
9. **Timestamp Forgery**: Creating a video with backdated client timestamp `createdAt` instead of `request.time`. -> **DENIED**.
10. **Desynced Like Counter Manipulation**: Updating `/videos/{id}` `likesCount` directly by `+999` without creating a matching `/likes/{uid}` document. -> **DENIED**.
11. **Unauthorized Ad Activation**: Regular user writing directly to `/activeAds/{adId}`. -> **DENIED**.
12. **Draft Leak via List Query**: Non-admin `LIST /videos` attempting to read `status: "draft"` documents. -> **DENIED**.
