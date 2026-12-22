import { OFFICIAL_COURSES } from '../data/tecciCatalog';

export const TECCI_DRIVE_FOLDER_ID = '1g6wLT90unn70av-_cgmAjb53vh5SFEWL';
export const TECCI_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1g6wLT90unn70av-_cgmAjb53vh5SFEWL?usp=drive_link';

export interface DriveImageFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink?: string;
  renderUrl: string;
}

export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch?.[1]) return idMatch[1];
  if (/^[a-zA-Z0-9_-]{15,80}$/.test(trimmed)) return trimmed;
  return null;
}

export function normalizeDriveImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1200`;
  }
  const ucMatch = trimmed.match(/drive\.google\.com\/(?:uc|open)\?.*id=([a-zA-Z0-9_-]+)/);
  if (ucMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${ucMatch[1]}&sz=w1200`;
  }
  return trimmed;
}

export function buildDriveRenderUrl(fileId: string, width = 1200): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
}

async function queryDriveFolder(
  folderId: string,
  accessToken: string,
  mimeFilter: 'images' | 'folders',
): Promise<Array<{ id: string; name: string; mimeType: string; thumbnailLink?: string; webViewLink?: string }>> {
  const q =
    mimeFilter === 'images'
      ? `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`
      : `'${folderId}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'`;

  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,mimeType,thumbnailLink,webViewLink)',
    pageSize: '100',
    orderBy: 'name',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error al consultar Google Drive (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      thumbnailLink?: string;
      webViewLink?: string;
    }>;
  };
  return data.files ?? [];
}

/** Lists all image files inside the target Google Drive folder (plus 1 level of subfolders). */
export async function listDriveFolderImages(
  folderId: string,
  accessToken: string,
): Promise<DriveImageFile[]> {
  const [rootImages, subfolders] = await Promise.all([
    queryDriveFolder(folderId, accessToken, 'images'),
    queryDriveFolder(folderId, accessToken, 'folders'),
  ]);

  const allRaw = [...rootImages];

  // Also scan direct subfolders (e.g., Logo/, Cursos/) in parallel
  if (subfolders.length > 0) {
    const subResults = await Promise.all(
      subfolders.slice(0, 8).map((sf) => queryDriveFolder(sf.id, accessToken, 'images')),
    );
    subResults.forEach((list) => allRaw.push(...list));
  }

  const uniqueMap = new Map<string, DriveImageFile>();
  allRaw.forEach((f) => {
    uniqueMap.set(f.id, {
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      thumbnailLink: f.thumbnailLink,
      webViewLink: f.webViewLink,
      renderUrl: buildDriveRenderUrl(f.id, 1200),
    });
  });

  return Array.from(uniqueMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

/** Downloads binary image bytes from Google Drive via Bearer token for CORS-safe HTML5 Canvas processing. */
export async function fetchDriveImageDataUrl(
  fileId: string,
  accessToken: string,
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!res.ok) {
    throw new Error(`No se pudo descargar la imagen desde Google Drive (${res.status}).`);
  }
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Error al leer los bytes de la imagen.'));
    reader.readAsDataURL(blob);
  });
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const COURSE_KEYWORDS: Record<string, string[]> = {
  'ia-creativa-jovenes': ['sab 01', 'sab01', 'notebooklm', 'jovenes', 'creativa', 'musica', 'gemini'],
  'scratch-turbowarp': ['sab 02', 'sab02', 'scratch', 'turbowarp', 'cuentos', 'kids'],
  'python-desde-cero': ['sab 03', 'sab03', 'desde cero', 'cero', 'python cero', 'logica'],
  'ia-practica-oficinistas': ['sab 04', 'sab04', 'dom 01', 'dom01', 'oficinistas', 'profesionales', 'simplifica'],
  'ia-practica-profesores': ['sab 05', 'sab05', 'profesores', 'instructores', 'labor docente'],
  'python-videojuegos': ['dom 02', 'dom02', 'videojuegos', 'pygame', 'arcade', 'gaming'],
  'python-analisis-datos': ['datos', 'analisis', 'pandas', 'numpy', 'seaborn', 'estadistica'],
  'python-automatizacion-pc': ['automatizacion pc', 'automatizaciones', 'pc', 'excel', 'pdf', 'scraping'],
  'python-nube-aws-gcp': ['nube', 'aws', 'gcp', 'cloud', 'lambda', 'boto3'],
  'python-ia-agentica': ['agentic', 'agentes', 'langchain', 'crewai', 'autogen', 'sistemas agenticos'],
  'odoo-18-ia-n8n': ['odoo', 'n8n', 'erp', 'ocr', 'facturas'],
  'ia-aplicada-docentes-4m': ['aplicada', '4 modulos', 'prompts', 'docentes 4', 'no code'],
};

export interface AutoMatchResult {
  logoFile: DriveImageFile | null;
  courseMatches: Record<string, DriveImageFile>;
}

/** Suggests automatic mapping between Google Drive filenames, TECCI logo, and the 12 official courses. */
export function autoMatchDriveImages(files: DriveImageFile[]): AutoMatchResult {
  let logoFile: DriveImageFile | null = null;
  const courseMatches: Record<string, DriveImageFile> = {};
  const usedIds = new Set<string>();

  // 1. Detect TECCI logo first
  for (const file of files) {
    const norm = normalizeForMatch(file.name);
    if (norm.includes('logo') || norm.includes('isotipo') || norm === 'tecci' || norm.startsWith('tecci ')) {
      logoFile = file;
      usedIds.add(file.id);
      break;
    }
  }

  // 2. Score each remaining image against the 12 courses
  for (const course of OFFICIAL_COURSES) {
    const keywords = COURSE_KEYWORDS[course.id] ?? [];
    let bestFile: DriveImageFile | null = null;
    let bestScore = 0;

    for (const file of files) {
      if (usedIds.has(file.id)) continue;
      const norm = normalizeForMatch(file.name);
      let score = 0;

      for (const kw of keywords) {
        if (norm.includes(kw)) {
          score += kw.length > 5 ? 4 : 2;
        }
      }

      // Check leading course number like "01_" or "12-"
      const numStr = String(course.orderNumber).padStart(2, '0');
      if (norm.startsWith(`${numStr} `) || norm.startsWith(`${course.orderNumber} `)) {
        score += 3;
      }

      if (score > bestScore) {
        bestScore = score;
        bestFile = file;
      }
    }

    if (bestFile && bestScore >= 2) {
      courseMatches[course.id] = bestFile;
      usedIds.add(bestFile.id);
    }
  }

  return { logoFile, courseMatches };
}
