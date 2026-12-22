import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Database,
  LogIn,
  LogOut,
  Save,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { OFFICIAL_COURSES, TEAM_SPECIALISTS } from '../data/tecciCatalog';
import type {
  BloqueHorarioId,
  Cohorte,
  ConfigInstitucional,
  DiaEtiqueta,
  EstadoMatricula,
  Matricula,
  ModalidadCohorte,
} from '../types/tecci';
import {
  createCohorteAdmin,
  saveConfigInstitucionalAdmin,
  seedInitialCohortesAndConfigAdmin,
  subscribeAllMatriculasAdmin,
  updateMatriculaStatusAdmin,
} from '../services/firestoreService';
import {
  formatShortCohortDates,
  formatSoles,
  getBlockLabel,
  VALID_TIME_BLOCKS,
  validateCohortSchedule,
} from '../utils/scheduleEngine';
import { LogoCanvasTool } from './LogoCanvasTool';
import { DriveAssetImporter } from './DriveAssetImporter';

interface AdminPanelViewProps {
  currentUser: User | null;
  isAdmin: boolean;
  cohortes: Cohorte[];
  hasFirestoreCohortes: boolean;
  config: ConfigInstitucional;
  driveAccessToken: string | null;
  onSignInGoogle: () => Promise<void>;
  onConnectGoogleDrive: () => Promise<string | null>;
  onDriveAuthExpired: () => void;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
}

type AdminTab = 'matriculas' | 'cohortes' | 'config';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  currentUser,
  isAdmin,
  cohortes,
  hasFirestoreCohortes,
  config,
  driveAccessToken,
  onSignInGoogle,
  onConnectGoogleDrive,
  onDriveAuthExpired,
  onSignOut,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('matriculas');
  const [driveLogoDataUrl, setDriveLogoDataUrl] = useState<string | null>(null);
  const [matriculas, setMatriculas] = useState<Matricula[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Cohort creator form state
  const [newCohId, setNewCohId] = useState('SAB-06');
  const [newCohCourseId, setNewCohCourseId] = useState(OFFICIAL_COURSES[0].id);
  const [newCohDia, setNewCohDia] = useState<DiaEtiqueta>('Sábado');
  const [newCohFechas, setNewCohFechas] = useState<[string, string, string]>([
    '2027-02-06',
    '2027-02-13',
    '2027-02-20',
  ]);
  const [newCohBloque, setNewCohBloque] = useState<BloqueHorarioId>('07:00-10:00');
  const [newCohDocente, setNewCohDocente] = useState(TEAM_SPECIALISTS[0].name);
  const [newCohAforo, setNewCohAforo] = useState(10);
  const [newCohPrecio, setNewCohPrecio] = useState(120);
  const [newCohModalidad, setNewCohModalidad] = useState<ModalidadCohorte>('Online y Presencial');
  const [creatingCohorte, setCreatingCohorte] = useState(false);

  // Editable config draft
  const [configDraft, setConfigDraft] = useState<ConfigInstitucional>(config);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setConfigDraft(config);
  }, [config]);

  useEffect(() => {
    if (!isAdmin) {
      setMatriculas([]);
      return;
    }
    const unsub = subscribeAllMatriculasAdmin(
      (list) => setMatriculas(list),
      (err) => {
        console.error(err);
        setErrorMsg('Error al leer la colección matriculas en Firestore.');
      },
    );
    return unsub;
  }, [isAdmin]);

  const kpis = useMemo(() => {
    let proyectado = 0;
    let cobrado = 0;
    let countFinSemana = 0;
    let countPersonalizado = 0;
    let countRecuperacion = 0;

    matriculas.forEach((m) => {
      proyectado += m.totalSoles;
      if (m.estado === 'Pago Verificado' || m.estado === 'Matriculado') {
        cobrado += m.totalSoles;
      }
      m.items.forEach((item) => {
        if (item.kind === 'fin_de_semana') countFinSemana += 1;
        else if (item.kind === 'personalizado') countPersonalizado += 1;
        else if (item.kind === 'recuperacion') countRecuperacion += 1;
      });
    });

    return {
      proyectado,
      cobrado,
      countFinSemana,
      countPersonalizado,
      countRecuperacion,
    };
  }, [matriculas]);

  const filteredMatriculas = useMemo(() => {
    return matriculas.filter((m) => {
      if (typeFilter !== 'todos' && m.tipo !== typeFilter) return false;
      if (statusFilter !== 'todos' && m.estado !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${m.codigo} ${m.nombreCompleto} ${m.correo} ${m.whatsapp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matriculas, typeFilter, statusFilter, search]);

  const showToast = (msg: string) => {
    setErrorMsg('');
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(''), 4500);
  };

  const handleSeedInitial = async () => {
    setSeeding(true);
    setErrorMsg('');
    try {
      const count = await seedInitialCohortesAndConfigAdmin(configDraft);
      showToast(
        count > 0
          ? `Se inicializarán y sincronizaron ${count} cohortes enero 2027 y la configuración en Firestore.`
          : 'Las 7 cohortes y la configuración ya existen en Firestore.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al inicializar cohortes.');
    } finally {
      setSeeding(false);
    }
  };

  const handleStatusChange = async (codigo: string, nuevoEstado: EstadoMatricula) => {
    setErrorMsg('');
    try {
      await updateMatriculaStatusAdmin(codigo, nuevoEstado);
      showToast(`Estado de ${codigo} actualizado a "${nuevoEstado}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    }
  };

  const handleToggleSundayPolicy = async () => {
    setErrorMsg('');
    const updated: ConfigInstitucional = {
      ...configDraft,
      politicaDominicalActiva: !configDraft.politicaDominicalActiva,
    };
    setConfigDraft(updated);
    try {
      await saveConfigInstitucionalAdmin(updated);
      showToast(
        updated.politicaDominicalActiva
          ? 'Política Dominical activada (cierre obligatorio 01:00 p. m.).'
          : 'Política Dominical desactivada (bloques vespertinos dominicales habilitados).',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar la política dominical.');
    }
  };

  const handleCreateCohorte = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanId = newCohId.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(cleanId)) {
      setErrorMsg('El ID de la cohorte debe tener entre 3 y 40 caracteres alfanuméricos o guiones.');
      return;
    }

    const validation = validateCohortSchedule(
      newCohFechas,
      newCohBloque,
      newCohDocente,
      cohortes,
      config.politicaDominicalActiva,
    );

    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Error en el horario de la cohorte.');
      return;
    }

    const course = OFFICIAL_COURSES.find((c) => c.id === newCohCourseId);
    if (!course) {
      setErrorMsg('Selecciona un curso válido.');
      return;
    }

    setCreatingCohorte(true);
    try {
      await createCohorteAdmin({
        id: cleanId,
        cursoId: course.id,
        cursoTitulo: course.title,
        diaEtiqueta: newCohDia,
        fechas: newCohFechas,
        bloqueHorario: newCohBloque,
        docente: newCohDocente,
        aforoMaximo: newCohAforo,
        cuposDisponibles: newCohAforo,
        precioSoles: newCohPrecio,
        modalidad: newCohModalidad,
        activa: true,
        ordenPromocional: cohortes.length + 1,
      });
      showToast(`Cohorte ${cleanId} creada en Firestore sin choques de docente.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo crear la cohorte.');
    } finally {
      setCreatingCohorte(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setErrorMsg('');
    try {
      await saveConfigInstitucionalAdmin(configDraft);
      showToast('Configuración institucional, flyers y logotipo guardados en Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    } finally {
      setSavingConfig(false);
    }
  };

  // Unauthorized / Signed-out Gate
  if (!isAdmin) {
    return (
      <section className="pt-28 pb-20 min-h-[82vh] tecci-band-clean">
        <div className="max-w-xl mx-auto px-4">
          <div className="tecci-card rounded-2xl overflow-hidden">
            <div className="h-1.5 tecci-top-bar" />
            <div className="p-8 space-y-5">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#538BA8] hover:text-[#0D1B2A] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver a la plataforma</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#FEF2D0] border border-[#F7B519] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-[#0D1B2A]" />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-[#0D1B2A]">
                    Panel Administrativo TECCI
                  </h1>
                  <p className="text-xs text-[#1E425E]">Acceso restringido por seguridad RBAC</p>
                </div>
              </div>

              <p className="text-sm text-[#16324A] leading-relaxed">
                Este panel está protegido tanto en la interfaz como en{' '}
                <code className="text-xs bg-[#DCECF4] px-1.5 py-0.5 rounded">firestore.rules</code>{' '}
                para el correo administrador autorizado (<strong>techsci2027@gmail.com</strong> y
                cuenta de pruebas autorizada).
              </p>

              {currentUser && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                  <p className="font-bold">Cuenta actual sin privilegios de administración:</p>
                  <p>{currentUser.email}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  className="min-h-[48px] px-6 rounded-full bg-[#22C55E] text-[#0D1B2A] font-extrabold text-sm inline-flex items-center gap-2 hover:brightness-95 cursor-pointer shadow-xs"
                >
                  <LogIn className="w-4 h-4 stroke-[2.4]" />
                  <span>Iniciar sesión con Google</span>
                </button>
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="min-h-[48px] px-5 rounded-full bg-white border border-[#538BA8] text-[#16324A] font-bold text-sm hover:bg-[#DCECF4] cursor-pointer"
                  >
                    Cerrar sesión
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pt-28 pb-20 min-h-[85vh] tecci-band-clean">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Admin Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#538BA8]/30">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#538BA8] hover:text-[#0D1B2A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al portal público</span>
            </button>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#538BA8]" />
              <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#0D1B2A]">
                Panel Administrativo TECCI
              </h1>
            </div>
            <p className="text-xs text-[#1E425E]">
              Sesión verificada: <strong className="text-[#0D1B2A]">{currentUser?.email}</strong> ·
              Colecciones sincronizadas en Firestore (<code>cohortes</code>,{' '}
              <code>matriculas</code>, <code>config</code>)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!hasFirestoreCohortes && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedInitial}
                className="min-h-[44px] px-5 rounded-full bg-[#F7B519] text-[#0D1B2A] font-extrabold text-xs inline-flex items-center gap-2 hover:brightness-95 cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>
                  {seeding
                    ? 'Sincronizando...'
                    : 'Inicializar 7 Cohortes Ene 2027 en Firestore'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="min-h-[44px] px-5 rounded-full bg-white border border-[#538BA8] text-[#16324A] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-[#DCECF4] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>

        {/* Feedback Banners */}
        {bannerMsg && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D1B2A] bg-[#DCECF4] border border-[#538BA8] rounded-2xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
            <span>{bannerMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'matriculas', label: 'Matrículas y KPIs', icon: Users },
              { id: 'cohortes', label: 'Gestor de Cohortes', icon: CalendarPlus },
              { id: 'config', label: 'Configuración, Flyers y Logo Canvas', icon: Settings },
            ] as { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-5 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#538BA8] text-white'
                    : 'bg-white border border-[#538BA8]/35 text-[#16324A] hover:bg-[#DCECF4]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ==================== TAB 1: MATRÍCULAS Y KPIS ==================== */}
        {activeTab === 'matriculas' && (
          <div className="space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
              {[
                { label: 'Proyectado (S/)', value: formatSoles(kpis.proyectado), accent: '#538BA8' },
                { label: 'Cobrado (S/)', value: formatSoles(kpis.cobrado), accent: '#22C55E' },
                { label: 'Fin de Semana S/ 120', value: String(kpis.countFinSemana), accent: '#F7B519' },
                { label: 'Personalizado S/ 150', value: String(kpis.countPersonalizado), accent: '#538BA8' },
                { label: 'Recuperaciones S/ 20', value: String(kpis.countRecuperacion), accent: '#22C55E' },
              ].map((kpi) => (
                <div key={kpi.label} className="tecci-card rounded-2xl overflow-hidden">
                  <div className="h-1 tecci-top-bar" />
                  <div className="p-3 sm:p-4">
                    <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1E425E]">
                      {kpi.label}
                    </p>
                    <p className="text-lg sm:text-2xl font-extrabold text-[#0D1B2A] tabular-nums mt-1 break-words">
                      {kpi.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Sunday Policy Switch + Filters */}
            <div className="bg-white rounded-2xl border border-[#538BA8]/35 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#538BA8]/20">
                <div>
                  <p className="text-sm font-extrabold text-[#0D1B2A]">
                    Política Dominical (Cierre obligatorio 01:00 p. m.)
                  </p>
                  <p className="text-xs text-[#1E425E]">
                    Controla si los domingos bloquean automáticamente los bloques a partir de las
                    02:00 p. m. en recuperaciones y nuevas cohortes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleSundayPolicy}
                  className={`min-h-[42px] px-5 rounded-full text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    configDraft.politicaDominicalActiva
                      ? 'bg-[#F7B519] text-[#0D1B2A]'
                      : 'bg-[#DCECF4] text-[#16324A]'
                  }`}
                >
                  {configDraft.politicaDominicalActiva
                    ? 'Activada · Cierre 01:00 p. m.'
                    : 'Desactivada · Domingo libre'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-6 relative">
                  <Search className="w-4 h-4 text-[#538BA8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por código TEC/REC, alumno, correo o WhatsApp..."
                    className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#538BA8]/35 text-sm text-[#0D1B2A]"
                  />
                </div>
                <div className="md:col-span-3">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#538BA8]/35 text-sm bg-white text-[#0D1B2A]"
                  >
                    <option value="todos">Todos los tipos</option>
                    <option value="fin_de_semana">Fin de Semana (S/ 120)</option>
                    <option value="personalizado">Personalizado (S/ 150)</option>
                    <option value="recuperacion">Recuperación (S/ 20)</option>
                    <option value="mixto">Mixto</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#538BA8]/35 text-sm bg-white text-[#0D1B2A]"
                  >
                    <option value="todos">Todos los estados</option>
                    <option value="Pre-inscrito">Pre-inscrito</option>
                    <option value="Pago Verificado">Pago Verificado</option>
                    <option value="Matriculado">Matriculado</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Enrollments Table */}
            <div className="bg-white rounded-2xl border border-[#538BA8]/35 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#DCECF4]/55 border-b border-[#538BA8]/25 text-xs uppercase tracking-wider text-[#0D1B2A]">
                      <th className="py-3.5 px-4 font-extrabold">Código</th>
                      <th className="py-3.5 px-4 font-extrabold">Alumno y Contacto</th>
                      <th className="py-3.5 px-4 font-extrabold">Cursos / Horario</th>
                      <th className="py-3.5 px-4 font-extrabold">Pago / Total</th>
                      <th className="py-3.5 px-4 font-extrabold">Estado en Tiempo Real</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#538BA8]/15">
                    {filteredMatriculas.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 px-4 text-center text-sm text-[#1E425E]">
                          No hay matrículas registradas con los filtros actuales.
                        </td>
                      </tr>
                    ) : (
                      filteredMatriculas.map((m) => (
                        <tr key={m.codigo} className="hover:bg-[#F7FAFC]">
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <p className="font-extrabold text-[#0D1B2A] tabular-nums">{m.codigo}</p>
                            <p className="text-[11px] text-[#538BA8] uppercase font-bold mt-0.5">
                              {m.tipo.replace('_', ' ')}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            <p className="font-bold text-[#0D1B2A]">{m.nombreCompleto}</p>
                            <p className="text-xs text-[#1E425E]">{m.correo}</p>
                            <p className="text-xs text-[#16324A] tabular-nums">
                              WA: {m.whatsapp} · {m.modalidad}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 align-top max-w-xs">
                            <ul className="space-y-1 text-xs">
                              {m.items.map((it, idx) => (
                                <li key={idx}>
                                  <span className="font-bold text-[#0D1B2A]">{it.cursoTitulo}</span>
                                  <p className="text-[11px] text-[#1E425E]">{it.fechasResumen}</p>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <p className="font-extrabold text-[#0D1B2A] tabular-nums">
                              {formatSoles(m.totalSoles)}
                            </p>
                            <p className="text-xs text-[#1E425E]">{m.metodoPago}</p>
                          </td>
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <select
                              value={m.estado}
                              onChange={(e) =>
                                void handleStatusChange(
                                  m.codigo,
                                  e.target.value as EstadoMatricula,
                                )
                              }
                              aria-label={`Cambiar estado de ${m.codigo}`}
                              className="min-h-[38px] px-3 rounded-lg border border-[#538BA8]/45 bg-white text-xs font-bold text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
                            >
                              <option value="Pre-inscrito">Pre-inscrito</option>
                              <option value="Pago Verificado">Pago Verificado</option>
                              <option value="Matriculado">Matriculado</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: GESTOR DE COHORTES ==================== */}
        {activeTab === 'cohortes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateCohorte}
              className="lg:col-span-5 tecci-card rounded-xl overflow-hidden"
            >
              <div className="h-1 tecci-top-bar" />
              <div className="p-6 space-y-4">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B2A]">
                  Crear Nueva Cohorte (3 × 3 h)
                </h2>
                <p className="text-xs text-[#1E425E]">
                  Valida orden cronológico S1 &lt; S2 &lt; S3, política dominical y detecta
                  automáticamente choques de docente.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">ID Cohorte</label>
                    <input
                      type="text"
                      required
                      value={newCohId}
                      onChange={(e) => setNewCohId(e.target.value.toUpperCase())}
                      placeholder="SAB-06"
                      className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 text-sm text-[#0D1B2A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Día</label>
                    <select
                      value={newCohDia}
                      onChange={(e) => setNewCohDia(e.target.value as DiaEtiqueta)}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A]"
                    >
                      <option value="Sábado">Sábado</option>
                      <option value="Domingo">Domingo</option>
                      <option value="Lunes a Viernes">Lunes a Viernes</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#16324A]">Curso Oficial</label>
                  <select
                    value={newCohCourseId}
                    onChange={(e) => setNewCohCourseId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 bg-white text-sm text-[#0D1B2A]"
                  >
                    {OFFICIAL_COURSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {String(c.orderNumber).padStart(2, '0')}. {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-1">
                      <label className="text-[11px] font-bold text-[#16324A]">Sesión {i + 1}</label>
                      <input
                        type="date"
                        required
                        value={newCohFechas[i]}
                        onChange={(e) => {
                          const next = [...newCohFechas] as [string, string, string];
                          next[i] = e.target.value;
                          setNewCohFechas(next);
                        }}
                        className="w-full min-h-[40px] px-2 rounded-lg border border-[#538BA8]/40 text-xs text-[#0D1B2A]"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Bloque PET (3 h)</label>
                    <select
                      value={newCohBloque}
                      onChange={(e) => setNewCohBloque(e.target.value as BloqueHorarioId)}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 bg-white text-xs text-[#0D1B2A]"
                    >
                      {VALID_TIME_BLOCKS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Especialista</label>
                    <select
                      value={newCohDocente}
                      onChange={(e) => setNewCohDocente(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 bg-white text-xs text-[#0D1B2A]"
                    >
                      {TEAM_SPECIALISTS.map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Aforo</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={newCohAforo}
                      onChange={(e) => setNewCohAforo(Number(e.target.value))}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 text-sm text-[#0D1B2A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Precio (S/)</label>
                    <input
                      type="number"
                      min={20}
                      max={1000}
                      value={newCohPrecio}
                      onChange={(e) => setNewCohPrecio(Number(e.target.value))}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/40 text-sm text-[#0D1B2A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Modalidad</label>
                    <select
                      value={newCohModalidad}
                      onChange={(e) => setNewCohModalidad(e.target.value as ModalidadCohorte)}
                      className="w-full min-h-[40px] px-2 rounded-lg border border-[#538BA8]/40 bg-white text-xs text-[#0D1B2A]"
                    >
                      <option value="Online y Presencial">Híbrida</option>
                      <option value="Online en vivo">Online</option>
                      <option value="Presencial Manchay">Manchay</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingCohorte}
                  className="w-full min-h-[48px] rounded-full bg-[#22C55E] text-[#0D1B2A] font-extrabold text-sm hover:brightness-95 cursor-pointer shadow-xs"
                >
                  {creatingCohorte ? 'Guardando cohorte...' : 'Crear Cohorte en Firestore'}
                </button>
              </div>
            </form>

            {/* Cohortes List */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B2A]">
                  Cohortes Registradas ({cohortes.length})
                </h2>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedInitial}
                  className="text-xs font-bold text-[#538BA8] hover:text-[#0D1B2A] cursor-pointer"
                >
                  Sincronizar 7 base enero 2027
                </button>
              </div>
              {cohortes.map((coh) => (
                <div
                  key={coh.id}
                  className="bg-white rounded-xl border border-[#538BA8]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-extrabold text-[#538BA8] tabular-nums">{coh.id}</span>
                      <span className="font-semibold text-[#0D1B2A]">{coh.diaEtiqueta}</span>
                      <span className="text-[#1E425E] tabular-nums">
                        {getBlockLabel(coh.bloqueHorario)} PET
                      </span>
                      <span className="text-[11px] text-[#1E425E]">
                        {coh.isFromFirestore ? '· En Firestore' : '· Plantilla local'}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-[#0D1B2A]">{coh.cursoTitulo}</p>
                    <p className="text-xs text-[#1E425E]">
                      {formatShortCohortDates(coh.fechas)} · Especialista: {coh.docente}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-[#0D1B2A] tabular-nums">
                      {formatSoles(coh.precioSoles)}
                    </p>
                    <p className="text-xs font-bold text-[#538BA8] tabular-nums">
                      {coh.cuposDisponibles} / {coh.aforoMaximo} cupos
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: CONFIGURACIÓN, FLYERS Y LOGO CANVAS ==================== */}
        {activeTab === 'config' && (
          <form onSubmit={handleSaveConfig} className="space-y-6">
            {/* Google Drive Folder Importer (Logo & Promotional Course Flyers) */}
            <DriveAssetImporter
              driveAccessToken={driveAccessToken}
              flyersPorCurso={configDraft.flyersPorCurso}
              onConnectGoogleDrive={onConnectGoogleDrive}
              onAuthExpired={onDriveAuthExpired}
              onAssignCourseFlyer={(courseId, url) =>
                setConfigDraft((prev) => ({
                  ...prev,
                  flyersPorCurso: {
                    ...prev.flyersPorCurso,
                    [courseId]: url,
                  },
                }))
              }
              onAssignBulkFlyers={(updates) =>
                setConfigDraft((prev) => ({
                  ...prev,
                  flyersPorCurso: {
                    ...prev.flyersPorCurso,
                    ...updates,
                  },
                }))
              }
              onLoadLogoIntoCanvas={(dataUrl) => setDriveLogoDataUrl(dataUrl)}
            />

            <div className="tecci-card overflow-hidden">
              <div className="h-1 tecci-top-bar" />
              <div className="p-6 space-y-5">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B2A]">
                  Video Hero YouTube y Datos de Pago (Yape, Plin y Banco)
                </h2>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#16324A]">
                    URL de Video YouTube Hero (30 s, E-TEC 360°)
                  </label>
                  <input
                    type="url"
                    value={configDraft.youtubeHeroUrl}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, youtubeHeroUrl: e.target.value })
                    }
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#538BA8]/40 text-sm text-[#0D1B2A]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Número Yape</label>
                    <input
                      type="text"
                      value={configDraft.yapeNumero}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, yapeNumero: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Titular Yape</label>
                    <input
                      type="text"
                      value={configDraft.yapeTitular}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, yapeTitular: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Número Plin</label>
                    <input
                      type="text"
                      value={configDraft.plinNumero}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, plinNumero: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Titular Plin</label>
                    <input
                      type="text"
                      value={configDraft.plinTitular}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, plinTitular: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Banco</label>
                    <input
                      type="text"
                      value={configDraft.bancoNombre}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, bancoNombre: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Titular Cuenta Bancaria</label>
                    <input
                      type="text"
                      value={configDraft.bancoTitular}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, bancoTitular: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">Número de Cuenta</label>
                    <input
                      type="text"
                      value={configDraft.bancoCuenta}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, bancoCuenta: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#16324A]">CCI Interbancario</label>
                    <input
                      type="text"
                      value={configDraft.bancoCci}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, bancoCci: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#538BA8]/40 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* HTML5 Canvas Transparent Logo Tool */}
            <LogoCanvasTool
              currentLogoDataUrl={configDraft.logoPersonalizadoDataUrl}
              externalSourceDataUrl={driveLogoDataUrl}
              onApplyLogo={(dataUrl) =>
                setConfigDraft({ ...configDraft, logoPersonalizadoDataUrl: dataUrl })
              }
              onResetLogo={() => {
                setDriveLogoDataUrl(null);
                setConfigDraft({ ...configDraft, logoPersonalizadoDataUrl: '' });
              }}
            />

            {/* 12 Course Flyer URLs */}
            <div className="tecci-card rounded-xl overflow-hidden">
              <div className="h-1 tecci-top-bar" />
              <div className="p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0D1B2A]">
                    URLs de Flyers Personalizados (12 Cursos Oficiales)
                  </h2>
                  <p className="text-xs text-[#1E425E] mt-0.5">
                    Deja un campo vacío para mostrar la portada editorial predeterminada de TECCI.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {OFFICIAL_COURSES.map((course) => (
                    <div key={course.id} className="space-y-1">
                      <label className="text-xs font-bold text-[#16324A] block truncate">
                        {String(course.orderNumber).padStart(2, '0')}. {course.title}
                      </label>
                      <input
                        type="url"
                        value={configDraft.flyersPorCurso[course.id] || ''}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            flyersPorCurso: {
                              ...configDraft.flyersPorCurso,
                              [course.id]: e.target.value,
                            },
                          })
                        }
                        placeholder="https://... (URL de imagen del flyer)"
                        className="w-full min-h-[40px] px-3 rounded-lg border border-[#538BA8]/35 text-xs text-[#0D1B2A]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="min-h-[50px] px-8 rounded-full bg-[#22C55E] text-[#0D1B2A] font-extrabold text-sm inline-flex items-center gap-2 hover:brightness-95 cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4 stroke-[2.4]" />
                <span>{savingConfig ? 'Guardando en Firestore...' : 'Guardar Configuración'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
