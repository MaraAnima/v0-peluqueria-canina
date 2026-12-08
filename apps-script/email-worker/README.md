# Correos de turnos desde developers@turacion.com

Esta carpeta es un proyecto de Apps Script independiente, no un archivo para agregar al proyecto de la agenda. La agenda sigue ejecutandose bajo la cuenta actual. Solo cambia el envio de confirmaciones, cancelaciones y reagendas que ya generaban correo; WhatsApp, el webhook y las reservas quedan intactos.

## Preparar sin activar

1. Desde `developers@turacion.com`, crear una **planilla nueva y privada** para la cola. Dar acceso de editor solo a la cuenta que ejecuta la agenda y mantener el acceso general restringido. La cola contiene direcciones y detalles de turnos pendientes. No usar la planilla de reservas.
2. Crear un proyecto de Apps Script independiente y privado bajo `developers@turacion.com` con `CorreoTurnos.gs`. No compartir el proyecto ni implementarlo como aplicacion web.
3. En las propiedades de ese proyecto, configurar `TR_CORTE_EMAIL_OUTBOX_ID` con el ID de la planilla nueva. Ejecutar `prepararColaCorreosTurnos` con `developers@turacion.com`. El nuevo proyecto requiere permiso para usar Google Sheets y enviar correo; no pide acceso de lectura a Gmail.
4. En la pestana `CorreosTurnos`, debajo de los encabezados, cargar **una sola fila de prueba**: una fecha en A, `PENDIENTE` en B y en C `{"to":"developers@turacion.com","subject":"TR Corte - prueba de cola","htmlBody":"<p>Prueba interna. No es una reserva.</p>"}`. Ejecutar `procesarColaCorreosTurnos` manualmente, verificar `ENVIADO` y comprobar el remitente en Gmail. La columna C debe quedar vacia.
5. Crear un activador **basado en tiempo, cada minuto** para `procesarColaCorreosTurnos` desde `developers@turacion.com`. El activador ejecuta el envio como la cuenta que lo creo. Verificar que no queden filas de prueba pendientes.

## Activar solo cuando este aprobado

1. Publicar la actualizacion de `public/app.js` y actualizar la implementacion existente de la agenda con `apps-script/Codigo.gs`, conservando el mismo ejecutor, URL e integracion de WhatsApp. Sin la propiedad, el sistema sigue enviando como antes.
2. Una vez comprobados la cola y el activador, agregar `TR_CORTE_EMAIL_OUTBOX_ID` con el mismo ID de la planilla nueva a las propiedades del **proyecto de la agenda**. Desde entonces los correos pendientes salen en el siguiente ciclo del activador (normalmente cerca de un minuto, sujeto a cuotas).
3. Verificar un turno controlado: el correo debe ir de `PENDIENTE` a `ENVIADO`, con `developers@turacion.com` en el campo De. El frontend distingue correo en cola de correo enviado.

## Seguimiento y reversion

- `ENVIADO` indica que MailApp acepto el mensaje. Se borra el cuerpo y destinatario de la cola. `INVALIDO` indica que el contenido no cumplio la validacion y tambien se limpia.
- Si la cuota falta, la fila queda `PENDIENTE`. Para `REVISAR` o un `EN_PROCESO` que no avance, comprobar primero si el mensaje ya salio; no hay reintentos automaticos que puedan duplicarlo. No ordenar ni borrar filas mientras el activador procesa la cola.
- Con la cola activada, si falla su escritura no se intenta reenviar desde la cuenta anterior. La reserva o el cambio igual quedan guardados. Revisar el registro de la agenda y el de ejecuciones del procesador.
- Para volver al remitente anterior para nuevos correos, quitar `TR_CORTE_EMAIL_OUTBOX_ID` solo del proyecto de la agenda. Revisar las filas pendientes antes de pausar el activador: quitar esa propiedad no modifica los mensajes ya encolados.
