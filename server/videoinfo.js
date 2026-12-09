// Video dosyasının biçimini (codec) ffmpeg olmadan, dosyanın baş ve sonundaki bilgi kutularından tahmin eder.
// MP4/MOV dosyalarında "stsd" içinde avc1 (H.264) ya da hvc1/hev1 (HEVC, H.265) gibi işaretler bulunur.
const fs = require('fs');

const H264_PROFILES = { 66: 'Baseline', 77: 'Main', 88: 'Extended', 100: 'High', 110: 'High 10', 122: 'High 4:2:2', 244: 'High 4:4:4' };

function readChunks(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const N = 4 * 1024 * 1024;
    const head = Buffer.alloc(Math.min(N, size));
    fs.readSync(fd, head, 0, head.length, 0);
    if (size <= N) return [head];
    const tail = Buffer.alloc(Math.min(N, size - head.length));
    fs.readSync(fd, tail, 0, tail.length, size - tail.length);
    return [head, tail];
  } finally {
    fs.closeSync(fd);
  }
}

function probe(file) {
  try {
    for (const buf of readChunks(file)) {
      for (const tag of ['hvc1', 'hev1', 'avc1', 'avc3', 'vp09', 'av01']) {
        let i = buf.indexOf(tag);
        while (i >= 4) {
          // Örnek girişi: [boyut(4)][tür(4)] 6 ayrılmış + 2 veri başvurusu + 16 önceden tanımlı + genişlik(2) + yükseklik(2)
          const boxSize = buf.readUInt32BE(i - 4);
          if (boxSize > 80 && boxSize < 100000 && i + 32 <= buf.length) {
            const width = buf.readUInt16BE(i + 4 + 24);
            const height = buf.readUInt16BE(i + 4 + 26);
            if (width > 0 && height > 0 && width <= 16384 && height <= 16384) {
              const info = { codec: tag.startsWith('hv') || tag === 'hev1' ? 'hevc' : tag.startsWith('avc') ? 'h264' : tag === 'vp09' ? 'vp9' : 'av1', width, height };
              if (info.codec === 'h264') {
                const c = buf.indexOf('avcC', i);
                if (c > 0 && c < i + boxSize && c + 6 < buf.length) {
                  const p = buf[c + 5];
                  info.profile = H264_PROFILES[p] || String(p);
                  if (p === 110 || p === 122 || p === 244) info.risky = true; // 10 bit / 4:2:2 / 4:4:4: tarayıcılar çözemez
                }
              }
              if (info.codec === 'hevc') info.risky = true;
              return info;
            }
          }
          i = buf.indexOf(tag, i + 4);
        }
      }
    }
  } catch (e) { /* okunamadı */ }
  return null;
}

module.exports = { probe };
