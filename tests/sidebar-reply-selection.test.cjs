const test = require('node:test');
const assert = require('node:assert/strict');
global.ZoteroCodexModules = { Protocol: require('../content/protocol.js'), CodexClient: {}, Markdown: {} };
require('../content/localization.js');
require('../content/sidebar.js');
const { SidebarView } = global.ZoteroCodexModules.Sidebar;
function fixture() {
  const content = { isConnected: true, contains: n => n?.owner === content };
  const article = { querySelector: () => content };
  const node = { owner: content, parentElement: { closest: s => s === '.zcs-message.zcs-assistant' ? article : null } };
  let selection = { isCollapsed: false, anchorNode: node, focusNode: node, toString: () => 'first line\nsecond line' };
  const input = { value: 'Existing draft', focus() { this.focused = true; }, setSelectionRange(a,b) { this.range = [a,b]; } };
  const button = { hidden: true };
  const view = { threadID: 'thread-a', contextEpoch: 3, doc: { getSelection: () => selection }, elements: { transcript: { contains: a => a === article }, quoteSelectionButton: button, input }, resizeComposer() { this.resized = true; }, updateComposerState() { this.updated = true; }, captureReplySelection: SidebarView.prototype.captureReplySelection };
  return { view, content, article, node, button, input, setSelection: s => selection = s };
}
test('selection in one assistant answer is quoted without losing the draft', () => {
 const {view,button,input}=fixture(); SidebarView.prototype.captureReplySelection.call(view); assert.equal(button.hidden,false); SidebarView.prototype.quoteReplySelection.call(view); assert.equal(input.value,'Existing draft\n\n> first line\n> second line\n\n'); assert.equal(input.focused,true); assert.deepEqual(input.range,[input.value.length,input.value.length]); assert.equal(view.resized,true); assert.equal(view.updated,true); assert.equal(button.hidden,true);
});
test('collapsed, outside, cross-message and whitespace selections are rejected', () => {
 for (const kind of ['collapsed','outside','cross','blank']) {
  const f=fixture();
  const anchor = kind === 'outside' ? {parentElement:{closest:()=>null}} : f.node;
  f.setSelection({isCollapsed:kind==='collapsed',anchorNode:anchor,focusNode:kind==='cross'?{owner:{}}:anchor,toString:()=>kind==='blank'?'  ':'x'});
  SidebarView.prototype.captureReplySelection.call(f.view); assert.equal(f.button.hidden,true,kind);
 }
});
test('stale selection cannot be inserted after thread switch or transcript replacement', () => {
 for (const kind of ['thread','context','removed']) {const f=fixture(); SidebarView.prototype.captureReplySelection.call(f.view); if(kind==='thread') f.view.threadID='thread-b'; if(kind==='context') f.view.contextEpoch++; if(kind==='removed') f.content.isConnected=false; SidebarView.prototype.quoteReplySelection.call(f.view); assert.equal(f.input.value,'Existing draft'); assert.equal(f.button.hidden,true);}
});
