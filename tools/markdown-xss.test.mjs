import assert from 'node:assert/strict';
import test from 'node:test';
import { createSanitizedMarkdownProcessor } from '../src/lib/sanitize-markdown.mjs';

async function renderMarkdown(source) {
  const renderer = await createSanitizedMarkdownProcessor().createRenderer({});
  const { code } = await renderer.render(source);
  return code;
}

test('strips raw <script>, event-handler <img>, <svg>, and <iframe> tags from Markdown', async () => {
  const html = await renderMarkdown([
    '# Safe Heading',
    '',
    '<script>alert(1)</script>',
    '',
    '<img src="x" onerror="alert(2)">',
    '',
    '<svg onload="alert(3)"></svg>',
    '',
    '<iframe src="https://evil.example"></iframe>',
    '',
    'Normal **bold** prose.',
  ].join('\n'));

  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /onerror/i);
  assert.doesNotMatch(html, /onload/i);
  assert.doesNotMatch(html, /<svg/i);
  assert.doesNotMatch(html, /<iframe/i);
  assert.match(html, /<h1[^>]*>Safe Heading<\/h1>/);
  assert.match(html, /<strong>bold<\/strong>/);
});

test('neutralizes javascript:, vbscript:, and data: links and images while preserving safe URLs', async () => {
  const html = await renderMarkdown([
    '[inline](javascript:alert(1))',
    '[ref][bad]',
    '[spaced](java&#x09;script:alert(2))',
    '[data](data:text/html,<script>alert(3)</script>)',
    '![badimg](javascript:alert(4))',
    '[good](https://example.com/path)',
    '[rel](/projects/veridia)',
    '',
    '[bad]: vbscript:msgbox(1)',
  ].join('\n\n'));

  assert.doesNotMatch(html, /javascript:/i);
  assert.doesNotMatch(html, /vbscript:/i);
  assert.doesNotMatch(html, /data:text\/html/i);
  assert.match(html, /href="https:\/\/example\.com\/path"/);
  assert.match(html, /href="\/projects\/veridia"/);
});
