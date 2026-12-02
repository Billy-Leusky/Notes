// =====================================================================
// Conversion des partitions NoteWorthy Composer (.nwc, .nwctxt) en ChordPro
// =====================================================================
// Chargé seulement quand on importe un fichier NWC. On garde ce qui sert à une fiche de chant :
// titre, auteur, tonalité, tempo, mesure, paroles (un couplet par ligne de paroles) et accords
// (textes du type « G », « Am7 », « D/F# » posés au-dessus des notes, ou objets ChordPlay).
//  - NWC 2.75 (et .nwctxt) : la partition est stockée sous forme de texte, lu directement.
//  - NWC 1.x à 2.0x : format binaire, lu objet par objet (seuls les objets utiles sont gardés,
//    les autres sont sautés en connaissant leur taille selon la version).
(function (root) {
  'use strict';
  const V = { V130: 0x011E, V150: 0x0132, V155: 0x0137, V170: 0x0146, V175: 0x014B, V200: 0x0200, V205: 0x0205, V275: 0x024B };
  const KNOWN = [0x011E, 0x0132, 0x0137, 0x0146, 0x014B, 0x0200, 0x0201, 0x0202, 0x0205, 0x024B];
  const HEAD = '[NoteWorthy ArtWare]\0\0\0[NoteWorthy Composer]\0';

  // ---------- texte : UTF-8 si valide, sinon Windows-1252 (cas des vieux fichiers) ----------
  const utf8 = new TextDecoder('utf-8', { fatal: true }), w1252 = new TextDecoder('windows-1252');
  const decode = b => { try { return utf8.decode(b); } catch (e) { return w1252.decode(b); } };
  const latin = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };

  async function inflate(bytes) {
    const ds = new DecompressionStream('deflate');
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer());
  }

  // ---------- durées : ronde = 768 ----------
  const durTicks = (code, dot, dbl, trip) => {
    let d = 768 >> Math.min(6, code);
    if (dbl) d = d * 7 / 4; else if (dot) d = d * 3 / 2;
    if (trip) d = d * 2 / 3;
    return d;
  };

  // =================== format texte (.nwctxt / NWC 2.75) ===================
  function splitFields(line) {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === '\\' && i + 1 < line.length) { const n = line[++i]; cur += n === 'n' ? '\n' : n === 'r' ? '' : n === 't' ? '\t' : n; continue; }
        if (c === '"') { q = false; continue; }
        cur += c;
      } else if (c === '"') q = true;
      else if (c === '|') { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  }
  const DUR_TXT = { Whole: 0, Half: 1, '4th': 2, '8th': 3, '16th': 4, '32nd': 5, '64th': 6 };
  function parseText(text) {
    const song = { title: '', author: '', lyricist: '', staffs: [] };
    let st = null;
    const ensure = () => { if (!st) { st = { name: '', lyrics: [], objs: [] }; song.staffs.push(st); } return st; };
    for (const raw of text.split(/\r?\n/)) {
      if (raw[0] !== '|') continue;
      const f = splitFields(raw).slice(1), type = f[0], kv = {};
      for (const x of f.slice(1)) { const i = x.indexOf(':'); if (i > 0) kv[x.slice(0, i)] = x.slice(i + 1); else kv[x] = true; }
      if (type === 'SongInfo') { song.title = kv.Title || ''; song.author = kv.Author || ''; song.lyricist = kv.Lyricist || ''; continue; }
      if (type === 'AddStaff') { st = { name: kv.Name || '', lyrics: [], objs: [] }; song.staffs.push(st); continue; }
      const s = ensure();
      if (/^Lyric\d+$/.test(type)) { s.lyrics[+type.slice(5) - 1] = kv.Text || ''; continue; }
      if (type === 'Note' || type === 'Chord' || type === 'Rest' || type === 'RestChord') {
        const d = String(kv.Dur || '4th').split(','), code = DUR_TXT[d[0]] ?? 2;
        const ticks = d.includes('Grace') ? 0 : durTicks(code, d.includes('Dotted'), d.includes('DblDotted'), d.some(x => /^Triplet/.test(x)));
        if (type === 'Rest') { s.objs.push({ t: 'rest', dur: ticks }); continue; }
        const opts = String(kv.Opts || ''), pos = String(kv.Pos || '');
        const ties = pos.split(',').filter(Boolean);
        s.objs.push({ t: 'note', dur: ticks, grace: d.includes('Grace'), tie: ties.length > 0 && ties.every(p => /\^/.test(p)), slur: d.includes('Slur'),
          syl: /Lyric=Always/.test(opts) ? 1 : /Lyric=Never/.test(opts) ? 2 : 0 });
        continue;
      }
      if (type === 'Bar') { s.objs.push({ t: 'bar', brk: kv.SysBreak === 'Y' }); continue; }
      if (type === 'Text') { s.objs.push({ t: 'text', text: kv.Text || '' }); continue; }
      if (type === 'User' && /chord/i.test(f[1] || '') && kv.Name) { s.objs.push({ t: 'text', text: kv.Name, chord: true }); continue; }
      if (type === 'Key') {
        const sig = String(kv.Signature || '').split(',').filter(x => /[#b]$/.test(x));
        s.objs.push({ t: 'key', sharps: sig.filter(x => x.endsWith('#')).length, flats: sig.filter(x => x.endsWith('b')).length, tonic: kv.Tonic || '' });
        continue;
      }
      if (type === 'TimeSig') { const g = String(kv.Signature || ''); s.objs.push({ t: 'time', sig: g === 'Common' ? '4/4' : g === 'AllaBreve' ? '2/2' : g }); continue; }
      if (type === 'Tempo') { const v = parseInt(kv.Tempo, 10); if (v) s.objs.push({ t: 'tempo', bpm: v }); continue; }
    }
    return song;
  }

  // =================== format binaire (NWC 1.30 à 2.05) ===================
  class Rd {
    constructor(b) { this.b = b; this.p = 0; }
    get eof() { return this.p >= this.b.length; }
    u8() { if (this.p >= this.b.length) throw new Error('fin du fichier'); return this.b[this.p++]; }
    i8() { const v = this.u8(); return v > 127 ? v - 256 : v; }
    u16() { const v = this.b[this.p] | (this.b[this.p + 1] << 8); this.p += 2; if (this.p > this.b.length) throw new Error('fin du fichier'); return v; }
    i16() { const v = this.u16(); return v > 32767 ? v - 65536 : v; }
    skip(n) { this.p += n; if (this.p > this.b.length) throw new Error('fin du fichier'); }
    zeros() { while (this.p < this.b.length && this.b[this.p] === 0) this.p++; }
    bytes(n) { const v = this.b.subarray(this.p, this.p + n); this.skip(n); return v; }
    str() { const s = this.p; while (this.p < this.b.length && this.b[this.p] !== 0) this.p++; const v = decode(this.b.subarray(s, this.p)); this.p++; return v; }
    word() { const s = this.p; while (this.p < this.b.length && this.b[this.p] > 32) this.p++; this.p++; return s; }
  }

  function parseBinary(b) {
    const r = new Rd(b);
    if (latin(r.bytes(HEAD.length)) !== HEAD) throw new Error('pas un fichier NoteWorthy');
    r.zeros();
    const ver = r.i16();
    if (ver === V.V275) { const i = latin(b).indexOf('!NoteWorthyComposer('); if (i >= 0) return parseText(decode(b.subarray(i))); }
    if (!KNOWN.includes(ver)) throw new Error('version NWC non prise en charge');
    r.skip(1); r.zeros(); r.str(); r.zeros(); r.str();
    if (ver >= V.V200) r.skip(8); else r.zeros();
    r.i16();
    const song = { title: r.str(), author: r.str(), lyricist: '', staffs: [] };
    if (ver >= V.V200) song.lyricist = r.str();
    r.str(); r.str(); r.str(); // copyright ×2, commentaire
    r.skip(9); r.i16();
    if (ver >= V.V130) { r.word(); r.word(); r.word(); r.word(); } // marges
    r.skip(3);
    if (ver > V.V130) r.skip(33);
    if (ver >= V.V200) { const p = r.p, size = b[p] | (b[p + 1] << 8); if (!(size >= 4 && size <= 72 && b[p + 2] >= 0x20 && b[p + 2] < 0x7f)) r.str(); }
    r.i16(); // taille de portée
    const font = () => { r.str(); r.skip(4); };
    let fonts = ver > V.V130 ? (ver <= V.V170 ? 10 : 12) : 0;
    for (let i = 0; i < fonts; i++) font();
    if (ver === V.V170) { const c = b[r.p]; if (c !== 0 && c !== 0xFF) { font(); font(); } }
    r.skip(4);
    if (ver >= V.V205) r.skip(14);
    else if (ver >= V.V200) {
      const ok = p => { const n = b[p] | (b[p + 1] << 8), nx = b[p + 2]; return n > 0 && n <= 256 && (nx === 0 || nx >= 0x20); };
      if (!ok(r.p) || ok(r.p + 1)) r.skip(1);
    }
    const n = r.i16();
    for (let i = 0; i < n; i++) {
      try { song.staffs.push(readStaff(r, ver)); }
      catch (e) { if (!song.staffs.length) throw e; break; } // une portée abîmée en fin de fichier : on garde le reste
    }
    return song;
  }

  function readStaff(r, ver) {
    const st = { name: r.str(), lyrics: [], objs: [] };
    if (ver >= V.V200) { r.str(); r.str(); if (ver >= V.V205) r.str(); }
    r.str(); // groupe
    r.skip(12);
    if (ver >= V.V155) r.skip(1);
    if (ver >= V.V200) r.skip(8);
    r.skip(6);
    if (ver >= V.V175) r.skip(1);
    r.skip(2);
    if (ver >= V.V150) r.skip(2);
    r.skip(4);
    r.skip(ver <= V.V155 ? 2 : 3);
    let nl = r.i16(); if ((nl & 0xFFFF) === 0xCDCD || nl < 0 || nl > 64) nl = 0;
    if (nl > 0 && ver >= V.V150) r.skip(4);
    for (let i = 0; i < nl; i++) {
      const size = r.i16();
      if (size > 0) {
        r.skip(2); const start = r.p; r.skip(2);
        const parts = []; for (;;) { const s = r.str(); if (!s) break; parts.push(s); if (r.p >= start + size) break; }
        st.lyrics.push(parts.join(''));
        r.p = start + size;
      } else st.lyrics.push('');
    }
    if (nl > 0) r.skip(2);
    r.skip(2);
    let count = r.i16(); if (ver > V.V150) count -= 2;
    const readWith = () => { const o = readObj(r, ver); if (o && o.kids) { const kids = []; for (let j = 0; j < o.kids; j++) kids.push(readWith()); o.children = kids; } return o; };
    for (let i = 0; i < count; i++) push(st, readWith());
    if (ver >= V.V205) while (r.b.length - r.p >= 2 && r.b[r.p] <= 23 && r.b[r.p + 1] === 0) { const p = r.p; try { push(st, readWith()); } catch (e) { r.p = p; break; } }
    return st;
  }

  // garde la forme simplifiée des objets utiles
  function push(st, o) {
    if (!o) return;
    if (o.t === 'chordcm') {
      const ns = (o.children || []).filter(c => c && c.t === 'note');
      st.objs.push({ t: 'note', dur: o.dur, grace: o.grace, slur: o.slur, syl: o.syl, tie: ns.length ? ns.every(c => c.tie) : o.tie });
      return;
    }
    if (o.t === 'restcm') { st.objs.push({ t: 'rest', dur: o.dur }); return; }
    if (o.t !== 'skip') st.objs.push(o);
  }

  // lecture d'une note (ou de l'en-tête d'un accord) à partir de ses octets
  function noteInfo(dur, d2, a1, a2) {
    const grace = !!(a1[1] & 0x20);
    const sl = a1[1] & 0x03; // 1 début, 3 milieu, 2 fin de liaison
    return {
      dur: grace ? 0 : durTicks(dur & 0x0F, a1[0] & 0x04, a1[0] & 0x01, d2[1] & 0x0C),
      grace, tie: !!(a1[0] & 0x10), slur: sl === 1 || sl === 3,
      syl: ((d2[1] >> 7) & 1) | ((d2[2] & 1) << 1)
    };
  }

  function readObj(r, ver) {
    const type = ver >= V.V205 ? r.u8() : r.i16();
    if (ver >= V.V205) r.skip(1);
    if (ver >= V.V170) r.u8(); // visibilité
    const old = ver < V.V170;
    switch (type) {
      case 0: r.skip(4); return { t: 'skip' }; // clé
      case 1: { const flats = r.u8(); r.skip(1); const sharps = r.u8(); r.skip(7); if (ver >= V.V205) r.skip(2);
        const pop = x => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
        return { t: 'key', sharps: pop(sharps & 0x7F), flats: pop(flats & 0x7F) }; }
      case 2: { const style = r.u8(); r.skip(1); return { t: 'bar', brk: !!(style & 0x80) }; }
      case 3: r.skip(ver >= V.V205 ? 5 : 2); return { t: 'skip' }; // reprise 1/2
      case 4: if (ver < V.V170) r.skip(6); else if (ver < V.V200) r.skip(8); else { r.skip(8); r.str(); r.skip(9); } return { t: 'skip' };
      case 5: { const beats = r.i16(), bt = r.i16(); r.skip(2); return { t: 'time', sig: beats + '/' + (1 << bt) }; }
      case 6: { r.skip(2); const bpm = r.i16(); r.skip(1); if (old) r.skip(2); r.str(); return { t: 'tempo', bpm }; }
      case 7: r.skip(7); return { t: 'skip' };
      case 8: { const dur = r.u8(), d2 = r.bytes(3), a1 = r.bytes(2); r.skip(1); const a2 = r.bytes(1);
        if (ver <= V.V170) r.skip(2);
        if (ver >= V.V200 && (a2[0] & 0x40)) r.skip(1);
        return Object.assign({ t: 'note' }, noteInfo(dur, d2, a1, a2)); }
      case 9: case 18: { const dur = r.u8(), d2 = r.bytes(5); if (ver > V.V150) r.skip(2);
        const ticks = durTicks(dur & 0x0F, d2[3] & 0x04, d2[3] & 0x01, d2[1] & 0x0C);
        if (type === 18) { const kids = r.i16(); return { t: 'restcm', dur: ticks, kids }; }
        return { t: 'rest', dur: ticks }; }
      case 10: { const d1 = r.bytes(ver <= V.V170 ? 12 : 8);
        if (ver >= V.V200 && (d1[7] & 0x40)) r.skip(1);
        const kids = r.i16();
        return Object.assign({ t: 'chordcm', kids }, noteInfo(d1[0], d1.subarray(0, 3), d1.subarray(4, 6), d1.subarray(7, 8))); }
      case 11: r.skip(ver >= V.V170 ? 3 : ver <= V.V155 ? 4 : 2); return { t: 'skip' };
      case 12: r.skip(ver >= V.V170 ? 4 : 2); return { t: 'skip' };
      case 13: r.skip(2 + (ver <= V.V155 ? 30 : 32)); return { t: 'skip' };
      case 14: r.skip(4); return { t: 'skip' };
      case 15: case 16: r.skip(ver >= V.V170 ? 3 : 2); return { t: 'skip' };
      case 17: { r.skip(old ? 2 : 3); return { t: 'text', text: r.str() }; }
      case 20: r.skip((ver >= V.V205 ? 2 : 1) + 2); return { t: 'skip' };
      default: throw new Error('objet inconnu ' + type);
    }
  }

  // =================== partition → ChordPro ===================
  const CH_RE = /^\(?([A-G](?:#|b|♯|♭)?|Do|Ré|Re|Mi|Fa|Sol|La|Si)(?:#|b|♯|♭)?(?:m|min|maj|M|dim|aug|sus|add|°|ø|\+|-)?[0-9]{0,2}(?:(?:sus|add|maj|M|b|#|\+|-)?[0-9]{1,2})*(?:\/([A-G](?:#|b)?|Do|Ré|Re|Mi|Fa|Sol|La|Si)(?:#|b)?)?\)?$/;
  const isChord = t => { const s = String(t || '').trim(); return !!s && s.length <= 12 && CH_RE.test(s); };
  const MAJ_S = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'], MAJ_F = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'];
  const MIN_S = ['Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'A#m'], MIN_F = ['Am', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm', 'Abm'];
  function keyName(k) {
    if (!k) return '';
    const maj = k.sharps ? MAJ_S[k.sharps] : MAJ_F[k.flats || 0], min = k.sharps ? MIN_S[k.sharps] : MIN_F[k.flats || 0];
    if (k.tonic && min && min[0] === String(k.tonic)[0].toUpperCase() && maj && maj[0] !== min[0]) return min;
    return maj || '';
  }

  // découpe des paroles NWC : espace ou retour = fin de mot, « - » = fin de syllabe dans un mot,
  // « _ » = espace qui ne sépare pas les syllabes
  function syllables(text) {
    const out = []; let cur = '', nl = false;
    const flush = join => { if (cur) { out.push({ s: cur.replace(/_/g, ' '), join, nl }); nl = false; } cur = ''; };
    for (const c of String(text || '').replace(/\r\n?/g, '\n')) {
      if (c === '\n') { flush(false); if (out.length) nl = true; }
      else if (c === ' ' || c === '\t') flush(false);
      else if (c === '-') { if (cur) flush(true); }
      else cur += c;
    }
    flush(false);
    return out;
  }

  function convert(song, name) {
    const staffs = song.staffs.filter(s => s.objs.length || s.lyrics.length);
    // temps de chaque objet et premières infos (tonalité, mesure, tempo)
    let key = null, sig = '', bpm = 0;
    for (const s of staffs) {
      let t = 0;
      for (const o of s.objs) {
        o.time = t;
        if (o.t === 'note' || o.t === 'rest') t += o.dur || 0;
        else if (o.t === 'key' && !key) key = o;
        else if (o.t === 'time' && !sig) sig = o.sig;
        else if (o.t === 'tempo' && !bpm) bpm = o.bpm;
      }
    }
    const lyr = staffs.find(s => s.lyrics.some(l => syllables(l).length));
    // accords : textes reconnus comme accords, de préférence sur la portée des paroles
    const chordsOf = s => s.objs.filter(o => o.t === 'text' && (o.chord || isChord(o.text))).map(o => ({ time: o.time, c: String(o.text).trim().replace(/^\((.*)\)$/, '$1').replace(/♯/g, '#').replace(/♭/g, 'b') }));
    let chords = lyr ? chordsOf(lyr) : [];
    if (!chords.length) { for (const s of staffs) { const c = chordsOf(s); if (c.length) { chords = c; break; } } }
    chords.sort((a, b) => a.time - b.time);

    const head = [];
    const title = String(song.title || '').trim() || name || 'Sans titre';
    head.push('{title: ' + title + '}');
    const who = [song.author, song.lyricist].map(x => String(x || '').trim()).filter(Boolean);
    if (who.length) head.push('{artist: ' + who.join(' / ') + '}');
    const kn = keyName(key); if (kn) head.push('{key: ' + kn + '}');
    if (bpm) head.push('{tempo: ' + bpm + '}');
    if (sig && /^\d+\/\d+$/.test(sig)) head.push('{time: ' + sig + '}');

    const body = [];
    if (lyr) {
      const notes = lyr.objs.filter(o => o.t === 'note');
      const verses = lyr.lyrics.map(syllables).filter(v => v.length);
      // notes qui portent une syllabe : règles par défaut de NoteWorthy (ni note d'ornement, ni note liée
      // à la précédente, ni note au milieu d'un coulé), sauf réglage « toujours » / « jamais »
      const bearer = []; let prev = null;
      for (const o of notes) {
        const auto = !o.grace && !(prev && (prev.tie || prev.slur));
        bearer.push(o.syl === 1 ? true : o.syl === 2 ? false : auto);
        if (!o.grace) prev = o;
      }
      // accord → indice de la note où il tombe (première note qui commence à ce moment ou après)
      const chordAt = new Map();
      let ni = 0;
      for (const c of chords) {
        while (ni < notes.length && notes[ni].time + (notes[ni].dur || 0) <= c.time && notes[ni].time < c.time) ni++;
        if (ni >= notes.length) break;
        chordAt.set(ni, (chordAt.get(ni) || '') + '[' + c.c + ']');
      }
      verses.forEach((syl, vi) => {
        // supprime le numéro de couplet en tête (« 1. », « 2) »)
        if (syl[0] && /^\d+[.)]?$/.test(syl[0].s.trim()) && syl.length > 1) { syl[1].nl = syl[0].nl; syl.shift(); }
        if (syl[0]) syl[0].s = syl[0].s.replace(/^\d+[.)]\s*/, '');
        const lines = []; let line = '', si = 0, pend = '';
        const hasNl = syl.some(x => x.nl);
        for (let k = 0; k < notes.length && si < syl.length; k++) {
          const ch = chordAt.get(k);
          if (!bearer[k]) { if (ch) { if (line) line = line.replace(/\s+$/, '') + ch + ' '; else pend += ch; } continue; }
          const x = syl[si++];
          if ((x.nl || (!hasNl && line.length > 42 && !line.endsWith('-'))) && line) { lines.push(line); line = ''; }
          line += pend + (ch || '') + x.s; pend = '';
          line += x.join ? '' : ' ';
          if (!hasNl && /[.;!?]$/.test(x.s)) { lines.push(line); line = ''; }
        }
        // paroles en trop (plus de syllabes que de notes) : ajoutées telles quelles
        while (si < syl.length) { const x = syl[si++]; if (x.nl && line) { lines.push(line); line = ''; } line += x.s + (x.join ? '' : ' '); }
        if (line.trim() || pend) lines.push(line + pend);
        body.push('');
        body.push(verses.length > 1 ? '{start_of_verse: Couplet ' + (vi + 1) + '}' : '{start_of_verse}');
        for (const l of lines) body.push(l.replace(/\s+$/, ''));
        body.push('{end_of_verse}');
      });
    } else if (chords.length) {
      // pas de paroles : grille d'accords, une ligne par groupe de mesures
      const src = staffs.find(s => chordsOf(s).length);
      let line = [], bars = 0;
      for (const o of src.objs) {
        if (o.t === 'text' && (o.chord || isChord(o.text))) line.push('[' + String(o.text).trim() + ']');
        if (o.t === 'bar' && line.length) { bars++; if (o.brk || bars % 4 === 0) { body.push(line.join(' ')); line = []; } else line.push('|'); }
      }
      if (line.length) body.push(line.join(' ').replace(/\s*\|\s*$/, ''));
      body.unshift('', '{comment: Grille d\'accords (pas de paroles dans le fichier)}');
    }
    return { text: head.concat(body).join('\n').trim() + '\n', lyrics: !!lyr, chords: chords.length, title };
  }

  async function toChordPro(bytes, name) {
    let b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (latin(b.subarray(0, 5)) === '[NWZ]') b = await inflate(b.subarray(6));
    const start = latin(b.subarray(0, 64));
    let song;
    if (/!NoteWorthyComposer/.test(start)) song = parseText(decode(b));
    else if (start.startsWith('[NoteWorthy ArtWare]')) song = parseBinary(b);
    else throw new Error('pas un fichier NoteWorthy Composer');
    return convert(song, String(name || '').replace(/\.[^.]+$/, ''));
  }

  root.NWC = { toChordPro, isChord, syllables };
  if (typeof module !== 'undefined') module.exports = root.NWC;
})(typeof window !== 'undefined' ? window : globalThis);
