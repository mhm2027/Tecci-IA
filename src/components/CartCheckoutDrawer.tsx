import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  MessageCircle,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  Cohorte,
  ConfigInstitucional,
  Matricula,
  MetodoPago,
  ModalidadAlumno,
} from '../types/tecci';
import { submitCheckoutBatch } from '../services/firestoreService';
import { buildWhatsAppLink, formatSoles } from '../utils/scheduleEngine';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  cohortes: Cohorte[];
  config: ConfigInstitucional;
  currentUser: User | null;
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  items,
  cohortes,
  config,
  currentUser,
  onClose,
  onRemoveItem,
  onClearCart,
}) => {
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [correo, setCorreo] = useState('');
  const [modalidad, setModalidad] = useState<ModalidadAlumno>('Online en vivo');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('Yape');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedMatricula, setConfirmedMatricula] = useState<Matricula | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setNombreCompleto((prev) => prev || currentUser.displayName || '');
      setCorreo((prev) => prev || currentUser.email || '');
    }
  }, [currentUser]);

  const subtotal = items.reduce((sum, i) => sum + i.precioSoles, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (items.length === 0) {
      setErrorMsg('Agrega al menos un curso o recuperación antes de finalizar.');
      return;
    }
    if (nombreCompleto.trim().length < 3) {
      setErrorMsg('Ingresa tu nombre completo.');
      return;
    }
    if (whatsapp.trim().length < 7) {
      setErrorMsg('Ingresa un número de WhatsApp válido.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }

    setSubmitting(true);
    try {
      const cohortesMap = new Map<string, Cohorte>(cohortes.map((c) => [c.id, c]));
      const created = await submitCheckoutBatch({
        nombreCompleto,
        whatsapp,
        correo,
        modalidad,
        metodoPago,
        items,
        cohortesMap,
        currentUser,
      });
      setConfirmedMatricula(created);
      onClearCart();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar tu pre-inscripción. Intenta nuevamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const buildConfirmationWhatsAppUrl = (m: Matricula): string => {
    const detailLines = m.items
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.cursoTitulo} (${formatSoles(it.precioSoles)}) — ${it.fechasResumen}`,
      )
      .join('\n');

    const msg = [
      `Hola TECCI, acabo de registrar mi pre-inscripción y envío mi comprobante de pago:`,
      `• Código: ${m.codigo}`,
      `• Alumno: ${m.nombreCompleto}`,
      `• Modalidad: ${m.modalidad}`,
      `• Método de pago: ${m.metodoPago}`,
      `• Total: ${formatSoles(m.totalSoles)}`,
      `• Detalle:\n${detailLines}`,
    ].join('\n');

    return buildWhatsAppLink(msg);
  };

  if (!open && !confirmedMatricula) return null;

  return (
    <>
      {/* Cart Drawer */}
      {open && !confirmedMatricula && (
        <div
          className="fixed inset-0 z-50 bg-[#0D1B2A]/45 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Carrito y checkout de matrícula"
        >
          <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-[#538BA8]/35 sm:rounded-l-3xl overflow-hidden">
            <div className="h-1.5 tecci-top-bar shrink-0" />

            <div className="px-4 sm:px-6 py-4 border-b border-[#538BA8]/25 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShoppingBag className="w-5 h-5 text-[#538BA8] shrink-0" />
                <h2 className="text-base sm:text-lg font-extrabold text-[#0D1B2A] truncate">
                  Carrito de Matrícula ({items.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar carrito"
                className="min-h-[40px] min-w-[40px] rounded-full border border-[#538BA8]/30 inline-flex items-center justify-center text-[#16324A] hover:bg-[#DCECF4] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
              {items.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <p className="text-base font-bold text-[#0D1B2A]">
                    Tu carrito de matrícula está vacío
                  </p>
                  <p className="text-sm text-[#1E425E]">
                    Explora los cursos de fin de semana (S/ 120), personalizados L–V (S/ 150) o
                    recuperaciones de sesión (S/ 20).
                  </p>
                </div>
              ) : (
                <>
                  {/* Item list */}
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl bg-[#F7FAFC] border border-[#538BA8]/30 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              item.kind === 'fin_de_semana'
                                ? 'bg-[#F7B519] text-[#0D1B2A]'
                                : item.kind === 'personalizado'
                                  ? 'bg-[#538BA8] text-white'
                                  : 'bg-white border border-[#22C55E] text-[#0D1B2A]'
                            }`}
                          >
                            {item.kind === 'fin_de_semana'
                              ? 'Fin de Semana'
                              : item.kind === 'personalizado'
                                ? 'Personalizado L–V'
                                : 'Recuperación'}
                          </span>
                          <p className="text-sm font-extrabold text-[#0D1B2A] leading-snug">
                            {item.cursoTitulo}
                          </p>
                          <p className="text-xs text-[#1E425E] leading-relaxed">
                            {item.fechasResumen}
                          </p>
                          <p className="text-sm font-extrabold text-[#538BA8] tabular-nums pt-0.5">
                            {formatSoles(item.precioSoles)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Quitar ${item.cursoTitulo}`}
                          className="p-2 rounded-lg text-[#1E425E] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Subtotal Summary */}
                  <div className="p-4 rounded-xl bg-[#DCECF4]/55 border border-[#538BA8]/35 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#16324A]">
                      <span>Subtotal ({items.length} ítem{items.length > 1 ? 's' : ''})</span>
                      <span className="font-bold tabular-nums">{formatSoles(subtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-extrabold text-[#0D1B2A] pt-1 border-t border-[#538BA8]/25">
                      <span>Total a pagar (S/)</span>
                      <span className="tabular-nums">{formatSoles(subtotal)}</span>
                    </div>
                  </div>

                  {/* Checkout Form */}
                  <form id="tecci-checkout-form" onSubmit={handleCheckout} className="space-y-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#538BA8]">
                      Datos del Alumno y Pago
                    </h3>

                    <div className="space-y-1.5">
                      <label htmlFor="chk-nombre" className="block text-xs font-bold text-[#16324A]">
                        Nombre Completo *
                      </label>
                      <input
                        id="chk-nombre"
                        type="text"
                        required
                        maxLength={120}
                        value={nombreCompleto}
                        onChange={(e) => setNombreCompleto(e.target.value)}
                        placeholder="Ej. María Fernanda Quispe"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#538BA8]/40 text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label htmlFor="chk-wa" className="block text-xs font-bold text-[#16324A]">
                          WhatsApp *
                        </label>
                        <input
                          id="chk-wa"
                          type="tel"
                          required
                          maxLength={25}
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          placeholder="+51 999 000 000"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#538BA8]/40 text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="chk-email" className="block text-xs font-bold text-[#16324A]">
                          Correo Electrónico *
                        </label>
                        <input
                          id="chk-email"
                          type="email"
                          required
                          maxLength={120}
                          value={correo}
                          onChange={(e) => setCorreo(e.target.value)}
                          placeholder="correo@ejemplo.com"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#538BA8]/40 text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="chk-mod" className="block text-xs font-bold text-[#16324A]">
                        Modalidad
                      </label>
                      <select
                        id="chk-mod"
                        value={modalidad}
                        onChange={(e) => setModalidad(e.target.value as ModalidadAlumno)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                      >
                        <option value="Online en vivo">Online en vivo</option>
                        <option value="Presencial (Manchay, Lima)">
                          Presencial (Manchay, Lima)
                        </option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold text-[#16324A]">
                        Método de Pago
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                        {(['Yape', 'Plin', 'Transferencia Bancaria'] as MetodoPago[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMetodoPago(m)}
                            className={`min-h-[44px] px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                              metodoPago === m
                                ? 'bg-[#538BA8] text-white'
                                : 'bg-white border border-[#538BA8]/35 text-[#16324A] hover:bg-[#DCECF4]'
                            }`}
                          >
                            {m === 'Transferencia Bancaria' ? 'Transferencia' : m}
                          </button>
                        ))}
                      </div>
                    </div>

                    {errorMsg && (
                      <div className="flex items-start gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-5 border-t border-[#538BA8]/25 bg-[#F7FAFC]">
                <button
                  type="submit"
                  form="tecci-checkout-form"
                  disabled={submitting}
                  className="tecci-btn-primary w-full min-h-[50px] px-6 py-3 rounded-full disabled:opacity-60 font-extrabold text-sm cursor-pointer"
                >
                  {submitting
                    ? 'Registrando pre-inscripción en Firebase...'
                    : `Confirmar Pre-inscripción · ${formatSoles(subtotal)}`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal with Yape/Plin/Bank instructions & WhatsApp CTA */}
      {confirmedMatricula && (
        <div
          className="fixed inset-0 z-50 bg-[#0D1B2A]/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <div className="animate-tecci-modal bg-white rounded-3xl border border-[#538BA8]/40 max-w-xl w-full overflow-hidden shadow-2xl my-auto">
            <div className="h-1.5 tecci-top-bar" />
            <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
              <div className="flex items-start justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#DCECF4] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#22C55E]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#538BA8]">
                      Estado: Pre-inscrito
                    </p>
                    <h3 id="confirm-modal-title" className="text-lg sm:text-xl font-extrabold text-[#0D1B2A]">
                      ¡Pre-inscripción registrada!
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedMatricula(null);
                    onClose();
                  }}
                  aria-label="Cerrar confirmación"
                  className="min-h-[40px] min-w-[40px] rounded-full border border-[#538BA8]/30 inline-flex items-center justify-center text-[#16324A] hover:bg-[#DCECF4] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Code Box */}
              <div className="p-4 rounded-2xl bg-[#FEF2D0] border border-[#F7B519] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#16324A]">
                    Tu código de seguimiento TECCI
                  </p>
                  <p className="text-2xl font-extrabold text-[#0D1B2A] tracking-wider tabular-nums mt-0.5">
                    {confirmedMatricula.codigo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(confirmedMatricula.codigo)}
                  className="min-h-[40px] px-4 rounded-full bg-white border border-[#538BA8] text-[#16324A] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DCECF4] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>

              {/* Payment Instructions from Firestore Config */}
              <div className="p-5 rounded-2xl bg-[#F7FAFC] border border-[#538BA8]/30 space-y-3 text-sm text-[#16324A]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#538BA8]">
                    Instrucciones de pago ({confirmedMatricula.metodoPago})
                  </span>
                  <span className="text-base font-extrabold text-[#0D1B2A] tabular-nums">
                    {formatSoles(confirmedMatricula.totalSoles)}
                  </span>
                </div>

                {confirmedMatricula.metodoPago === 'Yape' && (
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p>
                      Número Yape:{' '}
                      <strong className="text-[#0D1B2A] tabular-nums">{config.yapeNumero}</strong>
                    </p>
                    <p>
                      Titular: <strong className="text-[#0D1B2A]">{config.yapeTitular}</strong>
                    </p>
                  </div>
                )}

                {confirmedMatricula.metodoPago === 'Plin' && (
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p>
                      Número Plin:{' '}
                      <strong className="text-[#0D1B2A] tabular-nums">{config.plinNumero}</strong>
                    </p>
                    <p>
                      Titular: <strong className="text-[#0D1B2A]">{config.plinTitular}</strong>
                    </p>
                  </div>
                )}

                {confirmedMatricula.metodoPago === 'Transferencia Bancaria' && (
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p>
                      Banco: <strong className="text-[#0D1B2A]">{config.bancoNombre}</strong>
                    </p>
                    <p>
                      Cuenta:{' '}
                      <strong className="text-[#0D1B2A] tabular-nums">{config.bancoCuenta}</strong>
                    </p>
                    <p>
                      CCI:{' '}
                      <strong className="text-[#0D1B2A] tabular-nums">{config.bancoCci}</strong>
                    </p>
                    <p>
                      Titular: <strong className="text-[#0D1B2A]">{config.bancoTitular}</strong>
                    </p>
                  </div>
                )}
              </div>

              {/* Primary WhatsApp Proof CTA (#22C55E) */}
              <div className="space-y-2.5">
                <a
                  href={buildConfirmationWhatsAppUrl(confirmedMatricula)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tecci-btn-primary w-full min-h-[52px] px-4 sm:px-5 py-3.5 rounded-full font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 text-center"
                >
                  <MessageCircle className="w-5 h-5 stroke-[2.4] shrink-0" />
                  <span>Finalizar Compra y Enviar Comprobante por WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedMatricula(null);
                    onClose();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-full bg-white border border-[#538BA8] text-[#16324A] font-semibold text-xs hover:bg-[#DCECF4] transition-colors cursor-pointer"
                >
                  Volver a la plataforma
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
