import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Sparkles, Upload } from 'lucide-react';

interface LogoCanvasToolProps {
  currentLogoDataUrl: string;
  externalSourceDataUrl?: string | null;
  onApplyLogo: (compactDataUrl: string) => void;
  onResetLogo: () => void;
}

export const LogoCanvasTool: React.FC<LogoCanvasToolProps> = ({
  currentLogoDataUrl,
  externalSourceDataUrl,
  onApplyLogo,
  onResetLogo,
}) => {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [threshold, setThreshold] = useState(55);
  const [feather, setFeather] = useState(18);
  const [statusNote, setStatusNote] = useState('');
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!externalSourceDataUrl) return;
    const img = new Image();
    img.onload = () => {
      setSourceImage(img);
      setStatusNote(
        'Logo importado desde tu carpeta de Google Drive. Ajusta el umbral si tiene fondo oscuro y pulsa "Aplicar al sitio".',
      );
    };
    img.src = externalSourceDataUrl;
  }, [externalSourceDataUrl]);

  const loadSampleDarkLogo = () => {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 360;
    sampleCanvas.height = 360;
    const ctx = sampleCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0B131E';
    ctx.fillRect(0, 0, 360, 360);
    ctx.beginPath();
    ctx.arc(180, 180, 145, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineWidth = 42;
    ctx.strokeStyle = '#538BA8';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(180, 180, 145, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.lineWidth = 42;
    ctx.strokeStyle = '#F7B519';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(180, 180, 108, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#0D1B2A';
    ctx.font = '800 58px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TECCI', 180, 184);

    const img = new Image();
    img.onload = () => {
      setSourceImage(img);
      setStatusNote('Muestra con fondo oscuro cargada. Ajusta el umbral y aplica o descarga PNG.');
    };
    img.src = sampleCanvas.toDataURL('image/png');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setSourceImage(img);
        setStatusNote(`Archivo "${file.name}" procesado en HTML5 Canvas.`);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!sourceImage || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(sourceImage.width, sourceImage.height));
    const w = Math.max(1, Math.round(sourceImage.width * scale));
    const h = Math.max(1, Math.round(sourceImage.height * scale));
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(sourceImage, 0, 0, w, h);

    if (threshold > 0) {
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a === 0) continue;

        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
        const maxChan = Math.max(r, g, b);
        const minChan = Math.min(r, g, b);
        const saturation = maxChan === 0 ? 0 : (maxChan - minChan) / maxChan;

        if (luminance < threshold && saturation < 0.45) {
          data[i + 3] = 0;
        } else if (feather > 0 && luminance < threshold + feather && saturation < 0.45) {
          const ratio = (luminance - threshold) / feather;
          data[i + 3] = Math.round(a * Math.max(0, Math.min(1, ratio)));
        }
      }

      ctx.putImageData(imageData, 0, 0);
    }
  }, [sourceImage, threshold, feather]);

  const handleApplyToSite = () => {
    if (!previewCanvasRef.current) return;
    const compactCanvas = document.createElement('canvas');
    const src = previewCanvasRef.current;
    const maxCompact = 180;
    const ratio = Math.min(1, maxCompact / Math.max(src.width, src.height));
    compactCanvas.width = Math.max(1, Math.round(src.width * ratio));
    compactCanvas.height = Math.max(1, Math.round(src.height * ratio));
    const ctx = compactCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, 0, 0, compactCanvas.width, compactCanvas.height);
    const dataUrl = compactCanvas.toDataURL('image/png');
    onApplyLogo(dataUrl);
    setStatusNote(
      'Logo transparente aplicado al borrador. Pulsa "Guardar Configuración" para publicarlo en todo el sitio.',
    );
  };

  const handleDownloadPng = () => {
    if (!previewCanvasRef.current) return;
    const link = document.createElement('a');
    link.download = 'tecci-logo-transparente.png';
    link.href = previewCanvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="p-6 bg-[#F7FAFC] border border-[#538BA8]/35 rounded-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0D1B2A]">
            Herramienta HTML5 Canvas · Logo Transparente
          </h4>
          <p className="text-xs text-[#1E425E] mt-1">
            Carga tu logo desde Google Drive o desde tu PC para eliminar el fondo oscuro, aplicarlo
            a la web y descargarlo en PNG transparente (pon el umbral en 0 si ya es transparente).
          </p>
        </div>
        <button
          type="button"
          onClick={loadSampleDarkLogo}
          className="min-h-[38px] px-4 rounded-full bg-white border border-[#538BA8] text-[#16324A] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DCECF4] cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#538BA8]" />
          <span>Probar con muestra oscura</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-6 space-y-4">
          <label className="flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-xl border border-dashed border-[#538BA8]/60 bg-white text-xs font-bold text-[#16324A] hover:bg-[#DCECF4]/40 transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-[#538BA8]" />
            <span>Subir archivo local de logotipo (PNG / JPG / WebP)</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>

          <div className="space-y-3 bg-white p-4 rounded-xl border border-[#538BA8]/25">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-[#16324A]">
                <span>Umbral de fondo oscuro (0 = sin recorte)</span>
                <span className="tabular-nums font-bold text-[#0D1B2A]">{threshold}</span>
              </div>
              <input
                type="range"
                min={0}
                max={140}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-[#538BA8]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-[#16324A]">
                <span>Suavizado de bordes</span>
                <span className="tabular-nums font-bold text-[#0D1B2A]">{feather}</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                className="w-full accent-[#F7B519]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!sourceImage}
              onClick={handleApplyToSite}
              className="min-h-[42px] px-5 rounded-full bg-[#22C55E] disabled:bg-[#DCECF4] disabled:text-[#1E425E] text-[#0D1B2A] font-extrabold text-xs uppercase tracking-[0.04em] cursor-pointer"
            >
              Aplicar al sitio
            </button>
            <button
              type="button"
              disabled={!sourceImage}
              onClick={handleDownloadPng}
              className="min-h-[42px] px-4 rounded-full bg-white border border-[#538BA8] disabled:opacity-50 text-[#16324A] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-[#DCECF4] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PNG</span>
            </button>
            {currentLogoDataUrl && (
              <button
                type="button"
                onClick={onResetLogo}
                className="min-h-[42px] px-4 rounded-full bg-white border border-red-300 text-red-700 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-red-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar oficial</span>
              </button>
            )}
          </div>
        </div>

        <div className="md:col-span-6">
          <div
            className="rounded-2xl border border-[#538BA8]/35 min-h-[210px] flex items-center justify-center p-4 overflow-hidden"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #DCECF4 25%, transparent 25%), linear-gradient(-45deg, #DCECF4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #DCECF4 75%), linear-gradient(-45deg, transparent 75%, #DCECF4 75%)',
              backgroundSize: '18px 18px',
              backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
              backgroundColor: '#FFFFFF',
            }}
          >
            {sourceImage ? (
              <canvas
                ref={previewCanvasRef}
                className="max-w-full max-h-[190px] object-contain rounded-xl"
              />
            ) : currentLogoDataUrl ? (
              <img
                src={currentLogoDataUrl}
                alt="Logo personalizado actual"
                className="max-w-[160px] max-h-[160px] object-contain rounded-full"
              />
            ) : (
              <p className="text-xs font-semibold text-[#1E425E] bg-white/90 px-4 py-2 rounded-full border border-[#538BA8]/25">
                Vista previa transparente HTML5 Canvas
              </p>
            )}
          </div>
        </div>
      </div>

      {statusNote && (
        <p className="text-xs font-semibold text-[#0D1B2A] bg-[#DCECF4]/70 border border-[#538BA8]/40 rounded-xl px-4 py-2.5">
          {statusNote}
        </p>
      )}
    </div>
  );
};
