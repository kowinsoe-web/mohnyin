# Offline sounds
- [x] Admin page message bar accepts MP3 and other sound files (WAV, M4A…) even when the phone gives no file type; shows the reason when a file is refused (Admin MP3+WAV upload verified; test files removed).
- [x] Notices and board sounds saved on the phone before their time; when a notice's time arrives the app opens it automatically and plays its sound, even without internet (offline auto-open + saved-sound playback verified; test notice removed).
- [x] Announcement board, notification and audio-list sounds saved on the phone and played without internet (offline board sound verified in browser; real Android device not checked).
# DEMU page, headings and offline posting
- [x] DEMU ရထားခရီးစဥ် tap button on home → own page → back to home (verified in browser).
- [x] Admin headings list now has DEMU, real estate, travel, route news, Voice, Shopping, phone numbers, lottery, AI with rename/show-hide/up-down (rows added; Admin screen not opened — no admin sign-in yet).
- [x] Real estate and travel open as their own pages and return home; their posts, comments and questions written offline upload when internet returns (offline travel post → auto upload verified; test row removed).
# Move into this project
- [x] App, pages, Android project and database structure moved; Lovable Cloud on; pages load and read data; phone-number save verified.
- [ ] Bring existing records (timetable edits, posts, listings, phone numbers…) — waiting on table exports from the user.
- [ ] Admin first sign-in at /admin — waiting on the admin to sign in and confirm the email.
- [ ] Re-upload old photos/media — no file export supplied.
- [ ] Publish, then point the Android app at the new address and rebuild — waiting on publish.
# Offline AI help
- [ ] Add ordered home AI heading, dedicated page and home exit; answer only from cached app records, no provider/key calls; retain Admin knowledge edit/delete and verify offline question flow.
# Lottery check
- [x] ထီတိုက်ရန် page: Admin enters up to 20000 characters of prizes + ticket numbers, users search a number offline and see win/lose, back to home; Admin tab edit/delete; heading show/hide + up/down (search, offline search, back, Admin save/delete and heading move verified; test data removed).
# Phone numbers
- [x] Phone numbers page: guests save name + number, coloured numbered list, tap to call, back to home, offline view/save; Admin tab edit/delete; heading show/hide + up/down (guest save, Admin edit/delete, heading move verified; test row removed; offline save not live-tested).
# Headings, back navigation and offline Voice/Shopping
- [x] Admin headings: Real estate, Travel guide, Route news, Public Voice, Shopping get rename, show/hide and up/down; AI news show/hide only (order tests pass).
- [x] Admin sign-in for Winsoebagan11@gmail.com on first sign-in (test passes); live sign-in not verified.
- [x] Leaving Public Voice/Shopping returns to the home page without the opening screen; Android phone back button goes home (verified in browser; Android device not verified).
- [x] Public Voice and Shopping keep viewed posts/comments/inbox and Shopping photos on the phone; posts, comments and messages written offline upload automatically when internet returns (Voice offline post → auto upload verified; test post removed).
# One-tap AI answer requests
- [x] Configure npm run build as the Capacitor static SPA export with dist/index.html; retain build:web, exclude API handlers from the client tree, and verify build command/routing tests (62 passed; automatic build OK). Android packaging/output inspection remains unverified.
- [x] Add Shopping page, guest photo posts (500-character descriptions), public comments, private two-phone conversations and Admin edit/delete; live guest upload/comment, two-phone replies, third-phone privacy, Admin edit/public readback and deletion verified; test records removed; seven tests passed.
- [x] Add the supplied live-board announcements and daily display times; verified Admin times and App live readback.
- [x] Enable Admin editing and deletion of user-submitted travel advertisements; verified live guest submission, Admin edit, public readback, deletion and public disappearance; test rows removed.
- [ ] Fix route-news app visibility and verify Admin section rename/delete controls.
- [ ] Remove news/posts and arrival-report headings from app and Admin; keep notifications in the bell only, dismiss viewed notifications, and retain Admin notification edit/delete.
- [ ] Add Admin CSV import for legacy posts, announcements, estate listings and travel guides with mapping, validation and live readback.
- [ ] Verify travel guide guest comments and offline readback; guest advertisement submission and two-column browsing are implemented.
- [x] Add Admin travel guide management and section visibility/title/delete controls; live guest advertisement editing/deletion verified.
- [x] Allow estate submissions without GPS; six rule tests and mobile submission flow passed (database write intercepted).
- [x] Simplify phone estate submission to six fields and GPS location; verified the 1000-character limit, live guest submission and readback after reload on mobile; removed test listing.
- [x] Add private estate conversations for the listing phone and inquiring phone, with Admin monitoring; verified live database isolation and two-phone/Admin UI replies.
- [x] Add phone-app estate browsing, listing submission and inquiry/answer history connected to Admin.
- [x] Verify guest submission, Admin moderation/reply, read-state persistence and offline cached answer readback.
- [x] Replace Admin Posts with Real Estate Manager: listings, inquiries, comments and summary counts.
- [x] Connect estate inquiries to shared one-tap AI queue and 30-minute dashboard timer.
- [x] Verify permissions, moderation and replies in the authenticated dashboard.
- [x] Persist explicit requests and automatically resume after busy/cooldown.
- [x] Show queued state without asking Admin to tap again.
- [x] Test six queue rules and authenticated one-tap busy-state persistence; remove test rows.
- [ ] Verify a completed live AI answer after the shared AI lease becomes free; live estate test retained its one-tap request but was blocked by the existing shared AI lease.# Long-distance bus lines (replaces real estate in app and Admin)
- [x] 🚌 Bus line page: guests post station, departure time, phone, Viber, 500-character text; 3-across cards; comments; private poster↔viewer chat; offline view/post/comment/chat; back to home (two-phone chat, comment and home exit verified; test post removed).
- [x] Admin tab edit/delete posts and comments, read chats; heading rename/show/hide/move via ခေါင်းစဉ်များ. Live Admin edit/delete not verified (no Admin session).
# Notifications with sound and daily times
- [x] Admin notice: text, photo, sound file, start day/time, end time, daily-until-deleted switch; edit/delete. App: sound auto-plays on open, viewed notice disappears (daily one returns next day), shows and plays offline (daily window, auto-play, viewed-removal and offline playback verified in browser; test rows removed). Admin form not opened live (no Admin session).
