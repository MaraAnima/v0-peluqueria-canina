const APPOINTMENT_MAIL_SENDER = 'developers@turacion.com';
const APPOINTMENT_MAIL_SHEET = 'CorreosTurnos';
const APPOINTMENT_MAIL_HEADERS = ['Creado', 'Estado', 'Mensaje', 'Actualizado'];

function prepararColaCorreosTurnos() {
  const spreadsheet = appointmentMailSpreadsheet_();
  const sheet = spreadsheet.getSheetByName(APPOINTMENT_MAIL_SHEET) || spreadsheet.insertSheet(APPOINTMENT_MAIL_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(APPOINTMENT_MAIL_HEADERS);
    sheet.setFrozenRows(1);
  }
  checkAppointmentMailHeaders_(sheet);
}

function procesarColaCorreosTurnos() {
  const spreadsheet = appointmentMailSpreadsheet_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;

  try {
    const sheet = spreadsheet.getSheetByName(APPOINTMENT_MAIL_SHEET);
    checkAppointmentMailHeaders_(sheet);
    const lastRow = sheet.getLastRow();
    const batchSize = Math.min(20, MailApp.getRemainingDailyQuota());
    if (lastRow < 2 || batchSize < 1) return;

    const pending = sheet.getRange(2, 2, lastRow - 1, 1).createTextFinder('PENDIENTE')
      .matchCase(true).matchEntireCell(true).findAll().slice(0, batchSize);

    for (const statusCell of pending) {
      const row = statusCell.getRow();
      const cols = sheet.getRange(row, 2, 1, 3);
      const [status, payload] = cols.getValues()[0];
      if (status !== 'PENDIENTE') continue;
      const message = parseAppointmentMail_(payload);
      if (!message) {
        cols.setValues([['INVALIDO', '', new Date()]]);
        continue;
      }

      // Claim before sending; an interrupted send must be checked before any retry.
      cols.setValues([['EN_PROCESO', payload, new Date()]]);
      SpreadsheetApp.flush();
      try {
        MailApp.sendEmail({
          to: message.to,
          subject: message.subject,
          body: message.subject + '\nConsulta los detalles en la version HTML del correo.',
          htmlBody: message.htmlBody,
          name: 'TR Corte'
        });
      } catch (error) {
        cols.setValues([['REVISAR', payload, new Date()]]);
        Logger.log('Revisar envio de correo de turno en fila ' + row + '.');
        continue;
      }
      cols.setValues([['ENVIADO', '', new Date()]]);
    }
  } finally {
    lock.releaseLock();
  }
}

function appointmentMailSpreadsheet_() {
  if (Session.getEffectiveUser().getEmail().toLowerCase() !== APPOINTMENT_MAIL_SENDER) {
    throw new Error('Ejecutar este proyecto como ' + APPOINTMENT_MAIL_SENDER + '.');
  }
  const id = (PropertiesService.getScriptProperties().getProperty('TR_CORTE_EMAIL_OUTBOX_ID') || '').trim();
  if (!id) throw new Error('Falta configurar TR_CORTE_EMAIL_OUTBOX_ID.');
  return SpreadsheetApp.openById(id);
}

function checkAppointmentMailHeaders_(sheet) {
  if (!sheet || !sheet.getRange(1, 1, 1, APPOINTMENT_MAIL_HEADERS.length).getValues()[0]
    .every((header, i) => header === APPOINTMENT_MAIL_HEADERS[i])) {
    throw new Error('Inicializa la hoja CorreosTurnos antes de procesarla.');
  }
}

function parseAppointmentMail_(payload) {
  if (typeof payload !== 'string' || payload.length > 49000) return null;
  let message;
  try {
    message = JSON.parse(payload);
  } catch (error) {
    return null;
  }

  if (!message || typeof message.to !== 'string' || message.to.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(message.to) ||
    typeof message.subject !== 'string' || !message.subject.trim() || /[\r\n]/.test(message.subject) ||
    typeof message.htmlBody !== 'string' || !message.htmlBody.trim()) {
    return null;
  }
  return message;
}
