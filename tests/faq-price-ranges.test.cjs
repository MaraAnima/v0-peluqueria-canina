const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('FAQ price ranges match the bath and deshedding price tables', () => {
  const publicDir = path.join(__dirname, '..', 'public');
  const home = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  const faq = fs.readFileSync(path.join(publicDir, 'preguntas-frecuentes.html'), 'utf8');
  const tablePrices = (start, end) => {
    const startIndex = home.indexOf(start);
    const endIndex = home.indexOf(end, startIndex);
    assert.ok(startIndex >= 0 && endIndex > startIndex, `Missing price table: ${start}`);
    return Array.from(home.slice(startIndex, endIndex).matchAll(/class="pricing-cell">\$(\d+)<\/div>/g), match => Number(match[1]));
  };
  const bath = tablePrices('<!-- Banos Table -->', '<!-- Banos y Esquila Table -->');
  const deshedding = tablePrices('<!-- Bano y Deslanado Table -->', '<div class="pricing-dots"');

  for (const [index, label] of ['Chico', 'Mediano', 'Grande'].entries()) {
    const range = faq.match(new RegExp(`${label} \\([^<]+:</strong> \\$([\\d.]+) a \\$([\\d.]+)`));
    assert.ok(range, `Missing FAQ price range for ${label}`);
    assert.deepEqual(range.slice(1).map(value => Number(value.replaceAll('.', ''))), [bath[index * 2], deshedding[index * 2 + 1]]);
  }
  assert.match(faq, /ya incluyen el adicional de \$1\.200/);
});
