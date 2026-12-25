# TIVRAA Native Android Owner App

This is a React Native / Expo Android application (not a website wrapper, Chrome Custom Tab, or TWA). It has native screens and uses the existing TIVRAA Supabase project.

## Included
- Native email/password login with persistent session.
- Overview, Orders, Fulfilment, Inventory, Customers, Finance and Analytics screens.
- Calls the existing `owner-app-api` Edge Function using the signed-in user's Supabase session.
- Manual fulfilment update, Shiprocket sync, stock adjustment and expense actions.

## Security
- Only the Supabase publishable key is included in the client.
- Never put the Supabase service-role/secret key, Shiprocket credentials, or Razorpay secrets in this app.
- The Edge Function must verify the JWT and authorize the user against `public.tivra_admins`.

## Build an installable APK in the cloud
1. Create/sign in to an Expo account at https://expo.dev/ from your phone.
2. Open this project in a GitHub repository (upload/extract the ZIP using GitHub mobile/web).
3. In a cloud terminal that supports Node.js, run:
   ```bash
   npm install
   npx eas-cli login
   npx eas-cli init
   ```
   During `eas init`, use the project `tivraa-owner`; copy the generated EAS project ID into `app.json` replacing `REPLACE_WITH_EAS_PROJECT_ID`.
4. Build:
   ```bash
   npx eas-cli build --platform android --profile preview
   ```
5. Expo will provide an APK download link. Download and install it on the Android phone.

A cloud build requires an Expo account and one-time project linking. This source ZIP is not itself an APK.

## Backend prerequisite
The current deployed `owner-app-api` is returning HTTP 403 for the logged-in owner. The native app cannot display business data until that authorization failure is fixed. Check the latest Edge Function log's `ADMIN LOOKUP ERROR` / `ADMIN NOT FOUND FOR` diagnostic and ensure the authenticated Supabase user UUID matches a row in `public.tivra_admins`. Do not disable authorization or expose a service-role key.

## Product listing integration status

The Inventory screen includes an Add New Product form. It submits the `create_product` action to the existing `owner-app-api` Edge Function with: `name`, `sku`, `price`, `description`, `image_url`, `stock_on_hand`, `low_stock_threshold`, `unit_cost`, and `is_active`.

IMPORTANT: The previously supplied Edge Function implementation did not include a `create_product` action. Product creation will return an unsupported-action error until `owner-app-api` is updated to validate the admin, insert into the actual `products` schema, and handle the product image storage policy. The image field currently accepts an image URL; direct gallery upload is not implemented yet. Do not expose the Supabase service-role key in the app.


## Admin feature screens added in this update
- Reviews queue reads `reviews` and supports approve/reject-delete using the existing website admin table fields.
- Warranty queue reads `warranty_claims` and displays available claim details. Approval controls are not enabled because the supplied website admin source does not define a warranty approval workflow/status schema.
- Branding uses the TIVRAA logo asset from the supplied website ZIP.
- Analytics range selector is present; deployed owner-app-api currently returns only the latest 90 days of analytics events. A one-year range needs a backend query change.
- Product creation form remains UI-only until `create_product` is implemented in the deployed Edge Function.
