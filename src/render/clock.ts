/**
 * Renderização em Canvas 2D — SÓ para o relógio e a linha do tempo.
 * Toda interação é DOM. Nenhuma lógica de jogo aqui.
 */

/* Paleta "Sala de crise": tinta → carmim → carmim escuro.
   Bom = tinta (no prazo, sem alarde), apertando = carmim,
   crítico = carmim escuro. Nunca navy/teal/âmbar. */
const INK = '#111111';
const CARMINE = '#B91C1C';
const CARMINE_DARK = '#7F1D1D';
const TRACK = '#E7E5E4';
const MUTED = '#78716C';
const MONO = `ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace`;

/** Desenha o relógio circular de 72h em um <canvas>. */
export function drawClock(
  canvas: HTMLCanvasElement,
  hoursRemaining: number,
  totalHours: number,
): void {
  const dpr = window.devicePixelRatio || 1;
  const size = canvas.clientWidth || 180;
  if (canvas.width !== size * dpr) {
    canvas.width = size * dpr;
    canvas.height = size * dpr;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;
  const fraction = Math.max(0, hoursRemaining / totalHours);
  const color = fraction > 0.5 ? INK : fraction > 0.25 ? CARMINE : CARMINE_DARK;

  // Trilha
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = TRACK;
  ctx.lineWidth = 10;
  ctx.stroke();

  // Arco do tempo restante
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fraction);
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Marcas de 12h
  ctx.fillStyle = MUTED;
  for (let i = 0; i < 6; i++) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / 6;
    const x1 = cx + Math.cos(angle) * (radius - 16);
    const y1 = cy + Math.sin(angle) * (radius - 16);
    const x2 = cx + Math.cos(angle) * (radius - 20);
    const y2 = cy + Math.sin(angle) * (radius - 20);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = MUTED;
    ctx.stroke();
  }

  // Texto central — números tabulares em mono, como um carimbo de prazo.
  ctx.fillStyle = '#111111';
  ctx.font = `800 ${Math.round(size * 0.22)}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${hoursRemaining}h`, cx, cy - size * 0.06);
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.round(size * 0.068)}px ${MONO}`;
  ctx.fillText(
    fraction > 0.5 ? 'DENTRO DO PRAZO' : fraction > 0.25 ? 'PRAZO APERTANDO' : 'PRAZO CRÍTICO',
    cx,
    cy + size * 0.14,
  );
}

export interface TimelineDot {
  hour: number;
  quality: 'boa' | 'ruim' | 'neutra';
  label: string;
}

/** Desenha a linha do tempo das decisões (0–72h) em um <canvas>. */
export function drawTimeline(
  canvas: HTMLCanvasElement,
  dots: TimelineDot[],
  totalHours: number,
): void {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 600;
  const height = 64;
  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = 16;
  const y = height / 2;
  const xFor = (hour: number) =>
    pad + ((width - pad * 2) * hour) / totalHours;

  // Linha base
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(width - pad, y);
  ctx.strokeStyle = TRACK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Rótulos das extremidades
  ctx.fillStyle = MUTED;
  ctx.font = `700 11px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('0h — incidente', pad, y - 18);
  ctx.textAlign = 'right';
  ctx.fillText('72h — prazo', width - pad, y - 18);

  // Pontos das decisões — acerto = tinta, erro = carmim, neutra = cinza.
  const colors = { boa: INK, ruim: CARMINE, neutra: MUTED } as const;
  dots.forEach((dot, i) => {
    const x = xFor(dot.hour);
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = colors[dot.quality];
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#FAFAF9';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.font = `700 10px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`D${i + 1}`, x, y + 20);
  });
}
