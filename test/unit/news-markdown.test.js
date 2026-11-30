import test from 'node:test';
import assert from 'node:assert/strict';
import { renderNewsMarkdown } from '../../config/core/news-markdown.js';
test('Markdown renders rich content while preserving one page-level H1',()=>{const html=renderNewsMarkdown('# Heading\n\n**Bold** and *italic*.\n\n- Item\n\n[Website](https://example.com/)');assert.match(html,/<h2>Heading<\/h2>/);assert.match(html,/<strong>Bold<\/strong>/);assert.match(html,/<em>italic<\/em>/);assert.match(html,/<li>Item<\/li>/);assert.match(html,/href="https:\/\/example.com\/"/);assert.doesNotMatch(html,/<h1>/);});
test('Markdown escapes HTML, blocks unsafe links and does not generate inline images',()=>{const html=renderNewsMarkdown('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[x](javascript:alert(1))\n\n[x](//example.com/)\n\n![alt](https://example.com/image.jpg)');assert.doesNotMatch(html,/<script|<img|href="(?:javascript:|\/\/)/i);assert.match(html,/&lt;script&gt;/);});
