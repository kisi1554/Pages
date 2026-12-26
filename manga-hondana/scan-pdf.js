/* スキャンPDF（1ページ＝画像）から、ページの画像を取り出す小さな読み取り器。
 * PDF全体をメモリに載せず、必要な場所だけ Blob.slice で読む（100MB 前後の本でも軽い）。
 * 対応: JPEG / Flate / CCITT(G3・G4) / マスクつき画像 / 複数画像の重ね合わせ / ページ回転
 * 非対応: 文字や線を描いて作られたPDF、JBIG2、パスワードつき（わかる言葉でエラーにする）
 */
(function () {
  "use strict";

  const NEED = { need: true };                      // バッファが足りない（読み足して やり直す）
  const MAX_SIDE = 2600;                            // 合成したページの長辺の上限(px)
  class PdfError extends Error {}

  /* ---------- 字句・構文 ----------
   * 名前 → "/Name" / 参照 → {num,gen} / 文字列 → {str} / 演算子 → {op} / 辞書 → {dict:{}}  */
  const WS = new Uint8Array(256), DELIM = new Uint8Array(256);
  [0, 9, 10, 12, 13, 32].forEach(c => { WS[c] = 1; DELIM[c] = 1; });
  for (const c of "()<>[]{}/%") DELIM[c.charCodeAt(0)] = 1;

  class Parser {
    constructor(buf, pos, final, refs) {
      this.b = buf; this.p = pos || 0; this.final = final; this.refs = refs !== false;
    }
    end() { if (!this.final) throw NEED; return undefined; }
    skip() {
      const b = this.b;
      for (;;) {
        while (this.p < b.length && WS[b[this.p]]) this.p++;
        if (b[this.p] !== 37) return;
        while (this.p < b.length && b[this.p] !== 10 && b[this.p] !== 13) this.p++;
      }
    }
    word() {
      const s = this.p, b = this.b;
      while (this.p < b.length && !DELIM[b[this.p]]) this.p++;
      if (this.p >= b.length) this.end();
      let r = "";
      for (let i = s; i < this.p; i++) r += String.fromCharCode(b[i]);
      return r;
    }
    next() {                                        // 終わりなら undefined
      this.skip();
      const b = this.b;
      if (this.p >= b.length) return this.end();
      const c = b[this.p];
      if (c === 47) {
        this.p++;
        return "/" + this.word().replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      }
      if (c === 40) return this.literal();
      if (c === 60) {
        if (this.p + 1 >= b.length) return this.end();
        if (b[this.p + 1] === 60) { this.p += 2; return this.dict(); }
        return this.hex();
      }
      if (c === 91) {
        this.p++;
        const a = [];
        for (;;) {
          const v = this.next();
          if (v === undefined || v.op === "]") return a;
          a.push(v);
        }
      }
      if (c === 93) { this.p++; return { op: "]" }; }
      if (c === 62) { this.p += 2; return { op: ">>" }; }
      if (DELIM[c]) { this.p++; return { op: String.fromCharCode(c) }; }
      const w = this.word();
      if (/^[+-]?(\d+\.?\d*|\.\d+)/.test(w)) {
        const n = parseFloat(w);
        if (this.refs && /^\d+$/.test(w)) {          // 「12 0 R」かどうか先を見る
          const save = this.p;
          this.skip();
          if (this.p >= b.length) this.end();
          if (b[this.p] >= 48 && b[this.p] <= 57) {
            const g = this.word();
            this.skip();
            if (this.p + 1 >= b.length) this.end();
            if (/^\d+$/.test(g) && b[this.p] === 82 && (this.p + 1 >= b.length || DELIM[b[this.p + 1]])) {
              this.p++;
              return { num: n, gen: +g };
            }
          }
          this.p = save;
        }
        return n;
      }
      if (w === "true") return true;
      if (w === "false") return false;
      if (w === "null") return null;
      return { op: w };
    }
    dict() {
      const d = Object.create(null);
      for (;;) {
        const k = this.next();
        if (k === undefined || k && k.op === ">>") return { dict: d };
        if (typeof k !== "string") continue;
        const v = this.next();
        if (v && v.op === ">>") return { dict: d };
        d[k.slice(1)] = v;
      }
    }
    literal() {
      const b = this.b, out = [];
      let depth = 1;
      this.p++;
      while (this.p < b.length) {
        let c = b[this.p++];
        if (c === 92) {
          c = b[this.p++];
          if (c >= 48 && c <= 55) {
            let o = c - 48;
            for (let i = 0; i < 2 && b[this.p] >= 48 && b[this.p] <= 55; i++) o = o * 8 + b[this.p++] - 48;
            out.push(o & 255);
          } else if (c === 13) { if (b[this.p] === 10) this.p++; }
          else if (c !== 10) out.push({ 110: 10, 114: 13, 116: 9, 98: 8, 102: 12 }[c] || c);
          continue;
        }
        if (c === 40) depth++;
        if (c === 41 && --depth === 0) return { str: Uint8Array.from(out) };
        out.push(c);
      }
      this.end();
      return { str: Uint8Array.from(out) };
    }
    hex() {
      const b = this.b, h = [];
      this.p++;
      while (this.p < b.length && b[this.p] !== 62) {
        const v = parseInt(String.fromCharCode(b[this.p++]), 16);
        if (v === v) h.push(v);
      }
      if (this.p >= b.length) this.end();
      this.p++;
      const out = new Uint8Array((h.length + 1) >> 1);
      h.forEach((v, i) => { out[i >> 1] |= i & 1 ? v : v << 4; });
      return { str: out };
    }
  }

  /* ---------- 伸長 ---------- */
  async function inflate(bytes) {
    const ds = new DecompressionStream("deflate");
    const w = ds.writable.getWriter();
    w.write(bytes).catch(() => {});
    w.close().catch(() => {});
    const rd = ds.readable.getReader(), parts = [];
    let n = 0;
    try {
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        parts.push(value); n += value.length;
      }
    } catch (e) { if (!n) throw new PdfError("データが こわれています"); }   // 末尾のごみは無視
    const out = new Uint8Array(n);
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }

  function unpredict(src, parm) {
    const pred = parm.Predictor || 1;
    if (pred < 2) return src;
    const colors = parm.Colors || 1, bpc = parm.BitsPerComponent || 8, cols = parm.Columns || 1;
    const bpp = Math.max(1, colors * bpc >> 3), row = (colors * bpc * cols + 7) >> 3;
    if (pred === 2) {
      if (bpc === 8) for (let i = 0; i < src.length; i++) if (i % row >= bpp) src[i] += src[i - bpp];
      return src;
    }
    const rows = Math.ceil(src.length / (row + 1)), out = new Uint8Array(rows * row);
    for (let y = 0; y < rows; y++) {
      const t = src[y * (row + 1)], s = y * (row + 1) + 1, o = y * row;
      for (let x = 0; x < row; x++) {
        const a = x >= bpp ? out[o + x - bpp] : 0, u = y ? out[o + x - row] : 0;
        const c = x >= bpp && y ? out[o + x - row - bpp] : 0;
        let v = 0;
        if (t === 1) v = a;
        else if (t === 2) v = u;
        else if (t === 3) v = (a + u) >> 1;
        else if (t === 4) {
          const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
          v = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
        }
        out[o + x] = src[s + x] + v;
      }
    }
    return out;
  }

  function lzw(src, early) {
    const out = [];
    let table = [], bits = 9, acc = 0, n = 0, prev = null;
    const reset = () => { table = []; for (let i = 0; i < 256; i++) table.push([i]); table.push(null, null); bits = 9; prev = null; };
    reset();
    for (const byte of src) {
      acc = (acc << 8 | byte) & 0xffffff; n += 8;
      if (n < bits) continue;
      const code = acc >> (n - bits) & (1 << bits) - 1;
      n -= bits;
      if (code === 256) { reset(); continue; }
      if (code === 257) break;
      let e = table[code];
      if (!e) { if (!prev) break; e = prev.concat(prev[0]); }
      for (const v of e) out.push(v);
      if (prev) table.push(prev.concat(e[0]));
      prev = e;
      const size = table.length + early;
      bits = size >= 2048 ? 12 : size >= 1024 ? 11 : size >= 512 ? 10 : 9;
    }
    return Uint8Array.from(out);
  }

  /* ---------- CCITT（FAX）: 白黒スキャンでよく使われる ---------- */
  const fax = (function () {
    const WT = "00110101 000111 0111 1000 1011 1100 1110 1111 10011 10100 00111 01000 001000 000011 110100 110101 101010 101011 0100111 0001100 0001000 0010111 0000011 0000100 0101000 0101011 0010011 0100100 0011000 00000010 00000011 00011010 00011011 00010010 00010011 00010100 00010101 00010110 00010111 00101000 00101001 00101010 00101011 00101100 00101101 00000100 00000101 00001010 00001011 01010010 01010011 01010100 01010101 00100100 00100101 01011000 01011001 01011010 01011011 01001010 01001011 00110010 00110011 00110100";
    const WM = "11011 10010 010111 0110111 00110110 00110111 01100100 01100101 01101000 01100111 011001100 011001101 011010010 011010011 011010100 011010101 011010110 011010111 011011000 011011001 011011010 011011011 010011000 010011001 010011010 011000 010011011";
    const BT = "0000110111 010 11 10 011 0011 0010 00011 000101 000100 0000100 0000101 0000111 00000100 00000111 000011000 0000010111 0000011000 0000001000 00001100111 00001101000 00001101100 00000110111 00000101000 00000010111 00000011000 000011001010 000011001011 000011001100 000011001101 000001101000 000001101001 000001101010 000001101011 000011010010 000011010011 000011010100 000011010101 000011010110 000011010111 000001101100 000001101101 000011011010 000011011011 000001010100 000001010101 000001010110 000001010111 000001100100 000001100101 000001010010 000001010011 000000100100 000000110111 000000111000 000000100111 000000101000 000001011000 000001011001 000000101011 000000101100 000001011010 000001100110 000001100111";
    const BM = "0000001111 000011001000 000011001001 000001011011 000000110011 000000110100 000000110101 0000001101100 0000001101101 0000001001010 0000001001011 0000001001100 0000001001101 0000001110010 0000001110011 0000001110100 0000001110101 0000001110110 0000001110111 0000001010010 0000001010011 0000001010100 0000001010101 0000001011010 0000001011011 0000001100100 0000001100101";
    const EX = "00000001000 00000001100 00000001101 000000010010 000000010011 000000010100 000000010101 000000010110 000000010111 000000011100 000000011101 000000011110 000000011111";
    let tables = null;
    function build(term, make) {
      const t = new Int32Array(8192).fill(-1);
      const put = (code, run) => {
        const n = code.length, base = parseInt(code, 2) << (13 - n);
        t.fill(run << 4 | n, base, base + (1 << (13 - n)));
      };
      term.split(" ").forEach((c, i) => put(c, i));
      make.split(" ").forEach((c, i) => put(c, 64 * (i + 1)));
      EX.split(" ").forEach((c, i) => put(c, 1792 + 64 * i));
      return t;
    }
    return function decode(src, parm, height) {
      if (!tables) tables = [build(WT, WM), build(BT, BM)];
      const K = parm.K || 0, W = parm.Columns || 1728, H = parm.Rows || height;
      const align = parm.EncodedByteAlign === true, black1 = parm.BlackIs1 === true;
      const row = (W + 7) >> 3, out = new Uint8Array(row * H).fill(black1 ? 0 : 255);
      const total = src.length * 8;
      let p = 0;
      const peek = n => {
        const i = p >> 3, v = ((src[i] || 0) << 24 | (src[i + 1] || 0) << 16 | (src[i + 2] || 0) << 8 | (src[i + 3] || 0)) >>> 0;
        return (v << (p & 7) >>> 0) >>> (32 - n);
      };
      const run = color => {
        let sum = 0;
        for (;;) {
          const e = tables[color][peek(13)];
          if (e < 0) return -1;
          p += e & 15; sum += e >> 4;
          if (e >> 4 < 64) return sum;
        }
      };
      let ref = [W, W], y = 0;
      while (y < H && p < total) {
        if (align) p = (p + 7) & ~7;
        let two = K < 0;
        if (K >= 0) {                               // 行の区切り(EOL)があれば飛ばす
          let q = p, z = 0;
          while (q < total && !(src[q >> 3] >> (7 - (q & 7)) & 1)) { q++; z++; }
          if (z >= 11) { p = q + 1; if (K > 0) { two = !peek(1); p++; } }
          if (z >= 11 && peek(12) === 1) break;
        }
        const cur = [];
        let a0 = 0, color = 0, ok = true, first = true;
        if (!two) {
          while (a0 < W) {
            const r = run(color);
            if (r < 0) { ok = false; break; }
            a0 = Math.min(W, a0 + r); cur.push(a0); color ^= 1;
          }
        } else {
          let i = 0;
          while (a0 < W) {
            // b1: 上の行で a0 より右にある、いまの色と反対色への変わり目
            i = Math.max(0, i - 2);
            while (i < ref.length && (ref[i] <= a0 && !(first && ref[i] === 0 && a0 === 0) || (i & 1) !== color)) i++;
            const b1 = i < ref.length ? ref[i] : W, b2 = i + 1 < ref.length ? ref[i + 1] : W;
            let d = null;
            if (peek(1) === 1) { p += 1; d = 0; }
            else if (peek(3) === 3) { p += 3; d = 1; }
            else if (peek(3) === 2) { p += 3; d = -1; }
            else if (peek(3) === 1) {
              p += 3;
              const r1 = run(color), r2 = r1 < 0 ? -1 : run(color ^ 1);
              if (r2 < 0) { ok = false; break; }
              a0 = Math.min(W, a0 + r1); cur.push(a0);
              a0 = Math.min(W, a0 + r2); cur.push(a0);
              first = false;
              continue;
            } else if (peek(4) === 1) { p += 4; a0 = b2; first = false; continue; }
            else if (peek(6) === 3) { p += 6; d = 2; }
            else if (peek(6) === 2) { p += 6; d = -2; }
            else if (peek(7) === 3) { p += 7; d = 3; }
            else if (peek(7) === 2) { p += 7; d = -3; }
            else { ok = false; break; }              // 終わりの印、または壊れたデータ
            a0 = Math.max(0, Math.min(W, b1 + d)); cur.push(a0); color ^= 1; first = false;
          }
        }
        if (!ok && !cur.length) break;
        for (let i = 0; i < cur.length; i += 2) {
          const e = i + 1 < cur.length ? cur[i + 1] : W;
          for (let x = cur[i]; x < e; x++) out[y * row + (x >> 3)] ^= 128 >> (x & 7);
        }
        ref = cur; y++;
        if (!ok && K < 0) break;
      }
      return out;
    };
  })();

  /* ---------- 行列 ---------- */
  const mul = (m, n) => [                            // m を先に適用
    m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
    m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];

  const makeCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const toBlob = (c, type, q) => new Promise((ok, ng) => c.toBlob(b => b ? ok(b) : ng(new PdfError("画像にできませんでした")), type, q));
  function loadImage(blob) {
    return new Promise((ok, ng) => {
      const url = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(url), 5000); };
      im.onerror = () => { URL.revokeObjectURL(url); ng(new PdfError("画像を開けませんでした")); };
      im.src = url;
    });
  }

  /* ---------- 本体 ---------- */
  class ScanPDF {
    constructor(blob) { this.blob = blob; this.xref = new Map(); this.cache = new Map(); this.objstm = new Map(); }

    static async open(blob) {
      const pdf = new ScanPDF(blob);
      const head = await pdf.bytes(0, 1024);
      if (!String.fromCharCode(...head).includes("%PDF-")) throw new PdfError("PDFファイルではないようです");
      try { await pdf.readXref(); await pdf.readPages(); }
      catch (e) {
        if (e instanceof PdfError && e.fatal) throw e;
        await pdf.rebuild();                         // 目次が壊れているPDFは全体を走査して作り直す
        await pdf.readPages();
      }
      if (!pdf.pages.length) throw new PdfError("ページが見つかりませんでした");
      return pdf;
    }

    async bytes(a, b) { return new Uint8Array(await this.blob.slice(a, Math.min(b, this.blob.size)).arrayBuffer()); }

    async parseAt(off, fn) {                         // 足りなければ4倍ずつ読み足す
      for (let size = 2048; ; size *= 4) {
        const buf = await this.bytes(off, off + size), final = off + size >= this.blob.size;
        try { return fn(new Parser(buf, 0, final)); }
        catch (e) { if (e !== NEED) throw e; }
      }
    }

    indirect(off) {
      return this.parseAt(off, ps => {
        const num = ps.next(), gen = ps.next(), kw = ps.next();
        if (typeof num !== "number" || typeof gen !== "number" || !kw || kw.op !== "obj") throw new PdfError("目次がずれています");
        const v = ps.next();
        if (v && v.dict) {
          const k = ps.next();
          if (k && k.op === "stream") {
            if (ps.p + 2 > ps.b.length) ps.end();
            if (ps.b[ps.p] === 13) ps.p++;
            if (ps.b[ps.p] === 10) ps.p++;
            v.start = off + ps.p;
          }
        }
        return { num, v };
      });
    }

    fatal(msg) { const e = new PdfError(msg); e.fatal = true; return e; }

    async readXref() {
      const tail = await this.bytes(Math.max(0, this.blob.size - 2048), this.blob.size);
      const m = /startxref\s+(\d+)(?![\s\S]*startxref)/.exec(Array.from(tail, c => String.fromCharCode(c)).join(""));
      if (!m) throw new PdfError("目次がありません");
      const todo = [+m[1]], seen = new Set();
      this.trailer = null;
      while (todo.length) {
        const off = todo.shift();
        if (seen.has(off)) continue;
        seen.add(off);
        const d = await this.xrefSection(off);
        if (!this.trailer) this.trailer = d;
        if (typeof d.XRefStm === "number") todo.push(d.XRefStm);
        if (typeof d.Prev === "number") todo.push(d.Prev);
      }
      if (this.trailer.Encrypt) throw this.fatal("パスワード（暗号化）つきのPDFには対応していません");
    }

    async xrefSection(off) {
      const table = await this.parseAt(off, ps => {
        ps.skip();
        if (ps.p >= ps.b.length) ps.end();
        if (ps.b[ps.p] !== 120) return null;         // "xref" で始まらない → ストリーム形式
        ps.next(); ps.refs = false;
        const list = [];
        for (;;) {
          const a = ps.next();
          if (!a && a !== 0 || a.op) break;          // trailer
          const n = ps.next();
          for (let i = 0; i < n; i++) {
            const o = ps.next(); ps.next();
            if (ps.next().op === "n") list.push([a + i, o]);
          }
        }
        ps.refs = true;
        return { list, d: ps.next().dict };
      });
      if (table) {
        for (const [n, o] of table.list) if (!this.xref.has(n)) this.xref.set(n, { off: o });
        return table.d;
      }
      const { v } = await this.indirect(off);
      if (!v || !v.start) throw new PdfError("目次が読めません");
      const data = await this.streamData(v), w = v.dict.W, idx = v.dict.Index || [0, v.dict.Size];
      let p = 0;
      const field = (n, def) => { if (!n) return def; let r = 0; while (n--) r = r * 256 + data[p++]; return r; };
      for (let k = 0; k < idx.length; k += 2) for (let i = 0; i < idx[k + 1] && p < data.length; i++) {
        const t = field(w[0], 1), a = field(w[1], 0), b = field(w[2], 0), n = idx[k] + i;
        if (this.xref.has(n)) continue;
        if (t === 1) this.xref.set(n, { off: a });
        if (t === 2) this.xref.set(n, { stm: a, i: b });
      }
      return v.dict;
    }

    async rebuild() {
      this.xref.clear(); this.cache.clear(); this.objstm.clear();
      const STEP = 4 << 20, dec = new TextDecoder("latin1"), stms = [];
      let root = null;
      for (let o = 0; o < this.blob.size; o += STEP) {
        const s = dec.decode(await this.bytes(o, o + STEP + 64)), re = /(?:^|[\r\n\s])(\d+)\s+(\d+)\s+obj\b/g;
        for (let m; (m = re.exec(s));) this.xref.set(+m[1], { off: o + m.index + m[0].search(/\d/) });
      }
      for (const n of [...this.xref.keys()]) {
        const v = await this.obj(n).catch(() => null);
        if (!v || !v.dict) continue;
        if (v.dict.Type === "/ObjStm") stms.push(n);
        if (v.dict.Type === "/Catalog") root = { num: n, gen: 0 };
        if (v.dict.Encrypt) throw this.fatal("パスワード（暗号化）つきのPDFには対応していません");
      }
      for (const n of stms) {
        const list = await this.objStream(n);
        list.forEach((e, i) => {
          if (!this.xref.has(e.num)) this.xref.set(e.num, { stm: n, i });
          if (e.v && e.v.dict && e.v.dict.Type === "/Catalog") root = { num: e.num, gen: 0 };
        });
      }
      if (!root) throw new PdfError("PDFの中身を読み取れませんでした");
      this.trailer = { Root: root };
    }

    obj(num) {
      if (!this.cache.has(num)) {
        const p = this.loadObj(num);
        this.cache.set(num, p);
        p.catch(() => this.cache.delete(num));
      }
      return this.cache.get(num);
    }
    async loadObj(num) {
      const x = this.xref.get(num);
      if (!x) return null;
      if (x.stm !== undefined) {
        const list = await this.objStream(x.stm);
        const e = list[x.i] && list[x.i].num === num ? list[x.i] : list.find(o => o.num === num);
        return e ? e.v : null;
      }
      const r = await this.indirect(x.off);
      if (r.num !== num) throw new PdfError("目次がずれています");
      return r.v;
    }
    objStream(num) {
      if (!this.objstm.has(num)) this.objstm.set(num, (async () => {
        const s = await this.obj(num), data = await this.streamData(s);
        const n = await this.get(s.dict.N), first = await this.get(s.dict.First);
        const ps = new Parser(data, 0, true, false), head = [];
        for (let i = 0; i < n; i++) head.push([ps.next(), ps.next()]);
        return head.map(([k, o]) => ({ num: k, v: new Parser(data, first + o, true).next() }));
      })());
      return this.objstm.get(num);
    }
    async get(v) {
      for (let i = 0; v && v.num !== undefined && i < 20; i++) v = await this.obj(v.num);
      return v === undefined ? null : v;
    }
    async dictOf(v) { v = await this.get(v); return v && v.dict || Object.create(null); }

    /* フィルターを順に外す。画像専用の圧縮（JPEGなど）に当たったら、そこで止めて名前を返す */
    async decode(s) {
      const len = await this.get(s.dict.Length);
      let data = await this.bytes(s.start, s.start + (len || 0));
      const arr = async v => { v = await this.get(v); return v == null ? [] : Array.isArray(v) ? v : [v]; };
      const filters = await arr(s.dict.Filter || s.dict.F), parms = await arr(s.dict.DecodeParms || s.dict.DP);
      for (let i = 0; i < filters.length; i++) {
        const f = await this.get(filters[i]), raw = await this.dictOf(parms[i]), parm = {};
        for (const k in raw) parm[k] = await this.get(raw[k]);
        if (f === "/FlateDecode" || f === "/Fl") data = unpredict(await inflate(data), parm);
        else if (f === "/LZWDecode" || f === "/LZW") data = unpredict(lzw(data, parm.EarlyChange === 0 ? 0 : 1), parm);
        else if (f === "/CCITTFaxDecode" || f === "/CCF") data = fax(data, parm, await this.get(s.dict.Height));
        else if (f === "/ASCIIHexDecode" || f === "/AHx") {
          const b = new Uint8Array(data.length + 2); b[0] = 60; b.set(data, 1); b[data.length + 1] = 62;
          data = new Parser(b, 0, true).hex().str;
        } else if (f === "/ASCII85Decode" || f === "/A85") data = a85(data);
        else if (f === "/RunLengthDecode" || f === "/RL") data = runLength(data);
        else return { data, stop: f };
      }
      return { data, stop: null };
    }
    async streamData(s) { return (await this.decode(s)).data; }

    /* ---------- ページ一覧 ---------- */
    async readPages() {
      const root = await this.dictOf(this.trailer.Root), seen = new Set();
      const walk = async (ref, inh) => {
        if (ref && ref.num !== undefined) { if (seen.has(ref.num)) return []; seen.add(ref.num); }
        const d = await this.dictOf(ref), cur = Object.assign({}, inh);
        for (const k of ["Resources", "MediaBox", "CropBox", "Rotate"]) if (d[k] != null) cur[k] = d[k];
        const kids = await this.get(d.Kids);
        if (Array.isArray(kids)) return (await Promise.all(kids.map(k => walk(k, cur)))).flat();
        if (d.Type !== "/Page" && !d.Contents) return [];
        const nums = async v => { v = await this.get(v); return Array.isArray(v) ? Promise.all(v.map(x => this.get(x))) : null; };
        const b = await nums(cur.CropBox) || await nums(cur.MediaBox) || [0, 0, 612, 792];
        const box = [Math.min(b[0], b[2]), Math.min(b[1], b[3]), Math.max(b[0], b[2]), Math.max(b[1], b[3])];
        const rot = ((await this.get(cur.Rotate) || 0) % 360 + 360) % 360;
        const w = box[2] - box[0], h = box[3] - box[1], side = rot % 180 !== 0;
        return [{ box, rot, w: side ? h : w, h: side ? w : h, res: cur.Resources, contents: d.Contents }];
      };
      this.pages = await walk(root.Pages, {});
    }

    /* ページの描画命令を読んで、画像の置き場所だけを集める */
    async plan(i) {
      const pg = this.pages[i];
      if (pg.plan) return pg.plan;
      const plan = { images: [], text: false };
      const run = async (data, resRef, ctm, depth) => {
        const xobj = await this.dictOf((await this.dictOf(resRef)).XObject);
        const ps = new Parser(data, 0, true, false), stack = [];
        let st = { m: ctm, fill: [0, 0, 0], tr: 0 }, args = [];
        for (let t; (t = ps.next()) !== undefined;) {
          if (!t || t.op === undefined) { args.push(t); continue; }
          const op = t.op, n = args;
          if (op === "q") stack.push(Object.assign({}, st));
          else if (op === "Q") st = stack.pop() || st;
          else if (op === "cm") st.m = mul(n, st.m);
          else if (op === "g") st.fill = [n[0], n[0], n[0]];
          else if (op === "rg") st.fill = n.slice(0, 3);
          else if (op === "k") st.fill = [0, 1, 2].map(k => (1 - n[k]) * (1 - n[3]));
          else if ((op === "sc" || op === "scn") && n.every(v => typeof v === "number"))
            st.fill = n.length === 1 ? [n[0], n[0], n[0]] : n.length === 3 ? n.slice() : st.fill;
          else if (op === "Tr") st.tr = n[0];
          else if (op === "Tj" || op === "TJ" || op === "'" || op === '"') { if (st.tr !== 3) plan.text = true; }
          else if (op === "ID") {                    // 行内画像は飛ばす
            const b = ps.b;
            while (ps.p < b.length && !(WS[b[ps.p]] && b[ps.p + 1] === 69 && b[ps.p + 2] === 73 && (ps.p + 3 >= b.length || WS[b[ps.p + 3]]))) ps.p++;
            ps.p += 3;
          } else if (op === "Do") {
            const x = await this.get(xobj[String(n[0]).slice(1)]);
            if (x && x.start && x.dict.Subtype === "/Image") plan.images.push({ x, m: st.m, fill: st.fill });
            else if (x && x.start && x.dict.Subtype === "/Form" && depth < 6) {
              const mt = await this.get(x.dict.Matrix) || [1, 0, 0, 1, 0, 0];
              await run(await this.streamData(x), x.dict.Resources || resRef, mul(mt, st.m), depth + 1);
            }
          }
          args = [];
        }
      };
      const c = await this.get(pg.contents), parts = [];
      for (const r of Array.isArray(c) ? c : [c]) {
        const s = await this.get(r);
        if (s && s.start) parts.push(await this.streamData(s), Uint8Array.of(10));
      }
      const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
      let o = 0;
      for (const p of parts) { all.set(p, o); o += p.length; }
      await run(all, pg.res, [1, 0, 0, 1, 0, 0], 0);
      return (pg.plan = plan);
    }

    /* 1ページ分の画像を Blob で返す */
    async pageBlob(i) {
      const pg = this.pages[i], { images } = await this.plan(i), b = pg.box;
      const pw = b[2] - b[0], ph = b[3] - b[1];
      if (images.length === 1 && !pg.rot) {          // ふつうのスキャン: JPEGをそのまま使う（劣化も変換もなし）
        const { x, m } = images[0], near = (v, t, s) => Math.abs(v - t) <= s * 0.02;
        if (!x.dict.SMask && !x.dict.Mask && !m[1] && !m[2] && near(m[0], pw, pw) && near(m[3], ph, ph) &&
            near(m[4], b[0], pw) && near(m[5], b[1], ph)) {
          const r = await this.decode(x);
          if (r.stop === "/DCTDecode" || r.stop === "/DCT") return new Blob([r.data], { type: "image/jpeg" });
        }
      }
      let scale = 1, color = false;
      for (const { x, m } of images) scale = Math.max(scale, await this.get(x.dict.Width) / Math.max(1, Math.hypot(m[0], m[1])));
      scale = Math.min(scale, MAX_SIDE / Math.max(pw, ph));
      const c = makeCanvas(Math.max(1, Math.round(pg.w * scale)), Math.max(1, Math.round(pg.h * scale))), g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = "high";
      const base = mul([1, 0, 0, -1, -b[0], b[3]], {
        0: [1, 0, 0, 1, 0, 0], 90: [0, 1, -1, 0, ph, 0], 180: [-1, 0, 0, -1, pw, ph], 270: [0, -1, 1, 0, 0, pw]
      }[pg.rot] || [1, 0, 0, 1, 0, 0]);
      for (const { x, m, fill } of images) {
        const im = await this.image(x, fill);
        color = color || !im.bits1;
        g.setTransform(...mul(mul([1, 0, 0, -1, 0, 1], m), mul(base, [scale, 0, 0, scale, 0, 0])));
        g.drawImage(im.el, 0, 0, 1, 1);
        if (im.el.width && im.el.getContext) im.el.width = im.el.height = 0;   // iOS はキャンバスのメモリを早めに返す
      }
      const blob = await (color ? toBlob(c, "image/jpeg", 0.92) : toBlob(c, "image/png"));
      c.width = c.height = 0;
      return blob;
    }

    async image(x, fill) {
      const d = x.dict, w = await this.get(d.Width), h = await this.get(d.Height);
      const { data, stop } = await this.decode(x);
      let el, bits1 = false;
      if (stop === "/DCTDecode" || stop === "/DCT") el = await loadImage(new Blob([data], { type: "image/jpeg" }));
      else if (stop === "/JPXDecode") el = await loadImage(new Blob([data], { type: "image/jp2" })).catch(() => {
        throw new PdfError("JPEG2000形式の画像は、このブラウザでは表示できません（Safariなら表示できる場合があります）");
      });
      else if (stop) throw new PdfError("この画像形式（" + stop.slice(1).replace("Decode", "") + "）には対応していません");
      else {
        const isMask = d.ImageMask === true, bpc = isMask ? 1 : await this.get(d.BitsPerComponent) || 8;
        const cs = isMask ? { n: 1 } : await this.colorSpace(d.ColorSpace), dec = await this.get(d.Decode);
        bits1 = bpc === 1 && cs.n === 1;
        el = makeCanvas(w, h);
        const g = el.getContext("2d"), im = g.createImageData(w, h);
        pixels(data, im.data, w, h, bpc, cs, dec, isMask ? fill : null);
        g.putImageData(im, 0, 0);
      }
      const maskRef = await this.get(d.SMask || d.Mask);
      if (maskRef && maskRef.start) {
        const hard = !d.SMask, mk = await this.image({ dict: Object.assign({}, maskRef.dict, { SMask: null, Mask: null }), start: maskRef.start }, [0, 0, 0]);
        const mw = mk.el.naturalWidth || mk.el.width, mh = mk.el.naturalHeight || mk.el.height;
        const W = Math.max(w, mw), H = Math.max(h, mh), a = makeCanvas(W, H), ag = a.getContext("2d");
        ag.drawImage(mk.el, 0, 0, W, H);
        if (!hard) {                                 // 明るさ → 不透明度（hard のときは ImageMask が すでに不透明度）
          const id = ag.getImageData(0, 0, W, H), q = id.data;
          for (let i = 0; i < q.length; i += 4) q[i + 3] = q[i];
          ag.putImageData(id, 0, 0);
        }
        ag.globalCompositeOperation = "source-in";
        ag.drawImage(el, 0, 0, W, H);
        el = a; bits1 = false;
      }
      return { el, bits1 };
    }

    async colorSpace(v) {                            // {n: 色の数, pal: 色見本, inv: 反転}
      v = await this.get(v);
      const name = Array.isArray(v) ? await this.get(v[0]) : v;
      if (name === "/DeviceRGB" || name === "/CalRGB" || name === "/RGB") return { n: 3 };
      if (name === "/DeviceCMYK" || name === "/CMYK") return { n: 4 };
      if (name === "/ICCBased") return { n: await this.get((await this.dictOf(v[1])).N) || 3 };
      if (name === "/Separation") return { n: 1, inv: true };
      if (name === "/Lab" || name === "/DeviceN") throw new PdfError("この色の形式には対応していません");
      if (name === "/Indexed" || name === "/I") {
        const base = await this.colorSpace(v[1]), t = await this.get(v[3]);
        const tab = t.str || await this.streamData(t), n = Math.floor(tab.length / base.n), pal = new Uint8ClampedArray(n * 4);
        pixels(tab, pal, n, 1, 8, base, null, null);
        return { n: 1, pal };
      }
      return { n: 1 };
    }
  }

  function pixels(src, out, w, h, bpc, cs, dec, maskFill) {
    const n = cs.n, row = (w * n * bpc + 7) >> 3, max = 2 ** Math.min(bpc, 8) - 1, k = cs.pal ? 1 : 255 / max;
    const inv = (!!dec && dec[0] > dec[1]) !== !!cs.inv, v = [0, 0, 0, 0];
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
      for (let c = 0; c < n; c++) {
        const i = x * n + c;
        let s = bpc === 8 ? src[y * row + i] : bpc === 16 ? src[y * row + i * 2]
          : src[y * row + (i * bpc >> 3)] >> (8 - bpc - (i * bpc & 7)) & max;
        v[c] = (inv ? max - s : s) * k;
      }
      if (maskFill) {                                // 0 の画素を塗る
        out[o] = maskFill[0] * 255; out[o + 1] = maskFill[1] * 255; out[o + 2] = maskFill[2] * 255;
        out[o + 3] = v[0] ? 0 : 255;
        continue;
      }
      if (cs.pal) for (let c = 0; c < 3; c++) out[o + c] = cs.pal[v[0] * 4 + c];
      else if (n === 1) out[o] = out[o + 1] = out[o + 2] = v[0];
      else if (n === 3) { out[o] = v[0]; out[o + 1] = v[1]; out[o + 2] = v[2]; }
      else for (let c = 0; c < 3; c++) out[o + c] = (255 - v[c]) * (255 - v[3]) / 255;
      out[o + 3] = 255;
    }
  }

  function a85(src) {
    const out = [];
    let t = 0, n = 0;
    for (const c of src) {
      if (c === 126) break;
      if (WS[c]) continue;
      if (c === 122 && !n) { out.push(0, 0, 0, 0); continue; }
      t = t * 85 + c - 33;
      if (++n === 5) { out.push(t / 16777216 & 255, t / 65536 & 255, t / 256 & 255, t & 255); t = n = 0; }
    }
    if (n > 1) {
      for (let i = n; i < 5; i++) t = t * 85 + 84;
      [t / 16777216 & 255, t / 65536 & 255, t / 256 & 255].slice(0, n - 1).forEach(v => out.push(v));
    }
    return Uint8Array.from(out);
  }
  function runLength(src) {
    const out = [];
    for (let i = 0; i < src.length;) {
      const l = src[i++];
      if (l === 128) break;
      if (l < 128) { for (let k = 0; k <= l; k++) out.push(src[i++]); }
      else { for (let k = 0; k < 257 - l; k++) out.push(src[i]); i++; }
    }
    return Uint8Array.from(out);
  }

  window.ScanPDF = ScanPDF;
  window.PdfError = PdfError;
  window.loadImageBlob = loadImage;
})();
