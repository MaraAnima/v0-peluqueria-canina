const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8');

test('home has a main landmark, named map and correctly ordered contact headings', () => {
  const html = read('index.html');
  assert.match(html, /<main id="home-screen" class="screen active">/);
  assert.match(html, /<iframe title="Ubicación de Tu Ración Pinar en Google Maps"/);
  for (const heading of ['HORARIOS', 'EMAIL', 'WHATSAPP', 'DIRECCIÓN']) {
    assert.ok(html.includes(`<h3>${heading}</h3>`));
  }
  assert.match(html, /aria-current="true" onclick="goToPricingSlide\(0\)"/);
  assert.match(html, /dot\.setAttribute\('aria-current', i === pricingSlide \? 'true' : 'false'\)/);
});

test('pricing controls have larger touch targets and optional high contrast', () => {
  const css = read('styles.css');
  assert.match(css, /\.pricing-dot\s*\{[^}]*width:\s*24px;[^}]*height:\s*24px;/);
  assert.match(css, /\.pricing-dot::before\s*\{[^}]*width:\s*10px;[^}]*height:\s*10px;/);
  assert.match(css, /@media\s*\(prefers-contrast:\s*more\)/);
});

test('home and FAQ show the same weekly hours and explain the Tuesday closure', () => {
  for (const page of ['index.html', 'preguntas-frecuentes.html']) {
    const html = read(page);
    assert.ok(html.includes('Lunes, miércoles, jueves y viernes: 12:30, 14:00 y 16:00.'));
    assert.ok(html.includes('Sábados y domingos: 9:00, 11:00 y 13:00.'));
    assert.ok(html.includes('Los martes no hay turnos.'));
    assert.ok(html.includes('El turno de las 12:30 es solo para perros chicos o medianos.'));
  }
});
