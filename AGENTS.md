<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->



- AI help is a dedicated browser-only route using deterministic retrieval from the cached app bundle; remote ask/auto-answer endpoints return 410 and dashboard sweeps are retired to prevent key-based work.
- Estate listings and comments use separate RLS-protected tables; linked inquiries remain available for manual Admin replies but remote AI answering is retired. Railway inbox queries exclude linked estate inquiries.
- Phone estate submissions write directly to the database; private guest history uses a random receipt secret whose hash is stored on rows and verified by a narrowly scoped RPC, never a public device ID. Browser copies are offline caches only.
- Estate conversation access and sending are verified in database RPCs against listing/inquiry receipt hashes (legacy hashless rows may use authenticated ownership); messages are append-only and Admin-readable to preserve private two-phone communication and monitoring.
- Estate mobile submissions use a shared validated field whitelist and derive a listing title with neutral legacy defaults; this prevents retired cached inputs from leaking into new listings while preserving existing records.
- Android/Capacitor builds call API routes via PUBLISHED_ORIGIN in src/lib/app-origin.ts; web uses same-origin so the app never depends on a hardcoded host.
- Travel guide posts and threaded comments use public guest insert/read policies, database-enforced field validation and admin-only moderation; offline viewed-record archives are read caches, never permission evidence.
- Travel advertisement editing uses a dedicated Admin dialog and the shared travel validation/field whitelist; RLS remains the authority for edits and deletes.
- Admin CSV imports use a shared field whitelist and validation before a single atomic RLS-protected insert; stable generated IDs and conflict-ignore retries prevent accidental replay from overwriting records.
- Route-news heading controls reuse the shared sections editor; the app and Admin tab read its saved label, and read failures are surfaced rather than disguised as an empty news list.
- Central section rules filter retired sections even from offline caches; notification read receipts are device-local dismissals and never delete shared Admin records.
- Live-board daily windows use a shared Myanmar-time rule, including overnight windows, so phone timezone settings cannot shift announcements.
- Shopping uses dedicated public post/comment tables, a private photo bucket with signed display URLs, and receipt-hash RPCs for guest conversations; Admin edits/deletes are enforced by RLS and private identities never enter public post rows.
- `npm run build` stays the hosted TanStack build so the published web app keeps its API routes; `npm run build:static` produces the standalone Capacitor SPA (browser-only static route tree, dist/index.html) so Android never bundles server handlers or secrets.
- Guest offline writes (Public Voice, Shopping, phone numbers, travel guide, real estate) go through the IndexedDB outbox (src/lib/outbox.ts), sent oldest-first by one root-mounted sync with client-generated row IDs and reused photo paths so retries never duplicate; server rejections are dropped with a notice, never retried forever.
- Home headings that open content (DEMU, real estate, travel, Voice, Shopping, phones, lottery, AI) are separate routes registered in both the file route tree and src/static-router.tsx, framed by SubPage so every exit returns home. Sub-page exits use history back (or a replace-navigate to "/") and the opening screen plays once per app launch, so returning home never replays it; the Android hardware back listener is loaded dynamically and is a no-op on web.
- Phone numbers use a public guest-insert/read table with client-generated IDs (sent through the shared outbox) and Admin-only edit/delete via RLS; numbers are normalized to Latin digits by shared rules so tap-to-call links always dial.
- Lottery results are one Admin-only text row (database 20000-character cap) parsed on the phone by shared rules in src/lib/lottery-rules.ts, so ticket checks work offline from the cached text.
- tsconfig keeps the imported app's strictness level (no noUncheckedIndexedAccess/exactOptionalPropertyTypes/noPropertyAccessFromIndexSignature/noImplicitReturns/noImplicitOverride) because the migrated code was written and tested under it.
- Database migrations live in drizzle/migrations as applied byte-for-byte from the imported project; schema changes go through Lovable's migration tool only.

- Long-distance bus lines replace the retired real-estate app page/Admin tab (estate tables kept read-only in the database); bus posts use public read, receipt-hash RPCs for publishing and private chats, and Admin-only edit/delete via RLS, mirroring Public Voice.
- Notification schedules (one-time or daily window, Myanmar time) are decided on the phone by src/lib/notification-rules.ts; their photos/sounds are pre-saved in the browser Cache API before their time, and a due unread notice opens itself, so scheduled notices appear and play without internet.
- All app sound/photo files (notifications, live-board sounds, audio list) go through src/lib/media-cache.ts: prefetched into the Cache API on load and on reconnect, then played from the saved copy, so audio works offline.
- The guest-page message bar + MP3 list is one Admin-only singleton row (database caps text length and file count) rendered by a shared PageBanner on each listed guest page; it is cached for offline display, its sounds go through media-cache, and they play only on user tap.
