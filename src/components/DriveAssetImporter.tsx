import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Wand2,
} from 'lucide-react';
import { OFFICIAL_COURSES } from '../data/tecciCatalog';
import {
  autoMatchDriveImages,
  extractDriveFolderId,
  fetchDriveImageDataUrl,
  listDriveFolderImages,
  TECCI_DRIVE_FOLDER_URL,
  type DriveImageFile,
} from '../services/googleDriveService';

interface DriveAssetImporterProps {
  driveAccessToken: string | null;
  flyersPorCurso: Record<string, string>;
  onConnectGoogleDrive: () => Promise<string | null>;
  onAuthExpired: () => void;
  onAssignCourseFlyer: (courseId: string, url: string) => void;
  onAssignBulkFlyers: (updates: Record<string, string>) => void;
  onLoadLogoIntoCanvas: (dataUrl: string) => void;
}

export const DriveAssetImporter: React.FC<DriveAssetImporterProps> = ({
  driveAccessToken,
  flyersPorCurso,
  onConnectGoogleDrive,
  onAuthExpired,
  onAssignCourseFlyer,
  onAssignBulkFlyers,
  onLoadLogoIntoCanvas,
}) => {
  const [folderUrl, setFolderUrl] = useState(TECCI_DRIVE_FOLDER_URL);
  const [files, setFiles] = useState<DriveImageFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [loadingLogoId, setLoadingLogoId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const loadFolder = async (token: string, rawInput = folderUrl) => {
    setErrorMsg('');
    setInfoMsg('');
    const folderId = extractDriveFolderId(rawInput);
    if (!folderId) {
      setErrorMsg('Pega una URL válida de carpeta de Google Drive o su ID.');
      return;
    }

    setLoading(true);
    try {
      const list = await listDriveFolderImages(folderId, token);
      setFiles(list);
      if (list.length === 0) {
        setInfoMsg(
          'No se encontraron imágenes en esta carpeta (ni en sus subcarpetas directas). Verifica que contenga archivos PNG/JPG/WebP y que tu cuenta tenga acceso.',
        );
      } else {
        setInfoMsg(
          `Se cargaron ${list.length} imagen${list.length > 1 ? 'es' : ''} desde Google Drive. Puedes auto-asignarlas o elegir curso manualmente.`,
        );
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        onAuthExpired();
        setErrorMsg('Tu sesión de Google Drive expiró. Conecta nuevamente con Google.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'No se pudo leer la carpeta de Google Drive.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (driveAccessToken && files.length === 0 && !loading) {
      void loadFolder(driveAccessToken, folderUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driveAccessToken]);

  const handleConnectAndLoad = async () => {
    setConnecting(true);
    setErrorMsg('');
    try {
      const token = await onConnectGoogleDrive();
      if (token) {
        await loadFolder(token, folderUrl);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Se canceló o bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo.',
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleSendLogoToCanvas = async (file: DriveImageFile) => {
    if (!driveAccessToken) {
      setErrorMsg('Conecta Google Drive primero.');
      return;
    }
    setLoadingLogoId(file.id);
    setErrorMsg('');
    try {
      const dataUrl = await fetchDriveImageDataUrl(file.id, driveAccessToken);
      onLoadLogoIntoCanvas(dataUrl);
      setInfoMsg(
        `Logo "${file.name}" cargado en la herramienta Canvas inferior. Ajusta el umbral si es necesario y pulsa "Aplicar al sitio" + "Guardar Configuración".`,
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        onAuthExpired();
        setErrorMsg('Tu sesión de Google Drive expiró. Vuelve a conectar con Google.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'No se pudo descargar el archivo de logo desde Drive.',
        );
      }
    } finally {
      setLoadingLogoId(null);
    }
  };

  const handleAutoAssign = async () => {
    if (files.length === 0) return;
    const { logoFile, courseMatches } = autoMatchDriveImages(files);

    const updates: Record<string, string> = {};
    Object.entries(courseMatches).forEach(([courseId, file]) => {
      updates[courseId] = file.renderUrl;
    });

    if (Object.keys(updates).length > 0) {
      onAssignBulkFlyers(updates);
    }

    if (logoFile && driveAccessToken) {
      await handleSendLogoToCanvas(logoFile);
    }

    const matchedCount = Object.keys(updates).length;
    setInfoMsg(
      `Auto-asignación completada: ${matchedCount} portada${matchedCount === 1 ? '' : 's'} de curso asignada${matchedCount === 1 ? '' : 's'}${logoFile ? ` + logo "${logoFile.name}" enviado al Canvas` : ''}. Recuerda pulsar "Guardar Configuración" al final para publicar los cambios.`,
    );
  };

  const getAssignedCourseId = (renderUrl: string): string => {
    const entry = Object.entries(flyersPorCurso).find(([, url]) => url === renderUrl);
    return entry ? entry[0] : '';
  };

  return (
    <div className="bg-white border border-[#538BA8]/35 rounded-2xl overflow-hidden shadow-xs">
      <div className="h-1 tecci-top-bar" />
      <div className="p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#538BA8]/20">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#538BA8]">
              <FolderOpen className="w-4 h-4" />
              <span>Google Drive · Activos Oficiales TECCI</span>
            </div>
            <h2 className="text-base font-bold text-[#0D1B2A]">
              Importar Logo y Flyers Promocionales desde tu Carpeta de Google Drive
            </h2>
            <p className="text-xs text-[#1E425E]">
              Asegúrate de que las imágenes en Drive tengan permiso &ldquo;Cualquier persona con el
              enlace puede ver&rdquo; para que los alumnos puedan ver las portadas en el catálogo.
            </p>
          </div>
        </div>

        {/* Folder URL input + Connect / Refresh */}
        <div className="flex flex-col lg:flex-row gap-3">
          <input
            type="url"
            value={folderUrl}
            onChange={(e) => setFolderUrl(e.target.value)}
            placeholder="https://drive.google.com/drive/folders/..."
            aria-label="URL de carpeta de Google Drive"
            className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-[#538BA8]/40 text-xs sm:text-sm text-[#0D1B2A] focus:outline-none focus:border-[#538BA8]"
          />

          {!driveAccessToken ? (
            <button
              type="button"
              disabled={connecting}
              onClick={() => void handleConnectAndLoad()}
              className="min-h-[46px] px-5 rounded-full bg-white border border-[#0D1B2A]/25 text-[#0D1B2A] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2.5 hover:bg-[#F7FAFC] transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>
                {connecting ? 'Conectando...' : 'Sign in with Google · Leer carpeta Drive'}
              </span>
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadFolder(driveAccessToken, folderUrl)}
                className="min-h-[46px] px-5 rounded-full bg-[#538BA8] text-white font-bold text-xs uppercase tracking-[0.04em] inline-flex items-center gap-2 hover:brightness-95 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'Leyendo Drive...' : 'Recargar carpeta'}</span>
              </button>
              {files.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleAutoAssign()}
                  className="min-h-[46px] px-5 rounded-full bg-[#F7B519] text-[#0D1B2A] font-extrabold text-xs uppercase tracking-[0.04em] inline-flex items-center gap-2 hover:brightness-95 cursor-pointer whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Auto-asignar Logo y Cursos</span>
                </button>
              )}
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="flex items-start gap-2 text-xs font-semibold text-[#0D1B2A] bg-[#DCECF4]/75 border border-[#538BA8]/40 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-[#538BA8]/25 bg-[#F7FAFC] p-4 space-y-3 animate-pulse"
              >
                <div className="aspect-[3/4] rounded-xl bg-[#DCECF4]/60" />
                <div className="h-3 rounded-full bg-[#DCECF4]/80 w-2/3" />
                <div className="h-9 rounded-xl bg-[#DCECF4]/60 w-full" />
              </div>
            ))}
          </div>
        )}

        {/* Drive Image Gallery & Assignment Controls */}
        {!loading && files.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {files.map((file) => {
              const assignedCourse = getAssignedCourseId(file.renderUrl);
              return (
                <div
                  key={file.id}
                  className="rounded-2xl border border-[#538BA8]/30 bg-[#F7FAFC] flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-2.5 pb-0">
                    <div className="aspect-[3/4] rounded-xl bg-white border border-[#538BA8]/20 overflow-hidden flex items-center justify-center">
                      <img
                        src={file.thumbnailLink || file.renderUrl}
                        alt={file.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 space-y-2.5">
                    <p
                      className="text-xs font-bold text-[#0D1B2A] truncate"
                      title={file.name}
                    >
                      {file.name}
                    </p>

                    <select
                      value={assignedCourse}
                      onChange={(e) => {
                        if (e.target.value) {
                          onAssignCourseFlyer(e.target.value, file.renderUrl);
                        }
                      }}
                      aria-label={`Asignar ${file.name} a un curso`}
                      className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#538BA8]/40 text-xs text-[#0D1B2A]"
                    >
                      <option value="">Asignar como portada de curso...</option>
                      {OFFICIAL_COURSES.map((course) => (
                        <option key={course.id} value={course.id}>
                          {String(course.orderNumber).padStart(2, '0')}. {course.title}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={loadingLogoId === file.id}
                      onClick={() => void handleSendLogoToCanvas(file)}
                      className="w-full min-h-[38px] px-3 rounded-full bg-white border border-[#538BA8] text-[#16324A] font-bold text-[11px] uppercase tracking-[0.04em] inline-flex items-center justify-center gap-1.5 hover:bg-[#DCECF4] transition-colors cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#538BA8]" />
                      <span>
                        {loadingLogoId === file.id
                          ? 'Cargando en Canvas...'
                          : 'Usar como Logo TECCI (Canvas)'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
