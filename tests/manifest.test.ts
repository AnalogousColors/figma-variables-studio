import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Figma plugin manifest, compiled sandbox code.js, and ui.html integrity', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('manifest.json'), 'utf8'));
  assert.equal(manifest.main, 'code.js');
  assert.equal(manifest.ui, 'ui.html');
  assert.ok(Array.isArray(manifest.editorType) && manifest.editorType.includes('figma'));
  assert.ok(manifest.networkAccess?.allowedDomains?.includes('https://analogouscolor.com'));

  const codeJs = fs.readFileSync(path.resolve('code.js'), 'utf8');
  assert.ok(codeJs.length > 1000, 'compiled code.js bundle must be present');

  const uiHtml = fs.readFileSync(path.resolve('ui.html'), 'utf8');
  assert.ok(uiHtml.includes('Analogous'), 'ui.html must be populated');
});
