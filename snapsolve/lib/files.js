// 파일 읽기: 이미지 · PDF · PPT(.pptx). PPTX는 압축 파일이라 브라우저 기본 기능(DecompressionStream)으로 직접 풀어요.
import { blobToDataUrl } from './capture.js';

export const MAX_SIDE = 1568; // 큰 이미지는 이 크기로 줄여서 보냄 (글씨는 읽히고 요청은 가볍게)

export async function shrink(dataUrl, max = MAX_SIDE) {
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  if (k >= 1 && /^data:image\/(png|jpeg|webp|gif)/.test(dataUrl)) return dataUrl;
  const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return blobToDataUrl(await c.convertToBlob({ type: 'image/jpeg', quality: .9 }));
}

// ---- ZIP 읽기 (중앙 디렉터리 → 파일별 압축 해제) ----
async function unzip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('PPTX 파일이 아니거나 손상됐어요.');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const files = {};
  const dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    files[name] = { method, csize, off }; p += 46 + nlen + xlen + clen;
  }
  return {
    names: Object.keys(files),
    async get(name) {
      const f = files[name]; if (!f) return null;
      const lnl = dv.getUint16(f.off + 26, true), lxl = dv.getUint16(f.off + 28, true), start = f.off + 30 + lnl + lxl;
      const data = u8.subarray(start, start + f.csize);
      if (f.method === 0) return data.slice();
      if (f.method !== 8) throw new Error('지원하지 않는 압축 방식이에요.');
      const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(ds).arrayBuffer());
    },
    async text(name) { const d = await this.get(name); return d ? new TextDecoder().decode(d) : null; },
  };
}

const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
// 슬라이드 XML에서 문단별 글자 뽑기 (표 칸은 | 로 구분)
function slideText(doc) {
  const out = [];
  for (const tbl of doc.getElementsByTagNameNS(A, 'tbl')) { const rows = []; for (const tr of tbl.getElementsByTagNameNS(A, 'tr')) rows.push([...tr.getElementsByTagNameNS(A, 'tc')].map(tc => [...tc.getElementsByTagNameNS(A, 't')].map(t => t.textContent).join('').trim()).join(' | ')); out.push(rows.join('\n')); tbl.parentNode.removeChild(tbl); }
  for (const p of doc.getElementsByTagNameNS(A, 'p')) { const t = [...p.getElementsByTagNameNS(A, 't')].map(x => x.textContent).join(''); if (t.trim()) out.push(t); }
  return out.join('\n');
}

export async function readPptx(file, { maxImages = 16 } = {}) {
  const z = await unzip(await file.arrayBuffer());
  const slideNames = z.names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
  if (!slideNames.length) throw new Error('슬라이드를 찾지 못했어요. .pptx 파일인지 확인해 주세요 (예전 .ppt는 PowerPoint에서 .pptx로 저장해 주세요).');
  const slides = []; let imgCount = 0;
  for (const name of slideNames) {
    const num = +name.match(/slide(\d+)\.xml/)[1];
    const text = slideText(xml(await z.text(name)));
    // 발표자 노트 · 이미지 (슬라이드 관계 파일에서)
    let notes = '', images = [];
    const rels = await z.text(name.replace('slides/', 'slides/_rels/') + '.rels');
    if (rels) {
      for (const r of xml(rels).getElementsByTagName('Relationship')) {
        const target = r.getAttribute('Target') || '', type = r.getAttribute('Type') || '';
        const path = 'ppt/' + target.replace(/^\.\.\//, '').replace(/^\/ppt\//, '');
        if (/notesSlide$/.test(type)) { const nt = await z.text(path); if (nt) notes = slideText(xml(nt)).replace(/^\d+$/m, '').trim(); }
        if (/\/image$/.test(type) && /\.(png|jpe?g|gif|webp|bmp)$/i.test(path) && imgCount < maxImages) {
          const data = await z.get(path); if (!data || data.length < 3000) continue; // 아주 작은 장식 그림은 건너뜀
          const ext = path.split('.').pop().toLowerCase(), mime = ext === 'jpg' ? 'image/jpeg' : 'image/' + ext;
          try { images.push(await shrink(await blobToDataUrl(new Blob([data], { type: mime })))); imgCount++; } catch (e) {}
        }
      }
    }
    slides.push({ num, text, notes, images });
  }
  return slides;
}

export async function readFile(file) {
  const name = file.name || '파일';
  if (/^image\//.test(file.type)) return { kind: 'image', name, images: [await shrink(await blobToDataUrl(file))] };
  if (file.type === 'application/pdf' || /\.pdf$/i.test(name)) {
    if (file.size > 30 * 1024 * 1024) throw new Error('PDF가 너무 커요 (30MB까지).');
    const url = await blobToDataUrl(file); return { kind: 'pdf', name, pdf: url.replace(/^data:[^,]*,/, 'data:application/pdf;base64,') };
  }
  if (/\.pptx$/i.test(name) || /presentationml/.test(file.type)) return { kind: 'pptx', name, slides: await readPptx(file) };
  if (/\.ppt$/i.test(name)) throw new Error('예전 .ppt 형식은 읽을 수 없어요. PowerPoint나 Keynote에서 .pptx나 PDF로 저장한 뒤 넣어 주세요.');
  throw new Error('이미지 · PDF · PPTX 파일만 넣을 수 있어요.');
}
