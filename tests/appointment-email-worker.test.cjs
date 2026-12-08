const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../apps-script/email-worker/CorreoTurnos.gs'), 'utf8');
const recipient = 'internal@example.invalid';
const payload = JSON.stringify({ to: recipient, subject: 'Confirmacion TR Corte', htmlBody: '<p>Turno</p>' });

function setup({ account = 'developers@turacion.com', quota = 10, fail = false } = {}) {
  const rows = [['Creado', 'Estado', 'Mensaje', 'Actualizado'], [new Date(), 'PENDIENTE', payload, new Date()]];
  const sent = [];
  let claimed = false;
  let locked = false;
  const sheet = {
    getLastRow: () => rows.length,
    getRange(row, col, height, width) {
      return {
        getValues: () => rows.slice(row - 1, row - 1 + height).map(record => record.slice(col - 1, col - 1 + width)),
        setValues([record]) {
          assert.ok(locked);
          rows[row - 1].splice(col - 1, width, ...record);
        },
        createTextFinder(query) {
          return {
            matchCase() { return this; },
            matchEntireCell() { return this; },
            findAll: () => rows.slice(row - 1, row - 1 + height).flatMap((record, index) =>
              record[col - 1] === query ? [{ getRow: () => row + index }] : [])
          };
        }
      };
    }
  };
  const ctx = vm.createContext({
    Session: { getEffectiveUser: () => ({ getEmail: () => account }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'outbox-id' }) },
    SpreadsheetApp: {
      openById: () => ({ getSheetByName: () => sheet }),
      flush() { claimed = rows.some(row => row[1] === 'EN_PROCESO'); }
    },
    LockService: { getScriptLock: () => ({
      tryLock() { if (locked) return false; locked = true; return true; },
      releaseLock() { locked = false; }
    }) },
    Logger: { log() {} },
    MailApp: {
      getRemainingDailyQuota: () => quota,
      sendEmail(message) {
        assert.ok(claimed && locked);
        sent.push(message);
        if (fail) throw new Error('Unknown outcome');
      }
    }
  });
  vm.runInContext(code, ctx);
  return { rows, sent, run: ctx.procesarColaCorreosTurnos };
}

test('the designated account sends once and erases the recipient and body from the queue', () => {
  const worker = setup();
  worker.run();
  worker.run();
  assert.equal(worker.sent.length, 1);
  assert.equal(worker.sent[0].to, recipient);
  assert.equal(worker.sent[0].htmlBody, '<p>Turno</p>');
  assert.deepEqual(worker.rows[1].slice(1, 3), ['ENVIADO', '']);
});

test('the wrong account cannot process the queue', () => {
  const worker = setup({ account: 'other@example.invalid' });
  assert.throws(worker.run, /developers@turacion\.com/);
  assert.equal(worker.sent.length, 0);
  assert.equal(worker.rows[1][1], 'PENDIENTE');
});

test('an ambiguous send failure is preserved for manual review and never retried automatically', () => {
  const worker = setup({ fail: true });
  worker.run();
  worker.run();
  assert.equal(worker.sent.length, 1);
  assert.deepEqual(worker.rows[1].slice(1, 3), ['REVISAR', payload]);
});

test('invalid payloads are not sent and quota exhaustion leaves emails pending', () => {
  const worker = setup();
  worker.rows[1][2] = payload.replace(recipient, recipient + ',extra@example.invalid');
  worker.run();
  assert.equal(worker.sent.length, 0);
  assert.deepEqual(worker.rows[1].slice(1, 3), ['INVALIDO', '']);

  const exhausted = setup({ quota: 0 });
  exhausted.run();
  assert.equal(exhausted.sent.length, 0);
  assert.equal(exhausted.rows[1][1], 'PENDIENTE');
});
