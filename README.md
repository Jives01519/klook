# Klook Hotels

A responsive hotel discovery experience built with React, TypeScript, and Vite. The public hotel landing page uses local sample listings and does not require Supabase credentials. Hotel availability and booking are not connected to a live inventory service yet.

## Development

```sh
npm install
npm run dev
```

The public hotel page uses mock hotel listings and does not require Supabase credentials. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in a root `.env` file to enable existing account and platform features. `VITE_SUPER_ADMIN_EMAIL` defaults to `klook@admin.com` and can be set explicitly in `.env`.

## Checks

```sh
npm test
npm run build
```
