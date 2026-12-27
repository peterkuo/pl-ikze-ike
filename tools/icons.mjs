// Custom twin-pillar IKE vs IKZE shield icon in #345747 & #f5f3ec.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = x / n;
      const ny = y / n;
      // Outer rounded square / border frame + twin rising pillars (IKE taller left, IKZE + tax shield accent right)
      const inFrame = nx >= 0.14 && nx <= 0.86 && ny >= 0.14 && ny <= 0.86;
      const isLeftPillar = nx >= 0.25 && nx <= 0.45 && ny >= 0.28 && ny <= 0.74;
      const isRightPillar = nx >= 0.55 && nx <= 0.75 && ny >= 0.42 && ny <= 0.74;
      const isTaxCap = nx >= 0.55 && nx <= 0.75 && ny >= 0.24 && ny <= 0.36;
      const isBaseLine = nx >= 0.20 && nx <= 0.80 && ny >= 0.76 && ny <= 0.80;

      let rgb = 0x345747;
      if (isLeftPillar || isRightPillar || isBaseLine) {
        rgb = 0xf5f3ec;
      } else if (isTaxCap) {
        rgb = 0xd7b36a;
      } else if (!inFrame) {
        rgb = 0x2c4a3c;
      }
      data.writeUIntBE(rgb, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
