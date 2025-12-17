<!-- .github/copilot-instructions.md - Guidance for AI coding agents -->
# Copilot instructions — hudimakes

Keep suggestions small, focused, and aligned with this repo's conventions. When making changes, prefer minimal, surgical edits and include tests only if the project already contains tests.

- Project type: Next.js (app directory), TypeScript. Main app lives in the `app/` directory.
- Build / dev commands: use `bun run dev`, `bun run build`, `bun run start`, and `bun run lint` as defined in `package.json`.

Key files to inspect before editing:

- [app/layout.tsx](app/layout.tsx#L1) — root layout, font setup using `next/font` and global CSS import.
- [app/page.tsx](app/page.tsx#L1) — the primary landing page and a good example of component layout and Tailwind usage.
- [postcss.config.mjs](postcss.config.mjs#L1) — shows Tailwind integration via `@tailwindcss/postcss`.
- [eslint.config.mjs](eslint.config.mjs#L1) — custom ESLint composition (uses `eslint-config-next` helpers).
- [tsconfig.json](tsconfig.json#L1) — TypeScript settings and path alias `@/*` → `./*`.

Architecture & conventions (what matters):

- This is an app-directory Next.js project (Next 16+). Prefer server components where reasonable and follow the existing functional component style.
- Styling uses TailwindCSS (v4) and a global `globals.css` imported from `app/layout.tsx`.
- Fonts are loaded via `next/font` (see Geist usage in `app/layout.tsx`) — avoid adding external font-loading libraries.
- Images live in `public/` and are referenced via `next/image` (see `app/page.tsx`).

3D & animation guidance:

- React Three Fiber (R3F) components must be client components (`"use client"`).
- Prefer `.glb` assets stored under `public/models` and load them lazily when possible.
- Respect `prefers-reduced-motion` and provide a non-3D fallback for low-motion users.
- Keep 3D effects confined to the hero/feature area unless otherwise requested.

Developer workflows (explicit):

- Install deps: `bun install` (keep `bun.lock` updated).
- Start dev server: `bun run dev` (port 3000).
- Build: `bun run build` then `bun run start` to run the production build locally.
- Lint: run `bun run lint` (project uses ESLint; configuration is in `eslint.config.mjs`).

PR and change guidance for AI agents:

- Prefer small PRs that change one concern (UI, layout, build config) at a time.
- Match existing TypeScript strictness; new files should enable `strict`-compatible types.
- For visual changes, update only the CSS/Tailwind classes in-place and avoid introducing a new design system unless explicitly requested.
- When updating imports, respect the `@/*` path alias from `tsconfig.json`.

Examples to reference in suggestions:

- Add a new page: mirror the structure of `app/page.tsx` and export a default React component.
- Modify global styles: edit `app/globals.css` and verify layout via `app/layout.tsx`.

What not to do:

- Do not change major framework versions or add new global tooling without the maintainer's approval (e.g., swapping Next versions, adding non-trivial runtime dependencies).
- Avoid introducing runtime environment assumptions (no server-only code in client components).

If uncertain, ask the maintainer which direction to take and provide 2–3 alternative implementations with pros/cons.

-- End of file
