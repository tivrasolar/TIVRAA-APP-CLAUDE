# TIVRAA Final Professional UI Build

This archive is based on the user's supplied TIVRAA native app project.

## Included
- App display name set to **TIVRAA**.
- Existing Android package ID remains `in.tivraa.owner`.
- Existing Supabase client, authentication, Edge Function calls, and existing screen actions retained.
- Premium mint/off-white/emerald visual system.
- Animated revenue and order-activity bar charts on Overview and Analytics.
- Analytics range selector retained; charts aggregate the orders returned by the backend for the selected period.
- Website event history coverage is explicitly limited by the backend response (up to 90 days); this UI does not fabricate one-year event history.

## Apply safely in your already linked Codespaces project
1. Replace `App.js` with this archive's `App.js`.
2. Change only `expo.name` in your existing `app.json` to `TIVRAA`.
3. Keep your real existing `expo.extra.eas.projectId`, `expo.slug`, `expo.android.package`, `eas.json`, `package.json`, and lockfiles.
4. Run `npx expo config --type public` and check the name, package, and project ID before building.

No website files or Supabase schema were changed. This UI update does not add backend functionality that the current Edge Function/schema does not provide (e.g. guaranteed product creation, invoice PDF generation, warranty approval workflow, or complete 1-year analytics).
