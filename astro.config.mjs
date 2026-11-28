import { defineConfig } from 'astro/config';
import { createSanitizedMarkdownProcessor } from './src/lib/sanitize-markdown.mjs';

export default defineConfig({
  site: 'https://vibe-guild.moneytalkwithmalik.workers.dev',
  // Submissions are static bundles committed under apps/<slug>/ — note that is
  // a top-level folder, deliberately *not* public/. Anything under public/ is
  // copied into dist and would therefore be served from the Guild's own origin,
  // putting a second, same-origin copy of untrusted submissions exactly where
  // the separate apps origin exists to keep them out of.
  //
  // The hall itself builds to plain files and can be hosted anywhere for nothing.
  build: { format: 'directory' },
  server: { port: 4321 },
  // Submissions arrive as Markdown from external PRs. Keep Astro 7's native
  // Satteri processor while stripping raw HTML and unsafe URL schemes so
  // submitted Markdown cannot inject first-party <script> or event-handler XSS.
  markdown: {
    processor: createSanitizedMarkdownProcessor(),
  },
  // Emit a strict hash-based script-src CSP meta tag on every built page so
  // only first-party scripts compiled by Astro (plus the single Hall.astro
  // topbar IntersectionObserver inline script) can execute — never injected
  // inline scripts or event handlers — while allowing inline style attributes
  // used for layout custom properties (--aspect, --cols, --plates).
  security: {
    csp: {
      scriptDirective: {
        resources: ["'self'"],
        hashes: [
          // Hall.astro topbar resting-shadow IntersectionObserver (<script is:inline>)
          'sha256-5zVz1jVMUpXYIvpvzB/wQKofxe9tHeufymBHULgL0uI=',
        ],
      },
      styleDirective: {
        resources: [
          "'self'",
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
  // The floating toolbar sits over the bottom of the page; the hall is easier
  // to judge without it.
  devToolbar: { enabled: false },
});
