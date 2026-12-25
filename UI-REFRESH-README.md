# TIVRAA Native App UI Refresh

This refresh changes the Android display name to **TIVRAA** and applies a restrained mint/off-white/emerald visual polish to the existing React Native screens.

## Important: preserve your already-linked EAS project
The source ZIP you supplied contains `REPLACE_WITH_EAS_PROJECT_ID` in `app.json`.
Your Codespaces project already has a real EAS project ID. Do **not** overwrite that existing `app.json` wholesale.

In your existing Codespaces project:
1. Replace `App.js` with this ZIP's `App.js`.
2. In your existing `app.json`, change only:
   `expo.name` to `TIVRAA`
3. Keep your existing `expo.extra.eas.projectId`, `expo.slug`, `expo.android.package` (`in.tivraa.owner`), `eas.json`, and lockfiles unchanged.
4. Verify with `npx expo config --type public` before building.

## Scope and limitations
- Existing Supabase URL/key, API calls, screen data flows, and action handlers are retained.
- This is a UI polish of the supplied source, not a backend feature expansion.
- Product creation, invoice PDF availability, warranty approval workflow, and analytics range filtering still depend on backend support; this refresh does not claim to add those capabilities.
