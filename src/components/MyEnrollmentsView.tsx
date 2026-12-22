import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  LogIn,
  LogOut,
  RotateCcw,
  Search,
  UserCheck,
} from 'lucide-react';
import type { ConsultaCodigo, EstadoMatricula, Matricula } from '../types/tecci';
import { fetchUserMatriculas, lookupConsultaByCode } from '../services/firestoreService';
import { formatSoles } from '../utils/scheduleEngine';

interface MyEnrollmentsViewProps {
  currentUser: User | null;
  authReady: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
  onStartRecovery: (codigo: string, cursoId?: string) => void;
}

function getStatusBadgeClass(estado: EstadoMatricula): string {
  if (estado === 'Matriculado') {
    return 'bg-[#22C55E]/20 border border-[#22C55E] text-[#0D1B2A]';
  }
  if (estado === 'Pago Verificado') {
    return 'bg-[#DCECF4] border border-[#538BA8] text-[#16324A]';
  }
  return 'bg-[#FEF2D0] border border-[#F7B519] text-[#0D1B2A]';
}

export const MyEnrollmentsView: React.FC<MyEnrollmentsViewProps> = ({
  currentUser,
  authReady,
  onSignInGoogle,
  onSignOut,
  onBackHome,
  onStartRecovery,
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupResult, setLookupResult] = useState<ConsultaCodigo | null>(null);
  const [lookupMessage, setLookupMessage] = useState('');

  const [userMatriculas, setUserMatriculas] = useState<Matricula[]>([]);
  const [loadingUserRecords, setLoadingUserRecords] = useState(false);

  useEffect(() => {
    if (!authReady || !currentUser) {
      setUserMatriculas([]);
      return;
    }
    let active = true;
    setLoadingUserRecords(true);
    fetchUserMatriculas(currentUser)
      .then((list) => {
        if (active) setUserMatriculas(list);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoadingUserRecords(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, currentUser]);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupMessage('');
    setLookupResult(null);

    const raw = queryInput.trim();
    if (!raw) return;

    // If user typed an email address instead of a code
    if (raw.includes('@')) {
      if (currentUser && currentUser.email?.toLowerCase() === raw.toLowerCase()) {
        setLookupMessage(
          `Mostrando las inscripciones vinculadas a ${currentUser.email} en tu panel inferior.`,
        );
      } else {
        setLookupMessage(
          'Por privacidad de tus datos personales, inicia sesión con Google usando ese correo para ver tus matrículas completas, o ingresa tu código exacto (ej. TEC-XXXX).',
        );
      }
      return;
    }

    setSearching(true);
    try {
      const result = await lookupConsultaByCode(raw);
      if (!result) {
        setLookupMessage(
          `No encontramos ningún registro con el código "${raw.toUpperCase()}". Verifica el formato TEC-XXXX o REC-XXXX.`,
        );
      } else {
        setLookupResult(result);
      }
    } catch {
      setLookupMessage('No se pudo consultar el código en este momento.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <section className="pt-28 pb-20 min-h-[82vh] tecci-band-clean">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#538BA8]/30">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#538BA8] hover:text-[#0D1B2A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a la programación</span>
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#0D1B2A]">
              Mis Inscripciones
            </h1>
            <p className="text-sm text-[#16324A]">
              Consulta el estado de tus matrículas por código (TEC-XXXX / REC-XXXX) o ingresa con
              Google para ver tu historial completo.
            </p>
          </div>

          {currentUser ? (
            <div className="flex items-center justify-between gap-2.5 bg-white border border-[#538BA8]/35 rounded-2xl px-3.5 py-2.5 w-full sm:w-auto max-w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
                <div className="text-xs min-w-0">
                  <p className="font-bold text-[#0D1B2A] truncate">
                    {currentUser.displayName || 'Estudiante TECCI'}
                  </p>
                  <p className="text-[#1E425E] truncate">{currentUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="min-h-[36px] px-3.5 rounded-full border border-[#538BA8]/35 text-xs font-bold text-[#16324A] hover:bg-[#DCECF4] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#22C55E] text-[#0D1B2A] font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer whitespace-nowrap shadow-xs"
            >
              <LogIn className="w-4 h-4 stroke-[2.4]" />
              <span>Ingresar con Google</span>
            </button>
          )}
        </div>

        {/* Code / Email Lookup Card */}
        <div className="tecci-card rounded-2xl overflow-hidden">
          <div className="h-1 tecci-top-bar" />
          <div className="p-6 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B2A]">
              Búsqueda rápida por código o correo
            </h2>
            <form onSubmit={handleLookupSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#538BA8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Ingresa tu código TEC-XXXX / REC-XXXX o tu correo electrónico"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-[#538BA8]/40 text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="min-h-[48px] px-6 rounded-full bg-[#538BA8] text-white font-bold text-sm hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
              >
                {searching ? 'Buscando...' : 'Consultar'}
              </button>
            </form>

            {lookupMessage && (
              <div className="flex items-start gap-2 text-xs font-medium text-[#0D1B2A] bg-[#FEF2D0] border border-[#F7B519] rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#0D1B2A]" />
                <span>{lookupMessage}</span>
              </div>
            )}

            {lookupResult && (
              <div className="p-5 rounded-xl bg-[#F7FAFC] border border-[#538BA8]/35 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#538BA8] uppercase tracking-wider">
                      Resultado de consulta
                    </span>
                    <h3 className="text-lg font-extrabold text-[#0D1B2A] tabular-nums">
                      {lookupResult.codigo} · {lookupResult.primerNombre}
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold ${getStatusBadgeClass(
                      lookupResult.estado,
                    )}`}
                  >
                    {lookupResult.estado}
                  </span>
                </div>

                <div className="text-xs text-[#1E425E] flex flex-wrap gap-x-4 gap-y-1">
                  <span>Modalidad: {lookupResult.modalidad}</span>
                  <span>Pago: {lookupResult.metodoPago}</span>
                  <span className="font-bold text-[#0D1B2A] tabular-nums">
                    Total: {formatSoles(lookupResult.totalSoles)}
                  </span>
                </div>

                <div className="divide-y divide-[#538BA8]/15 border-t border-[#538BA8]/20 pt-2">
                  {lookupResult.resumenItems.map((it, idx) => (
                    <div key={idx} className="py-2 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-[#0D1B2A]">{it.cursoTitulo}</p>
                        <p className="text-[#1E425E]">{it.fechasResumen}</p>
                      </div>
                      <span className="font-bold text-[#538BA8] tabular-nums shrink-0">
                        {formatSoles(it.precioSoles)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onStartRecovery(lookupResult.codigo)}
                    className="min-h-[44px] px-5 py-2 rounded-full bg-white border border-[#22C55E] text-[#0D1B2A] font-extrabold text-xs inline-flex items-center gap-2 hover:bg-[#DCECF4]/50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>Perdí una sesión → Recuperar (S/ 20)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Authenticated Student Enrollment List */}
        {currentUser && (
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B2A]">
              Historial vinculado a tu cuenta Google ({userMatriculas.length})
            </h2>

            {loadingUserRecords ? (
              <div className="bg-white rounded-2xl border border-[#538BA8]/30 p-8 text-center text-sm text-[#1E425E]">
                Cargando tus inscripciones desde Firestore...
              </div>
            ) : userMatriculas.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#538BA8]/30 p-8 text-center space-y-2">
                <p className="text-sm font-bold text-[#0D1B2A]">
                  Aún no registras matrículas con {currentUser.email}.
                </p>
                <p className="text-xs text-[#1E425E]">
                  Si realizaste una matrícula con otro correo, usa el buscador superior con tu
                  código TEC-XXXX.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {userMatriculas.map((m) => (
                  <article key={m.codigo} className="tecci-card rounded-2xl overflow-hidden">
                    <div className="h-1 tecci-top-bar" />
                    <div className="p-6 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-extrabold text-[#0D1B2A] tabular-nums">
                            {m.codigo}
                          </p>
                          <p className="text-xs text-[#1E425E]">
                            {m.modalidad} · {m.metodoPago}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${getStatusBadgeClass(
                            m.estado,
                          )}`}
                        >
                          {m.estado}
                        </span>
                      </div>

                      <div className="divide-y divide-[#538BA8]/15 border-y border-[#538BA8]/20">
                        {m.items.map((it, idx) => (
                          <div key={idx} className="py-2.5 space-y-0.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#0D1B2A]">{it.cursoTitulo}</span>
                              <span className="font-bold text-[#538BA8] tabular-nums shrink-0">
                                {formatSoles(it.precioSoles)}
                              </span>
                            </div>
                            <p className="text-[#1E425E]">{it.fechasResumen}</p>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-extrabold text-[#0D1B2A] tabular-nums">
                          Total: {formatSoles(m.totalSoles)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onStartRecovery(m.codigo, m.items[0]?.cursoId)}
                          className="min-h-[42px] px-4 py-2 rounded-full bg-white border border-[#22C55E] text-[#0D1B2A] font-extrabold text-xs inline-flex items-center gap-1.5 hover:bg-[#DCECF4]/50 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#22C55E]" />
                          <span>Perdí una sesión → Recuperar (S/ 20)</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
