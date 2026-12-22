# TECCI — Especificación de Seguridad Firestore (Phase 0 TDD)

## 1. Invariantes de Datos
1. **Aislamiento de PII**: La colección `/matriculas/{codigo}` contiene correo y WhatsApp; su lectura (`get` y `list`) está estrictamente restringida a administradores verificados (`techsci2027@gmail.com` y `marihm2026@gmail.com`) o al alumno autenticado dueño del registro (`userId == request.auth.uid` o `email_verified == true && correo == request.auth.token.email`).
2. **Consulta sin PII por Código**: `/consultasCodigo/{codigo}` permite únicamente `get` por código exacto (`TEC-XXXX` / `REC-XXXX`), bloquea `list` para evitar raspado, no almacena correo ni teléfono y solo puede crearse en la misma transacción atómica que `/matriculas/{codigo}` (`existsAfter`).
3. **Integridad de Cupos**: En `/cohortes/{cohorteId}`, usuarios no administradores solo pueden decrementar `cuposDisponibles` en exactamente `1` (`cuposDisponibles == existing().cuposDisponibles - 1` con `existing().cuposDisponibles > 0` y `existing().activa == true`), sin poder modificar precio, docente, fechas ni aforo.
4. **Integridad de Estado y Fechas**: Toda matrícula nueva nace en estado `"Pre-inscrito"`, con `createdAt == request.time` y `updatedAt == request.time`. Solo administradores verificados pueden cambiar `estado` a `"Pago Verificado"` o `"Matriculado"`.
5. **Protección contra Spoofing e Inyección**: Todas las comprobaciones de administrador exigen `request.auth.token.email_verified == true`; todos los campos string y arrays aplican límites `.size()`; ningún cliente puede agregar campos fantasma (`hasOnly`).

## 2. "Dirty Dozen" Payloads de Prueba Adversarial
1. **Shadow Field Injection en `/matriculas`**: Enviar `isAdmin: true` o `descuento: 100` en `create` -> Rechazado por `hasOnly`.
2. **Estado Saltado en `/matriculas`**: Crear matrícula con `estado: "Matriculado"` -> Rechazado por `incoming().estado == 'Pre-inscrito'`.
3. **Suplantación de `userId`**: Usuario autenticado A intenta crear matrícula con `userId: "uid-usuario-B"` -> Rechazado por `incoming().userId == request.auth.uid`.
4. **Lectura PII cruzada**: Usuario autenticado B intenta `get(/matriculas/TEC-AAAA)` perteneciente a A -> Rechazado por `isMatriculaOwner`.
5. **Raspado de `/consultasCodigo`**: Cliente anónimo o autenticado intenta `list(/consultasCodigo)` -> Rechazado (`allow list: if isAdmin()`).
6. **Huérfano en `/consultasCodigo`**: Crear `/consultasCodigo/TEC-FAKE` sin crear `/matriculas/TEC-FAKE` en el mismo lote -> Rechazado por `existsAfter`.
7. **Manipulación de precio en `/cohortes`**: Cliente no-admin intenta actualizar `precioSoles: 1` en `SAB-01` -> Rechazado por `affectedKeys().hasOnly(['cuposDisponibles', 'updatedAt'])`.
8. **Incremento abusivo de cupos en `/cohortes`**: Cliente no-admin intenta subir `cuposDisponibles` de 8 a 50 -> Rechazado por `incoming().cuposDisponibles == existing().cuposDisponibles - 1`.
9. **Sobreventa en `/cohortes`**: Cliente intenta decrementar `cuposDisponibles` cuando ya está en `0` -> Rechazado por `existing().cuposDisponibles > 0`.
10. **Email Spoofing de Admin**: Token con `email: "techsci2027@gmail.com"` pero `email_verified: false` -> Rechazado por `request.auth.token.email_verified == true`.
11. **Timestamp Falso**: Enviar `createdAt` distinto de `request.time` -> Rechazado por `incoming().createdAt == request.time`.
12. **Envenenamiento de ID / Tamaño**: Enviar `codigo` de 200 caracteres o `nombreCompleto` de 10KB -> Rechazado por `isValidId()` y límites `.size()`.
