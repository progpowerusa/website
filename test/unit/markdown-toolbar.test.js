import test from 'node:test';
import assert from 'node:assert/strict';
import {formatMarkdown,validLink} from '../../tools/editor/markdown-toolbar.js';
test('inline toolbar wraps selection and toggles existing formatting',()=>{
  const b=formatMarkdown('A band',2,6,'bold');assert.equal(b.text,'A **band**');assert.equal(b.text.slice(b.start,b.end),'band');
  assert.equal(formatMarkdown(b.text,b.start,b.end,'bold').text,'A band');
  assert.equal(formatMarkdown('Hello',5,5,'italic').text,'Hello*text*');
  assert.equal(formatMarkdown('One',0,3,'strike').text,'~~One~~');
});
test('line commands preserve surrounding text and support multiple lines',()=>{
  const t='Intro\nOne\nTwo\nOutro';const b=formatMarkdown(t,6,13,'number');assert.equal(b.text,'Intro\n1. One\n2. Two\nOutro');assert.equal(formatMarkdown(b.text,b.start,b.end,'number').text,t);
  assert.equal(formatMarkdown('## Heading',3,10,'h1').text,'# Heading');
  assert.equal(formatMarkdown('One\nTwo',0,4,'bullet').text,'- One\nTwo');
  assert.equal(formatMarkdown('\nTwo',0,0,'quote').text,'> text\nTwo');
});
test('links use safe destinations and preserve selection',()=>{
  for(const u of ['https://example.com/a','/2027/lineup/','#anchor'])assert.equal(validLink(u),true);
  for(const u of ['javascript:alert(1)','//example.com','http://example.com','https://user@example.com','https://example.com/a b','https://example.com/a(b)'])assert.equal(validLink(u),false);
  const l=formatMarkdown('Visit',0,5,'link','/2027/');assert.equal(l.text,'[Visit](/2027/)');assert.equal(l.text.slice(l.start,l.end),'Visit');
  assert.throws(()=>formatMarkdown('Visit',0,5,'link','javascript:alert(1)'),/HTTPS/);
});
test('horizontal rule uses blank lines without deleting selected text',()=>{assert.equal(formatMarkdown('OneTwo',3,3,'rule').text,'One\n\n---\n\nTwo');assert.equal(formatMarkdown('OneTwo',0,3,'rule').text,'One\n\n---\n\nTwo');});
