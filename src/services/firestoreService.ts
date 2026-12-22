import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_CONFIG, INITIAL_WEEKEND_COHORTES } from '../data/tecciCatalog';
import type {
  CartItem,
  Cohorte,
  ConfigInstitucional,
  ConsultaCodigo,
  EstadoMatricula,
  Matricula,
  MatriculaItemRecord,
  MetodoPago,
  ModalidadAlumno,
  TipoMatricula,
} from '../types/tecci';
import { generateEnrollmentCode } from '../utils/scheduleEngine';

function timestampToIso(ts: unknown): string | undefined {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return new Date((ts as { seconds: number }).seconds * 1000).toISOString();
  }
  return undefined;
}

export function subscribeCohortes(
  onData: (cohortes: Cohorte[], hasFirestoreRecords: boolean) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'cohortes';
  const q = query(collection(db, path), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const firestoreMap = new Map<string, Cohorte>();
      snapshot.docs.forEach((snap) => {
        const raw = snap.data() as Omit<Cohorte, 'isFromFirestore'>;
        firestoreMap.set(snap.id, {
          ...raw,
          id: snap.id,
          isFromFirestore: true,
        });
      });

      // Merge canonical 7 weekend cohorts with live Firestore state
      const merged: Cohorte[] = INITIAL_WEEKEND_COHORTES.map((def) => {
        const live = firestoreMap.get(def.id);
        if (live) {
          firestoreMap.delete(def.id);
          return live;
        }
        return { ...def, isFromFirestore: false };
      });

      // Append any additional admin-created cohorts from Firestore
      firestoreMap.forEach((extra) => {
        merged.push(extra);
      });

      merged.sort((a, b) => (a.ordenPromocional ?? 99) - (b.ordenPromocional ?? 99));
      onData(merged, snapshot.size > 0);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Fallback to defaults if rules/network temporarily unavailable
        onData(INITIAL_WEEKEND_COHORTES, false);
      }
    },
  );
}

export function subscribeConfig(
  onData: (config: ConfigInstitucional, existsInDb: boolean) => void,
): Unsubscribe {
  const path = 'config/institucional';
  return onSnapshot(
    doc(db, 'config', 'institucional'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<ConfigInstitucional>;
        const storedVideo = data.youtubeHeroUrl?.trim() ?? '';
        const resolvedVideo =
          !storedVideo || storedVideo.includes('dQw4w9WgXcQ')
            ? DEFAULT_CONFIG.youtubeHeroUrl
            : storedVideo;
        onData(
          {
            ...DEFAULT_CONFIG,
            ...data,
            youtubeHeroUrl: resolvedVideo,
            flyersPorCurso: data.flyersPorCurso ?? {},
          },
          true,
        );
      } else {
        onData(DEFAULT_CONFIG, false);
      }
    },
    (error) => {
      console.warn('No se pudo suscribir a config/institucional:', error);
      onData(DEFAULT_CONFIG, false);
    },
  );
}

export interface CheckoutInput {
  nombreCompleto: string;
  whatsapp: string;
  correo: string;
  modalidad: ModalidadAlumno;
  metodoPago: MetodoPago;
  items: CartItem[];
  cohortesMap: Map<string, Cohorte>;
  currentUser: User | null;
}

export async function submitCheckoutBatch(input: CheckoutInput): Promise<Matricula> {
  const {
    nombreCompleto,
    whatsapp,
    correo,
    modalidad,
    metodoPago,
    items,
    cohortesMap,
    currentUser,
  } = input;

  if (items.length === 0) {
    throw new Error('Tu carrito está vacío.');
  }

  const allRecovery = items.every((i) => i.kind === 'recuperacion');
  const allWeekend = items.every((i) => i.kind === 'fin_de_semana');
  const allPersonalized = items.every((i) => i.kind === 'personalizado');

  const tipo: TipoMatricula = allRecovery
    ? 'recuperacion'
    : allWeekend
      ? 'fin_de_semana'
      : allPersonalized
        ? 'personalizado'
        : 'mixto';

  const codigo = generateEnrollmentCode(allRecovery ? 'REC' : 'TEC');
  const totalSoles = items.reduce((acc, item) => acc + item.precioSoles, 0);

  const normalizedName = nombreCompleto.trim().slice(0, 120);
  const normalizedWhatsapp = whatsapp.trim().slice(0, 25);
  const normalizedEmail = correo.trim().toLowerCase().slice(0, 120);
  const primerNombre = (normalizedName.split(/\s+/)[0] || 'Alumno').slice(0, 40);

  const itemRecords: MatriculaItemRecord[] = items.slice(0, 10).map((item) => ({
    kind: item.kind,
    cursoId: item.cursoId,
    cursoTitulo: item.cursoTitulo.slice(0, 160),
    precioSoles: item.precioSoles,
    cohorteId: item.cohorteId ?? null,
    fechasResumen: item.fechasResumen.slice(0, 220),
    sesionPerdida: item.sesionPerdida ?? null,
    codigoMatriculaRelacionado: item.codigoMatriculaRelacionado ?? null,
  }));

  const resumenItems = itemRecords.map((item) => ({
    kind: item.kind,
    cursoTitulo: item.cursoTitulo,
    fechasResumen: item.fechasResumen,
    precioSoles: item.precioSoles,
  }));

  // Verify fixed cohort availability before committing
  const cohortIdsToDecrement = new Set<string>();
  for (const item of items) {
    if (item.kind === 'fin_de_semana' && item.cohorteId) {
      const coh = cohortesMap.get(item.cohorteId);
      if (coh) {
        if (!coh.activa || coh.cuposDisponibles <= 0) {
          throw new Error(`La cohorte ${coh.id} (${coh.cursoTitulo}) ya no cuenta con cupos disponibles.`);
        }
        if (coh.isFromFirestore) {
          cohortIdsToDecrement.add(coh.id);
        }
      }
    }
  }

  const batch = writeBatch(db);
  const matriculaRef = doc(db, 'matriculas', codigo);
  const consultaRef = doc(db, 'consultasCodigo', codigo);

  const matriculaPayload = {
    codigo,
    tipo,
    nombreCompleto: normalizedName,
    whatsapp: normalizedWhatsapp,
    correo: normalizedEmail,
    modalidad,
    metodoPago,
    items: itemRecords,
    totalSoles,
    estado: 'Pre-inscrito' as EstadoMatricula,
    userId: currentUser ? currentUser.uid : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const consultaPayload = {
    codigo,
    primerNombre,
    tipo,
    modalidad,
    metodoPago,
    totalSoles,
    estado: 'Pre-inscrito' as EstadoMatricula,
    resumenItems,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(matriculaRef, matriculaPayload);
  batch.set(consultaRef, consultaPayload);

  cohortIdsToDecrement.forEach((cohorteId) => {
    const cohRef = doc(db, 'cohortes', cohorteId);
    batch.update(cohRef, {
      cuposDisponibles: increment(-1),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matriculas/${codigo}`);
  }

  return {
    ...matriculaPayload,
    createdAtIso: new Date().toISOString(),
  };
}

export async function lookupConsultaByCode(rawCode: string): Promise<ConsultaCodigo | null> {
  const codigo = rawCode.trim().toUpperCase();
  if (!/^(TEC|REC)-[A-Z0-9]{4,10}$/.test(codigo)) {
    return null;
  }
  const path = `consultasCodigo/${codigo}`;
  try {
    const snap = await getDoc(doc(db, 'consultasCodigo', codigo));
    if (!snap.exists()) return null;
    const data = snap.data() as ConsultaCodigo;
    return {
      ...data,
      createdAtIso: timestampToIso(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserMatriculas(user: User): Promise<Matricula[]> {
  const path = 'matriculas';
  const map = new Map<string, Matricula>();

  try {
    const byUidQuery = query(
      collection(db, path),
      where('userId', '==', user.uid),
      limit(50),
    );
    const uidSnap = await getDocs(byUidQuery);
    uidSnap.docs.forEach((d) => {
      const data = d.data() as Matricula;
      map.set(data.codigo, { ...data, createdAtIso: timestampToIso(data.createdAt) });
    });

    if (user.email && user.emailVerified) {
      const byEmailQuery = query(
        collection(db, path),
        where('correo', '==', user.email.trim().toLowerCase()),
        limit(50),
      );
      const emailSnap = await getDocs(byEmailQuery);
      emailSnap.docs.forEach((d) => {
        const data = d.data() as Matricula;
        map.set(data.codigo, { ...data, createdAtIso: timestampToIso(data.createdAt) });
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }

  return Array.from(map.values()).sort((a, b) =>
    (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? ''),
  );
}

export function subscribeAllMatriculasAdmin(
  onData: (matriculas: Matricula[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'matriculas';
  const q = query(collection(db, path), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Matricula[] = snapshot.docs.map((d) => {
        const data = d.data() as Matricula;
        return {
          ...data,
          codigo: data.codigo || d.id,
          createdAtIso: timestampToIso(data.createdAt),
        };
      });
      list.sort((a, b) => (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? ''));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function updateMatriculaStatusAdmin(
  codigo: string,
  nuevoEstado: EstadoMatricula,
): Promise<void> {
  const batch = writeBatch(db);
  const matriculaRef = doc(db, 'matriculas', codigo);
  const consultaRef = doc(db, 'consultasCodigo', codigo);

  batch.update(matriculaRef, {
    estado: nuevoEstado,
    updatedAt: serverTimestamp(),
  });

  // Update public code projection if it exists
  const consultaSnap = await getDoc(consultaRef);
  if (consultaSnap.exists()) {
    batch.update(consultaRef, {
      estado: nuevoEstado,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `matriculas/${codigo}`);
  }
}

export async function seedInitialCohortesAndConfigAdmin(
  currentConfig: ConfigInstitucional,
): Promise<number> {
  const batch = writeBatch(db);
  let createdCount = 0;

  for (const coh of INITIAL_WEEKEND_COHORTES) {
    const ref = doc(db, 'cohortes', coh.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      batch.set(ref, {
        id: coh.id,
        cursoId: coh.cursoId,
        cursoTitulo: coh.cursoTitulo,
        diaEtiqueta: coh.diaEtiqueta,
        fechas: coh.fechas,
        bloqueHorario: coh.bloqueHorario,
        docente: coh.docente,
        aforoMaximo: coh.aforoMaximo,
        cuposDisponibles: coh.cuposDisponibles,
        precioSoles: coh.precioSoles,
        modalidad: coh.modalidad,
        activa: coh.activa,
        ordenPromocional: coh.ordenPromocional,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    }
  }

  const configRef = doc(db, 'config', 'institucional');
  const configSnap = await getDoc(configRef);
  if (!configSnap.exists()) {
    batch.set(configRef, {
      youtubeHeroUrl: currentConfig.youtubeHeroUrl,
      yapeNumero: currentConfig.yapeNumero,
      yapeTitular: currentConfig.yapeTitular,
      plinNumero: currentConfig.plinNumero,
      plinTitular: currentConfig.plinTitular,
      bancoNombre: currentConfig.bancoNombre,
      bancoCuenta: currentConfig.bancoCuenta,
      bancoCci: currentConfig.bancoCci,
      bancoTitular: currentConfig.bancoTitular,
      politicaDominicalActiva: currentConfig.politicaDominicalActiva,
      flyersPorCurso: currentConfig.flyersPorCurso ?? {},
      logoPersonalizadoDataUrl: currentConfig.logoPersonalizadoDataUrl ?? '',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'cohortes');
  }
}

export async function createCohorteAdmin(
  cohorte: Omit<Cohorte, 'isFromFirestore'>,
): Promise<void> {
  const path = `cohortes/${cohorte.id}`;
  try {
    await setDoc(doc(db, 'cohortes', cohorte.id), {
      id: cohorte.id,
      cursoId: cohorte.cursoId,
      cursoTitulo: cohorte.cursoTitulo,
      diaEtiqueta: cohorte.diaEtiqueta,
      fechas: cohorte.fechas,
      bloqueHorario: cohorte.bloqueHorario,
      docente: cohorte.docente,
      aforoMaximo: cohorte.aforoMaximo,
      cuposDisponibles: cohorte.cuposDisponibles,
      precioSoles: cohorte.precioSoles,
      modalidad: cohorte.modalidad,
      activa: cohorte.activa,
      ordenPromocional: cohorte.ordenPromocional,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveConfigInstitucionalAdmin(
  config: ConfigInstitucional,
): Promise<void> {
  const path = 'config/institucional';
  try {
    await setDoc(doc(db, 'config', 'institucional'), {
      youtubeHeroUrl: config.youtubeHeroUrl.trim().slice(0, 300),
      yapeNumero: config.yapeNumero.trim().slice(0, 40),
      yapeTitular: config.yapeTitular.trim().slice(0, 120),
      plinNumero: config.plinNumero.trim().slice(0, 40),
      plinTitular: config.plinTitular.trim().slice(0, 120),
      bancoNombre: config.bancoNombre.trim().slice(0, 80),
      bancoCuenta: config.bancoCuenta.trim().slice(0, 60),
      bancoCci: config.bancoCci.trim().slice(0, 60),
      bancoTitular: config.bancoTitular.trim().slice(0, 120),
      politicaDominicalActiva: Boolean(config.politicaDominicalActiva),
      flyersPorCurso: config.flyersPorCurso ?? {},
      logoPersonalizadoDataUrl: (config.logoPersonalizadoDataUrl ?? '').slice(0, 180000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
