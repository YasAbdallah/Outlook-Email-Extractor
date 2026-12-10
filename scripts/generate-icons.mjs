import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Gerador determinístico de ícones PNG. Não depende de bibliotecas externas.
const SIZE = 128;
const BG = [37, 99, 235, 255];
const FG = [255, 255, 255, 255];

const pixels = Array.from({ length: SIZE * SIZE }, () => [0, 0, 0, 0]);

function set(x, y, color) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  pixels[y * SIZE + x] = color;
}

function rect(x0, y0, x1, y1, color) {
  for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) set(x, y, color);
}

function line(x0, y0, x1, y1, color, thickness = 4) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i += 1) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    for (let dy = 0; dy < thickness; dy += 1) for (let dx = 0; dx < thickness; dx += 1) set(x + dx, y + dy, color);
  }
}

// Fundo com cantos levemente arredondados.
for (let y = 0; y < SIZE; y += 1) {
  for (let x = 0; x < SIZE; x += 1) {
    const radius = 24;
    const cx = x < radius ? radius : x > SIZE - 1 - radius ? SIZE - 1 - radius : x;
    const cy = y < radius ? radius : y > SIZE - 1 - radius ? SIZE - 1 - radius : y;
    if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) set(x, y, BG);
  }
}

// Envelope estilizado.
rect(26, 40, 102, 88, FG);
rect(30, 44, 98, 84, BG);
line(30, 46, 64, 72, FG, 4);
line(98, 46, 64, 72, FG, 4);

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  typeBytes.copy(out, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 8 + data.length);
  return out;
}

function makePng(targetSize) {
  const raw = Buffer.alloc(targetSize * (targetSize * 4 + 1));
  let offset = 0;
  for (let y = 0; y < targetSize; y += 1) {
    raw[offset] = 0;
    offset += 1;
    for (let x = 0; x < targetSize; x += 1) {
      const sourceX = Math.floor((x * SIZE) / targetSize);
      const sourceY = Math.floor((y * SIZE) / targetSize);
      const color = pixels[sourceY * SIZE + sourceX];
      raw[offset++] = color[0];
      raw[offset++] = color[1];
      raw[offset++] = color[2];
      raw[offset++] = color[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(targetSize, 0);
  ihdr.writeUInt32BE(targetSize, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = resolve(process.cwd(), 'public', 'icons');
mkdirSync(outDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  writeFileSync(resolve(outDir, `icon-${size}.png`), makePng(size));
  console.log(`icons/icon-${size}.png`);
}
