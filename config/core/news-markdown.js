import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let parser;
// Lazy construction lets content/store unit tests run independently of the renderer.
export function renderNewsMarkdown(source) {
  if(typeof source !== 'string' || source.length > 100000) throw new Error('News Markdown must be text, up to 100,000 characters.');
  if (!parser) {
    const MarkdownIt = require('markdown-it');
    parser = new MarkdownIt({html:false, linkify:false, typographer:false});
    parser.disable('image'); // images must use the responsive featured-image field
    const standard = parser.validateLink.bind(parser);
    parser.validateLink = href => standard(href) && (/^https:\/\//i.test(href) || /^\/(?![\/\\])/.test(href) || href.startsWith('#')) && !/[\\\u0000-\u001f\u007f]/.test(href);
    parser.core.ruler.push('article_heading_levels', state => {
      for(const token of state.tokens) if(token.type==='heading_open'||token.type==='heading_close') token.tag='h'+Math.min(6,Number(token.tag.slice(1))+1);
    });
  }
  return parser.render(source);
}
