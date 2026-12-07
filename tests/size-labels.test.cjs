const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('customer-facing code does not specify weight limits for pet sizes', () => {
  const root = path.join(__dirname, '..');
  const extensions = new Set(['.html', '.js', '.jsx', '.ts', '.tsx']);
  function checkDirectory(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) checkDirectory(file);
      else if (extensions.has(path.extname(file))) {
        assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /\d+\s*(?:kg\b|kilos?\b|kilogramos?\b)/i, `Weight limit found in ${path.relative(root, file)}`);
      }
    }
  }
  for (const directory of ['public', 'app', 'components', 'lib']) checkDirectory(path.join(root, directory));
});
