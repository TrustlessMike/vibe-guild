import { satteri } from '@astrojs/markdown-satteri';

const SAFE_URL_SCHEME = /^(?:https?|mailto):/i;

/**
 * Allows relative paths/fragments and explicit https:/http:/mailto: URLs,
 * rejecting javascript:, data:, vbscript:, and control-char-smuggled schemes.
 */
export function isSafeMarkdownUrl(raw) {
  if (typeof raw !== 'string') return false;
  const cleaned = raw.replace(/[\u0000-\u0020\u007f]+/g, '');
  if (!cleaned) return false;
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx === -1) return true;
  const firstDelim = cleaned.search(/[/?#]/);
  if (firstDelim !== -1 && firstDelim < colonIdx) return true;
  return SAFE_URL_SCHEME.test(cleaned);
}

/**
 * Native Astro 7 Satteri Markdown processor hardened against submitted-Markdown
 * XSS without adding extra dependencies or leaving the default pipeline.
 *
 * Strips all raw HTML nodes in both MDAST and HAST (preventing <script>,
 * <img onerror=...>, <svg onload=...>, <style>, <iframe>, etc.) and blocks
 * unsafe URL schemes on links, definitions, and images.
 */
export function createSanitizedMarkdownProcessor() {
  return satteri({
    mdastPlugins: [
      {
        name: 'vibe-guild-sanitize-mdast',
        html(node, ctx) {
          ctx.removeNode(node);
        },
        link(node, ctx) {
          if (node.url && !isSafeMarkdownUrl(node.url)) {
            ctx.setProperty(node, 'url', '#');
          }
        },
        definition(node, ctx) {
          if (node.url && !isSafeMarkdownUrl(node.url)) {
            ctx.setProperty(node, 'url', '#');
          }
        },
        image(node, ctx) {
          if (node.url && !isSafeMarkdownUrl(node.url)) {
            ctx.removeNode(node);
          }
        },
      },
    ],
    hastPlugins: [
      {
        name: 'vibe-guild-sanitize-hast',
        raw(node, ctx) {
          ctx.removeNode(node);
        },
        element: [
          {
            filter: ['script', 'iframe', 'object', 'embed', 'style', 'svg', 'math'],
            visit(node, ctx) {
              ctx.removeNode(node);
            },
          },
          {
            filter: ['a'],
            visit(node, ctx) {
              const href = node.properties?.href;
              if (typeof href === 'string' && !isSafeMarkdownUrl(href)) {
                ctx.setProperty(node, 'href', '#');
              }
            },
          },
          {
            filter: ['img'],
            visit(node, ctx) {
              const src = node.properties?.src;
              if (typeof src === 'string' && !isSafeMarkdownUrl(src)) {
                ctx.removeNode(node);
              }
            },
          },
        ],
      },
    ],
  });
}
