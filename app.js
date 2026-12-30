// Sets & Notes v216
(async () => {
// ---------- Configuration de la synchronisation (projet Supabase) ----------
const SB_URL = 'https://hblqrpppbtljrncpjrsy.supabase.co';
// Clé publique « anon » : faite pour être visible ; les règles d'accès (RLS) protègent les données
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhibHFycHBwYnRsanJuY3BqcnN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzA4OTMsImV4cCI6MjExMTQwNjg5M30.tZCrrkVBTFD_PrOkWvqQMxjDh91H7N0mzAHhI6lIiMs';
const $ = s => document.querySelector(s);
const body = $('#body');
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'
};

// Les messages de réussite reçoivent une petite coche dorée qui se dessine.
const OK_RE = /^(Restauré|Enregistré|Sauvegard|Synchronisé|Copié|Ajouté|Exporté|Importé|Partagé|Envoyé|Rangé|Lié|Créé|Dupliqué|Récupéré|Supprimé définitivement|Mot de passe (changé|modifié))/;
function toast(m) {
  const t = document.createElement('div'); t.className = 'toast';
  if (OK_RE.test(m)) t.innerHTML = '<svg class="tck" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/><path d="m6 10.5 2.7 2.6L14 7.6"/></svg>';
  t.append(m); document.body.append(t); setTimeout(() => t.remove(), 3500);
}
// Curseur dans le premier champ d'une nouvelle fiche, sauf si un autre champ a déjà été touché entre-temps
const focusSoon = sel => setTimeout(() => { const a = document.activeElement; if (!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) && a.getClientRects().length)) $(sel).focus(); }, 60);
// Pages vides : petit dessin au trait doré + phrase
const EILL = {
  notes: '<path class="f" d="M24 12h26l12 12v48H24z"/><path d="M24 12h26l12 12v48H24zM50 12v12h12M32 38h22M32 47h22M32 56h14"/>',
  songs: '<path d="M10 30h64M10 38h64M10 46h64M10 54h64M10 62h64"/><path class="f" d="M38 58a6 5 0 1 1-1-4V24l20-5v30a6 5 0 1 1-1-4"/><path d="M37 54V24l20-5v30"/>',
  sets: '<rect class="f" x="32" y="10" width="20" height="36" rx="10"/><rect x="32" y="10" width="20" height="36" rx="10"/><path d="M24 38c0 10 8 18 18 18s18-8 18-18M42 56v14M32 72h20M38 22h8M38 30h8"/>',
  members: '<circle class="f" cx="34" cy="32" r="10"/><circle cx="34" cy="32" r="10"/><path d="M16 68c0-11 8-18 18-18s18 7 18 18M54 24a9 9 0 0 1 0 17M58 50c7 2 12 8 12 17"/>',
  search: '<circle class="f" cx="36" cy="36" r="18"/><circle cx="36" cy="36" r="18"/><path d="m50 50 18 18M28 36h16"/>'
};
const nsyncHTML = what => '<p class="empty-st nsync">☁️ Récupération ' + what + ' depuis le cloud…</p>';
function emptyHTML(kind, text) {
  const [head, ...rest] = String(text).split('<br>');
  return `<div class="empty"><svg class="eill" viewBox="0 0 84 84" aria-hidden="true">${EILL[kind] || EILL.search}</svg><b>${head}</b>${rest.join('<br>')}</div>`;
}
// Petite fenêtre pour modifier une valeur : titre, champ, suggestions à toucher, Enregistrer.
// opts : { type: 'text' | 'number', placeholder, sugg: [..], tap: true (taper le tempo), clear: 'Effacer' }
function valueSheet(title, value, opts, onSave) {
  opts = opts || {};
  const sh = sheet(`<p>${esc(title)}</p><input class="fld vsin" ${opts.type === 'number' ? 'type="number" inputmode="numeric" min="20" max="300"' : 'autocomplete="off"'} placeholder="${esc(opts.placeholder || '')}">`
    + (opts.sugg && opts.sugg.length ? `<div class="chips vssug">${opts.sugg.map(v => `<button type="button" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : '')
    + (opts.tap ? '<button type="button" class="alt vstap">Taper le tempo (4 fois ou plus)</button>' : '')
    + `<button type="button" class="ok vsok">Enregistrer</button>${opts.clear && value ? `<button type="button" class="alt vsclr">${esc(opts.clear)}</button>` : ''}<button class="cancel">Annuler</button>`);
  sh.classList.add('vsheet');
  const inp = sh.querySelector('.vsin'); inp.value = value || '';
  setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 60);
  const done = v => { sh.remove(); onSave(v); };
  sh.querySelector('.vsok').onclick = () => done(clean(inp.value));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(clean(inp.value)); } });
  if (sh.querySelector('.vsclr')) sh.querySelector('.vsclr').onclick = () => done('');
  sh.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v); });
  if (opts.tap) { let taps = []; sh.querySelector('.vstap').onclick = e => {
    const t = performance.now(); taps = taps.filter(x => t - x < 3000); taps.push(t); haptic();
    if (taps.length >= 2) { const gaps = taps.slice(1).map((x, k) => x - taps[k]); inp.value = Math.round(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)); }
    e.target.textContent = taps.length < 4 ? 'Encore… (' + taps.length + ')' : 'Tempo : ' + inp.value + ' BPM — tape encore pour affiner';
  }; }
  return sh;
}
function ask(msg, ok, label = 'Supprimer') {
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<div><p></p><button class="danger"></button><button class="cancel">Annuler</button></div>';
  s.querySelector('.danger').textContent = label;
  s.querySelector('p').textContent = msg;
  s.onclick = e => { if (e.target.classList.contains('danger')) ok(); if (e.target === s || e.target.tagName === 'BUTTON') s.remove(); };
  document.body.append(s);
}

// ---------- Stockage (IndexedDB : notes + fichiers audio) ----------
// La connexion peut être fermée par le navigateur (Android : manque de place, appli longtemps en
// arrière-plan, données effacées…) : on la rouvre alors toute seule et on refait l'opération, au lieu
// de rester bloqué (notes qui ne se chargent plus).
let db = null, dbOpening = null;
function openDb() {
  if (dbOpening) return dbOpening;
  dbOpening = new Promise((res, rej) => {
    const r = indexedDB.open('notes-app', 5);
    r.onupgradeneeded = () => { const d = r.result; for (const n of ['notes', 'audio', 'songs', 'sets', 'items', 'recs', 'pnotes', 'rsvps', 'video']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' }); };
    r.onsuccess = () => {
      const d = r.result;
      // une autre fenêtre ouvre une version plus récente de l'app : on libère la base pour qu'elle se mette à jour
      d.onversionchange = () => { try { d.close(); } catch (e) {} if (db === d) db = null; };
      d.onclose = () => { if (db === d) db = null; }; // fermée par le navigateur
      db = d; res(d);
    };
    r.onerror = () => rej(r.error);
    r.onblocked = () => {};
  }).finally(() => { dbOpening = null; });
  return dbOpening;
}
try { await openDb(); navigator.storage?.persist?.(); } catch (e) { toast('Stockage indisponible sur ce navigateur'); return; }
const dbGone = e => e && (e.name === 'InvalidStateError' || e.name === 'TransactionInactiveError' || /clos(ing|ed)|connection/i.test(e.message || ''));
const tx1 = (st, mode, fn) => new Promise((res, rej) => {
  const t = db.transaction(st, mode), r = fn(t.objectStore(st));
  t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new DOMException('Transaction interrompue', 'AbortError'));
});
async function tx(st, mode, fn) {
  for (let k = 0; ; k++) {
    try { if (!db) await openDb(); return await tx1(st, mode, fn); }
    catch (e) {
      if (k < 2 && (dbGone(e) || !db || (e && e.name === 'AbortError' && k === 0))) { try { db && db.close(); } catch (x) {} db = null; await new Promise(r => setTimeout(r, 120 * (k + 1))); continue; }
      if (e && e.name === 'VersionError') { location.reload(); }
      throw e;
    }
  }
}
// Repères « quelque chose a changé » pour les notes et les fichiers audio de l'appareil : tant qu'ils
// ne bougent pas, on ne relit pas tout (notes) et on ne revérifie pas tout (audios) à chaque synchro.
let noteGen = 0, audGen = 0, noteMemo = null;
const stMark = st => { if (st === 'notes') noteGen++; else if (st === 'audio') audGen++; };
const getAudio = id => tx('audio', 'readonly', s => s.get(id));
const all = st => tx(st, 'readonly', s => s.getAll());
const get = (st, id) => tx(st, 'readonly', s => s.get(id));
const put = (st, o) => { stMark(st); return tx(st, 'readwrite', s => s.put(o)).finally(() => stMark(st)); };
const del = (st, id) => { stMark(st); return tx(st, 'readwrite', s => s.delete(id)).finally(() => stMark(st)); };
// Plusieurs écritures en une seule fois : bien plus rapide qu'une transaction par document
const putMany = (st, puts, dels = []) => { stMark(st); return tx(st, 'readwrite', s => { for (const o of puts) s.put(o); for (const id of dels) s.delete(id); }).finally(() => stMark(st)); };
const putNote = n => put('notes', n), delNote = id => del('notes', id), putAudio = a => put('audio', a), delAudio = id => del('audio', id);
// Toutes les notes de l'appareil (relues seulement si l'une d'elles a changé)
async function allNotes() {
  let list;
  if (noteMemo && noteMemo.gen === noteGen) list = noteMemo.list;
  else { const gen = noteGen; list = await all('notes'); if (gen === noteGen) noteMemo = { gen, list }; }
  // Une modification n'est écrite sur l'appareil qu'un quart de seconde plus tard : on en tient compte
  // tout de suite (sinon une note à peine supprimée, épinglée ou créée s'affichait dans son ancien état)
  const late = new Map(); try { for (const [k, o] of pend.values()) if (k === 'note') late.set(o.id, o); } catch (e) {}
  if (!late.size) return list;
  const out = list.map(o => { const l = late.get(o.id); if (l) late.delete(o.id); return l || o; });
  return [...out, ...late.values()];
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = s => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dfmt = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

let nav = [], songs = new Map(), sets = new Map(), items = new Map(), recDocs = new Map(), pnotes = new Map(), rsvps = new Map();
let touched = false, notes = [], cur = null, dirty = false, saveT, range = null, playing = null, rec = null, urls = {}, blobs = {};

// ---------- Liste ----------
const renderList = () => renderTab();
const NOTE_FILTERS = [['', 'Toutes les notes'], ['pin', '📌 Épinglées'], ['rec', '🎙 Avec audio'], ['week', '🗓 Cette semaine']];
let noteFilterCounts = [];
const nowSyncing = () => { try { return !!(user && (syncing || (!linked() && navigator.onLine))); } catch (e) { return false; } };
async function renderNotes() {
  // épinglées d'abord, puis les plus récentes
  let fresh;
  try { fresh = await allNotes(); }
  catch (e) { console.warn('notes', e); html($('#grid'), `<div class="nerr"><b>Les notes n'ont pas pu être lues sur cet appareil.</b><small>Le téléphone a fermé le stockage de l'app (place, mise en veille…). Tes notes synchronisées sont en sécurité dans le cloud.</small><button type="button" class="ok" data-nretry>Réessayer</button></div>`); return; }
  notes = fresh.filter(n => !n.deleted).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.edited || 0) - (a.edited || 0));
  const q = $('#q').value.trim().toLowerCase();
  let nf = pref('noteFilter', ''); if (!NOTE_FILTERS.some(f => f[0] === nf)) nf = '';
  const week = Date.now() - 7 * 864e5;
  const okF = (n, k) => k === 'pin' ? n.pinned : k === 'rec' ? n.recs > 0 : k === 'week' ? (n.edited || 0) >= week : true, ok = n => okF(n, nf);
  // Dossiers : celui choisi limite la liste (la recherche, elle, cherche dans tous les dossiers)
  const fds = noteFolders(), fd = curFolder(fds);
  const inFd = n => q || !fd ? true : fd === NOFOLDER ? !n.folder : n.folder === fd;
  const scope = notes.filter(inFd);
  // Filtre choisi (bouton à côté de la recherche) : une seule pastille, qu'on touche pour l'enlever
  noteFilterCounts = NOTE_FILTERS.map(([k]) => scope.filter(n => okF(n, k)).length);
  html($('#tagbar'), nf ? `<button data-nf="" class="on" aria-label="Enlever ce filtre">${NOTE_FILTERS.find(x => x[0] === nf)[1]} <i>${noteFilterCounts[NOTE_FILTERS.findIndex(x => x[0] === nf)]}</i><em>✕</em></button>` : '');
  $('#tagbar').classList.toggle('hidden', !nf);
  $('#l-filt').classList.toggle('hidden', notes.length < 2 && !nf); $('#l-filt').classList.toggle('on', !!nf);
  const unfiled = notes.filter(n => !n.folder).length;
  const fchip = (k, label, n) => `<button type="button" data-fd="${esc(k)}" class="${k === fd ? 'on' : ''}">${label} <i>${n}</i></button>${k && k === fd ? `<button type="button" class="fdm" data-fdm aria-label="Gérer le dossier" title="Gérer le dossier">⋯</button>` : ''}`;
  const fbar = notes.length || fds.length ? `${fchip('', '🗂 Toutes', notes.length)}${fds.map(f => fchip(f, '📁 ' + esc(f), notes.filter(n => n.folder === f).length)).join('')}${fds.length && unfiled ? fchip(NOFOLDER, 'Sans dossier', unfiled) : ''}<button type="button" class="fdnew" data-fdnew aria-label="Nouveau dossier">＋ Dossier</button>` : '';
  html($('#nfold'), fbar); $('#nfold').classList.toggle('hidden', !fbar);
  const list = notes.filter(n => inFd(n) && ok(n) && (!q || ((n.title || '') + ' ' + (n.text || '') + ' ' + docsOf(n).map(d => d.n).join(' ')).toLowerCase().includes(q)));
  $('#count').textContent = notes.length + (notes.length > 1 ? ' notes' : ' note');
  const nin = inboxRecs().length;
  html($('#grid'), (nin && !(fd && !q) ? `<button type="button" class="inboxc"><span class="inbi">🎙</span><span><b>Enregistrements sauvages</b><small>${nin} à ranger : lier à un chant ou transformer en note</small></span><i>${nin}</i></button>` : '') + (list.length ? list.map(n => `<button class="card${n.pinned ? ' pinned' : ''}" data-id="${esc(n.id)}"><b>${n.pinned ? '<span class="pin">📌</span>' : ''}${esc(clean(n.title || '') || 'Sans titre')}</b><span>${esc((n.text || '').slice(0, 400))}</span><small><time>${esc(new Date(n.edited || Date.now()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</time>${n.recs ? `<em>${I.mic}${esc(n.recs)}</em>` : ''}${docsOf(n).length ? `<em>📎 ${docsOf(n).length}</em>` : ''}${n.folder && (!fd || q) ? `<em class="nfl">📁 ${esc(n.folder)}</em>` : ''}</small></button>`).join('')
    : (!q && !nf && !notes.length && nowSyncing() ? nsyncHTML('de tes notes') : emptyHTML(q || nf ? 'search' : 'notes', q ? 'Aucun résultat' : nf ? 'Aucune note pour ce filtre.' : fd && fd !== NOFOLDER ? 'Ce dossier est vide.<br>Touche + pour y écrire une note, ou ⋯ pour y ranger des notes.' : 'Aucune note.<br>Touche + pour commencer.'))));
}
// recherche : on attend une courte pause dans la frappe quand la liste est longue
// (d'autant plus courte que l'appareil est rapide)
let qT = 0, qMs = 20; $('#q').addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { const t = performance.now(); renderList(); qMs = performance.now() - t; }, songs.size > 300 ? Math.min(140, 40 + qMs * 2) : 0); });
$('#nfold').addEventListener('click', e => {
  const fb = e.target.closest('[data-fd]'); if (fb) { setPref('noteFolder', fb.dataset.fd); haptic(); renderNotes(); return; }
  if (e.target.closest('[data-fdnew]')) { folderNameSheet('Nouveau dossier', '', name => { addFolder(name); setPref('noteFolder', name); renderNotes(); toast('Dossier « ' + name + ' » créé'); }); return; }
  if (e.target.closest('[data-fdm]')) { folderManage(curFolder(noteFolders())); return; }
});
$('#grid').addEventListener('click', e => {
  if (e.target.closest('.inboxc')) { inboxSheet(); return; } const c = e.target.closest('.card'); if (c) openNote(notes.find(n => n.id === c.dataset.id)); });
const newNote = () => { const f = curFolder(noteFolders()), folder = f && f !== NOFOLDER ? f : ''; openNote({ id: uid(), title: '', html: '', text: '', recs: 0, edited: Date.now(), team: null, _ts: folder ? { folder: now() } : {}, ver: 0, seq: 0, ...(folder ? { folder } : {}) }); };

// ---------- Dossiers de notes ----------
// Le dossier est un simple champ de la note (synchronisé avec elle). Un dossier encore vide est
// gardé sur cet appareil jusqu'à ce qu'on y range une note.
const NOFOLDER = '~sans';
const fdExtra = () => { try { return JSON.parse(pref('noteFolders', '[]')).filter(x => typeof x === 'string' && x); } catch (e) { return []; } };
const fdSort = a => [...new Set(a)].sort((x, y) => x.localeCompare(y, 'fr', { sensitivity: 'base', numeric: true }));
function noteFolders() { return fdSort([...notes.map(n => n.folder).filter(Boolean), ...fdExtra()]); }
function curFolder(fds) { const f = pref('noteFolder', ''); return f === NOFOLDER && fds.length ? f : fds.includes(f) ? f : ''; }
function addFolder(name) { setPref('noteFolders', JSON.stringify(fdSort([...fdExtra(), name]))); }
function dropFolder(name) { setPref('noteFolders', JSON.stringify(fdExtra().filter(x => x !== name))); }
const fdClean = v => { const x = String(v || '').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); return x === NOFOLDER ? '' : x; };
function folderNameSheet(title, value, done) {
  const sh = sheet(`<p>${esc(title)}</p><input class="fdin" type="text" maxlength="40" placeholder="Nom du dossier (ex. Répétitions, Idées…)" value="${esc(value)}" enterkeyhint="done"><button type="button" class="ok fdgo">${value ? 'Renommer' : 'Créer'}</button><button type="button" class="cancel">Annuler</button>`);
  const inp = sh.querySelector('.fdin'); setTimeout(() => { inp.focus(); inp.select(); }, 60);
  const go = () => {
    const name = fdClean(inp.value); if (!name) { inp.focus(); return; }
    if (name !== value && noteFolders().some(f => f.toLowerCase() === name.toLowerCase())) { toast('Un dossier porte déjà ce nom'); inp.focus(); return; }
    sh.remove(); if (name !== value) done(name);
  };
  sh.querySelector('.fdgo').onclick = go; inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}
function setFolder(n, folder) { if ((n.folder || '') === folder) return; edit('note', n, { folder }); }
function folderManage(fd) {
  if (!fd || fd === NOFOLDER) return;
  const inside = notes.filter(n => n.folder === fd).length;
  const sh = sheet(`<p>📁 ${esc(fd)}<small>${inside} note${inside > 1 ? 's' : ''}</small></p><button type="button" class="alt fdadd">Ranger des notes dans ce dossier</button><button type="button" class="alt fdren">Renommer</button><button type="button" class="alt danger fddel">Supprimer le dossier</button><button type="button" class="cancel">Fermer</button>`);
  sh.querySelector('.fdadd').onclick = () => { sh.remove(); folderFill(fd); };
  sh.querySelector('.fdren').onclick = () => { sh.remove(); folderNameSheet('Renommer le dossier', fd, name => { for (const n of notes) if (n.folder === fd) setFolder(n, name); dropFolder(fd); if (!inside) addFolder(name); setPref('noteFolder', name); flush().then(renderNotes); toast('Dossier renommé'); }); };
  sh.querySelector('.fddel').onclick = () => { sh.remove(); ask(`Supprimer le dossier « ${fd} » ?` + (inside > 1 ? ` Ses ${inside} notes ne sont pas supprimées : elles retournent dans « Sans dossier ».` : inside ? ' Sa note n’est pas supprimée : elle retourne dans « Sans dossier ».' : ''), () => { for (const n of notes) if (n.folder === fd) setFolder(n, ''); dropFolder(fd); setPref('noteFolder', ''); flush().then(renderNotes); toast('Dossier supprimé'); }, 'Supprimer le dossier'); };
}
// Cocher les notes à ranger dans un dossier
function folderFill(fd) {
  const list = notes.slice().sort((a, b) => (a.folder === fd ? 0 : 1) - (b.folder === fd ? 0 : 1) || (b.edited || 0) - (a.edited || 0));
  const sh = sheet(`<p>Ranger dans « ${esc(fd)} »</p><div class="fdlist">${list.map(n => `<label class="fdrow"><input type="checkbox" value="${esc(n.id)}"${n.folder === fd ? ' checked' : ''}><span><b>${esc(clean(n.title || '') || 'Sans titre')}</b><small>${n.folder && n.folder !== fd ? '📁 ' + esc(n.folder) : n.folder ? '' : 'Sans dossier'}</small></span></label>`).join('') || '<em>Aucune note.</em>'}</div><button type="button" class="ok fdok">Valider</button><button type="button" class="cancel">Annuler</button>`);
  sh.querySelector('.fdok').onclick = () => {
    let k = 0;
    for (const c of sh.querySelectorAll('.fdrow input')) { const n = notes.find(x => x.id === c.value); if (!n) continue; if (c.checked && n.folder !== fd) { setFolder(n, fd); k++; } else if (!c.checked && n.folder === fd) { setFolder(n, ''); k++; } }
    sh.remove(); flush().then(renderNotes); if (k) toast(k + ' note' + (k > 1 ? 's' : '') + ' rangée' + (k > 1 ? 's' : ''));
  };
}
// Choisir le dossier d'une note (depuis la note ouverte)
function folderPick(n, after) {
  const fds = noteFolders();
  const sh = sheet(`<p>Dossier de la note</p>${fds.map(f => `<button type="button" class="alt${n.folder === f ? ' on' : ''}" data-pick="${esc(f)}">📁 ${esc(f)}${n.folder === f ? ' ✓' : ''}</button>`).join('')}<button type="button" class="alt${!n.folder ? ' on' : ''}" data-pick="">Sans dossier${!n.folder ? ' ✓' : ''}</button><button type="button" class="alt fdnw">＋ Nouveau dossier</button><button type="button" class="cancel">Annuler</button>`);
  const apply = f => { setFolder(n, f); if (after) after(); toast(f ? 'Note rangée dans « ' + f + ' »' : 'Note retirée du dossier'); haptic(); };
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-pick]'); if (b) { sh.remove(); apply(b.dataset.pick); return; }
    if (e.target.closest('.fdnw')) { sh.remove(); folderNameSheet('Nouveau dossier', '', name => { addFolder(name); apply(name); }); }
  });
}

// ---------- Éditeur ----------
async function openNote(n) {
  if (n && (n.title || n.html)) rememberPlace({ v: 'note', id: n.id });
  cur = n; dirty = false; touched = false; range = null; noteUndo = []; noteSnapT = 0;
  setTimeout(undoUI);
  setTheme(null);
  $('#title').value = n.title || '';
  body.innerHTML = n.html || '';
  $('#date').textContent = dfmt(n.edited || Date.now());
  showView('editor');
  $('.scroller').scrollTop = 0;
  if (!n.title && !n.html) setTimeout(() => { const a = document.activeElement; if (cur === n && (!a || a === document.body)) $('#title').focus(); }, 50);
  for (const k of body.querySelectorAll('.nkey')) { k.contentEditable = 'false'; k.textContent = keyLabel(k.dataset.k); } // notation Do/C à jour
  for (const c of body.querySelectorAll('.nsong')) { c.contentEditable = 'false'; nsongRefresh(c); }
  hideSugg(); setTimeout(noteBarSync, 50);
  noteDocClose(); drawNoteDocs(); noteDocsSoon();
  const nv = $('#n-vcam'); nv.__sig = null; html(nv, ''); renderVids(nv, n.id);
  for (const old of body.querySelectorAll('.rec')) {
    // Reconstruit le lecteur (met aussi à jour les anciens enregistrements sans titre)
    const c = chip(old.dataset.id, +old.dataset.d || 0, old.dataset.title);
    if (old.dataset.marks) { c.dataset.marks = old.dataset.marks; }
    old.replaceWith(c); if (c.dataset.marks) drawTicks(c);
    const a = await getAudio(c.dataset.id);
    if (a) { const bl = await playableBlob(a); if (!urls[c.dataset.id]) urls[c.dataset.id] = URL.createObjectURL(bl); memBlob(c.dataset.id, bl); }
  }
}
function showList() {
  // Un enregistrement en cours continue (mini-lecteur en haut) : on garde seulement son fichier
  const keep = {}; for (const id in urls) if (mini.a && mini.a.src === urls[id]) keep[id] = urls[id]; else URL.revokeObjectURL(urls[id]);
  urls = keep; blobs = {}; noteDocClose();
  nav = []; render();
}
function sched() { dirty = touched = true; clearTimeout(saveT); saveT = setTimeout(save, 400); }
async function save() {
  clearTimeout(saveT);
  if (!cur || !dirty) return;
  captureNote();
}
// Contenu actuel de l'éditeur (lecteurs audio remis à zéro, pour comparer et enregistrer)
function noteDomHtml() { const a = body.cloneNode(true); a.querySelectorAll('.rec').forEach(resetChip); return a.innerHTML; }
function captureNote() {
  clearTimeout(saveT);
  if (!cur || $('#editor').classList.contains('hidden')) return;
  dirty = false;
  const b = body.cloneNode(true); b.querySelectorAll('.rec').forEach(r => r.remove());
  b.querySelectorAll('div,p,li,br').forEach(e => e.before(' '));
  // Seuls les champs réellement modifiés sont horodatés (fusion champ par champ)
  const v = { title: $('#title').value, html: noteDomHtml(), text: b.textContent.replace(/\s+/g, ' ').trim(), recs: body.querySelectorAll('.rec').length };
  const f = {}; for (const k in v) if (cur[k] !== v[k]) f[k] = v[k];
  if (!Object.keys(f).length) return;
  f.edited = Date.now();
  edit('note', cur, f);
  $('#date').textContent = dfmt(cur.edited);
}
$('#title').addEventListener('beforeinput', noteSnap);
body.addEventListener('beforeinput', noteSnap);
$('#title').addEventListener('input', sched);
body.addEventListener('input', e => {
  // Entrée sur une ligne de structure : la nouvelle ligne reste une structure
  if (e.inputType === 'insertParagraph') {
    const s = getSelection(), line = s.rangeCount && lineAt(s.getRangeAt(0));
    const blk = line && line.blk;
    if (blk && !isSt(blk)) {
      let prev = blk.previousSibling; while (isRec(prev)) prev = prev.previousSibling;
      if (isSt(prev)) blk.classList.add('st');
    }
    stState();
  }
  sched();
});
$('#title').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); body.focus(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); flush(); } });

$('#back').onclick = async () => {
  if (rec) await stopRec();
  await save(); await flush(); // écrit tout de suite sur l'appareil : la liste relit la bonne version
  if (cur && !clean(cur.title || '') && !(cur.text || '').trim() && !cur.recs && !docsOf(cur).length && !$('#title').value.trim() && !body.textContent.trim() && !body.querySelector('.rec')) await removeNote(cur, []);
  cur = null; showList(); syncSoon(300);
};
$('#del').onclick = () => ask('Supprimer cette note ?', async () => {
  if (rec) await stopRec();
  stopPlay();
  await removeNote(cur, [...body.querySelectorAll('.rec')].map(r => r.dataset.id));
  cur = null; dirty = false; showList(); syncSoon(300);
});

// Sélection / insertion
document.addEventListener('selectionchange', () => { const s = getSelection(); if (s.rangeCount && body.contains(s.anchorNode)) { range = s.getRangeAt(0).cloneRange(); stState(); } });
// Le bouton Structure est allumé quand le curseur est sur une ligne de structure
function stState() {
  const line = range && lineAt(range);
  $('[data-cmd=struct]').classList.toggle('on', !!(line && isSt(line.blk)));
  for (const c of ['bold', 'italic', 'underline']) { let on = false; try { on = !!range && document.queryCommandState(c); } catch (e) {} $('[data-cmd=' + c + ']').classList.toggle('on', on); }
  $('#n-aa').classList.toggle('on', !!$('#n-fmt .on'));
}
function placeRange() {
  body.focus();
  const s = getSelection(); s.removeAllRanges();
  if (range && body.contains(range.startContainer)) s.addRange(range);
  else { const r = document.createRange(); r.selectNodeContents(body); r.collapse(false); s.addRange(r); }
  const r = s.getRangeAt(0);
  const p = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
  const chipEl = p.closest && p.closest('.rec');
  if (chipEl) { r.setStartAfter(chipEl); r.collapse(true); }
  return r;
}
// Position du curseur sans activer la saisie (pas de clavier qui s'ouvre sur iPad / iPhone)
function quietRange() {
  let r;
  if (range && body.contains(range.startContainer)) r = range.cloneRange();
  else { r = document.createRange(); r.selectNodeContents(body); r.collapse(false); }
  const p = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
  const chipEl = p.closest && p.closest('.rec,.nst,.nkey,.nsong');
  if (chipEl) { r.setStartAfter(chipEl); r.collapse(true); }
  return r;
}
const kbOpen = () => document.activeElement === body;
function caretAt(node, offset) { const r = document.createRange(); r.setStart(node, offset); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); range = r.cloneRange(); }
function insertBlock(node) {
  const r = placeRange(); r.deleteContents();
  const after = document.createElement('div'); after.innerHTML = '<br>';
  r.insertNode(after); r.insertNode(node);
  caretAt(after, 0); sched();
}

// Barre d'outils (pointerdown bloqué pour garder le clavier ouvert)
$('.tools').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
$('.tools').addEventListener('click', e => {
  const b = e.target.closest('[data-cmd]'); if (!b) return;
  noteSnapT = 0; noteSnap(); noteSnapT = 0;
  const c = b.dataset.cmd;
  if (c === 'struct') {
    toggleStructure(placeRange());
  } else if (c === 'pills') {
    const had = kbOpen(), r = quietRange(); r.deleteContents();
    const blk = noteStBlock([]), after = document.createElement('div'); after.innerHTML = '<br>';
    r.insertNode(after); r.insertNode(blk);
    if (!had) body.blur();
    sched(); noteStSheet(blk, true, had);
    return;
  } else if (c === 'key') {
    // Pastille de tonalité (Ré, Mi♭m…) à l'endroit du curseur ; on la touche pour la changer
    const had = kbOpen(), r = quietRange();
    if (!had) body.blur();
    keySheet(null, k => {
      if (!k) return;
      noteSnapT = 0; noteSnap(); noteSnapT = 0;
      r.deleteContents();
      const chipK = noteKeyChip(k), sp = document.createTextNode('\u00a0');
      r.insertNode(sp); r.insertNode(chipK);
      // collée au mot d'avant : on ajoute une espace (« Adonaï Ré » et pas « AdonaïRé »)
      const pv = chipK.previousSibling;
      if (pv && pv.nodeType === 3 && /\S$/.test(pv.textContent)) chipK.before(document.createTextNode(' '));
      const after = document.createRange(); after.setStart(sp, 1); after.collapse(true); range = after;
      if (had) { body.focus(); caretAt(sp, 1); }
      sched();
    }, 'Annuler');
    return;
  } else if (c === 'check') {
    const r = placeRange(); r.deleteContents();
    const d = document.createElement('div');
    d.innerHTML = '<i class="cb" contenteditable="false"></i> ';
    r.insertNode(d); caretAt(d.lastChild, 1);
  } else {
    placeRange();
    document.execCommand(c === 'list' ? 'insertUnorderedList' : c); stState();
  }
  sched();
});


// ---------- Chants dans une note : reconnus dans la bibliothèque ----------
// En tapant une ligne (« Ado… »), une barre propose les chants qui correspondent. Choisi, le titre
// devient une pastille reliée à la fiche (toucher = aperçu paroles/accords). Un chant pas encore
// dans la bibliothèque devient une pastille « + » : on crée sa fiche quand on veut, avec les
// enregistrements qui le suivent dans la note.
function nsongRefresh(c) {
  const s = c.dataset.song && songs.get(c.dataset.song);
  c.classList.toggle('new', !s);
  if (s) { c.textContent = clean(s.title || '') || c.textContent; c.dataset.kl = s.key ? keyLabel(s.key) : ''; } else c.dataset.kl = '';
}
function noteSongChip(title, song) {
  const c = document.createElement('span'); c.className = 'nsong'; c.contentEditable = 'false';
  c.dataset.song = song ? song.id : ''; c.textContent = song ? clean(song.title || '') : title; nsongRefresh(c); return c;
}
let suggT = 0, suggLine = null;
function hideSugg() { $('#n-sugg').classList.add('hidden'); suggLine = null; }
function noteSongSuggest() {
  clearTimeout(suggT);
  suggT = setTimeout(() => {
    if (document.activeElement !== body) return hideSugg();
    const line = lineAt(range);
    if (!line || !line.text || (line.blk && (isSt(line.blk) || line.blk.querySelector('.nsong,.nst,.rec'))) || (line.s && [line.s, line.e].some(n => n && n.nodeType === 1 && n.closest && n.closest('.nsong')))) return hideSugg();
    const q = fold(line.text.replace(/^\s*(\d+[.)]|[-•*])\s*/, '')).trim();
    if (q.length < 3 || q.length > 60) return hideSugg();
    const hits = [];
    for (const s of songs.values()) {
      const t = foldTitle(s); if (!t) continue;
      const i = t.indexOf(q); if (i < 0) continue;
      hits.push([i === 0 ? 0 : 1, (s.team || null) === (space || null) ? 0 : 1, t.length, s]);
    }
    hits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    suggLine = line;
    const raw = clean(line.text.replace(/^\s*(\d+[.)]|[-•*])\s*/, ''));
    html($('#n-sugg'), hits.slice(0, 3).map(([, , , s]) => `<button type="button" data-sg="${esc(s.id)}"><b>♪ ${esc(clean(s.title || ''))}</b>${s.key ? `<i>${esc(keyLabel(s.key))}</i>` : ''}${s.team ? `<small>${esc(spaceName(s.team))}</small>` : ''}</button>`).join('')
      + `<button type="button" class="sgnew" data-sgnew="1">＋ « ${esc(raw.slice(0, 28))} » nouveau chant</button><button type="button" class="sgx" aria-label="Fermer">✕</button>`);
    $('#n-sugg').classList.remove('hidden');
  }, 160);
}
body.addEventListener('input', noteSongSuggest);
document.addEventListener('selectionchange', () => { if (document.activeElement === body && !$('#editor').classList.contains('hidden')) noteSongSuggest(); });
body.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== body) hideSugg(); }, 200));
// la barre ne prend pas le focus (le clavier reste ouvert)
$('#n-sugg').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
$('#n-sugg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('sgx')) { hideSugg(); return; }
  const line = suggLine; if (!line) return;
  noteSnapT = 0; noteSnap(); noteSnapT = 0;
  const prefix = (line.text.match(/^\s*(\d+[.)]|[-•*])\s*/) || [''])[0];
  const title = clean(line.text.slice(prefix.length));
  const c = noteSongChip(title, b.dataset.sg ? songs.get(b.dataset.sg) : null), sp = document.createTextNode(' ');
  // la ligne tapée est remplacée par la pastille (le numéro « 1. » éventuel est gardé)
  if (line.blk) { line.blk.innerHTML = ''; if (prefix) line.blk.append(prefix); line.blk.append(c, sp); }
  else {
    const r = document.createRange(); r.setStartBefore(line.s); r.setEndAfter(line.e); r.deleteContents();
    const frag = document.createDocumentFragment(); if (prefix) frag.append(prefix.trim() + ' '); frag.append(c, sp);
    r.insertNode(frag);
  }
  caretAt(sp, 1); hideSugg(); sched(); haptic();
  if (!b.dataset.sg) toast('Chant noté. Touche la pastille pour créer sa fiche quand tu veux.');
});
// Toucher une pastille de chant
function noteSongTap(c) {
  const s = c.dataset.song && songs.get(c.dataset.song);
  if (kbOpen()) body.blur();
  if (s) return songPeek(s, c);
  newSongFromNote(c);
}
function songPeek(s, c) {
  const cp = clean(s.chordpro || '');
  const sh = sheet(`<p></p><small class="pkmeta"></small><div class="pkst"></div>${cp ? '<div class="cpout pkcp"></div>' : '<small>Pas encore de paroles ni d\'accords sur la fiche.</small>'}<button class="ok pkopen">Ouvrir la fiche</button><button class="alt pkun">Retirer le lien (garder le texte)</button><button class="cancel">Fermer</button>`);
  sh.querySelector('p').textContent = clean(s.title || '') || 'Chant';
  sh.querySelector('.pkmeta').textContent = [s.artist, s.key && 'Tonalité ' + keyLabel(s.key), s.bpm && s.bpm + ' BPM', s.team && spaceName(s.team)].filter(Boolean).join(' · ');
  html(sh.querySelector('.pkst'), pillsHTML(s.struct || []) || '');
  if (cp) { const o = sh.querySelector('.pkcp'); o.style.setProperty('--cpfs', '15px'); o.innerHTML = renderChordPro(s.chordpro, { key: s.key, mode: 'lyrics', flats: useFlats(s.key) }); }
  sh.querySelector('.pkopen').onclick = async () => { sh.remove(); await $('#back').onclick(); go('song', { id: s.id }); };
  sh.querySelector('.pkun').onclick = () => { noteSnapT = 0; noteSnap(); noteSnapT = 0; c.replaceWith(document.createTextNode(c.textContent)); sh.remove(); sched(); };
}
// Enregistrements qui suivent la pastille dans la note (jusqu'au chant suivant)
function recsAfter(c) {
  const out = []; let blk = c; while (blk.parentNode && blk.parentNode !== body) blk = blk.parentNode;
  for (let n = blk.nextSibling; n; n = n.nextSibling) {
    if (n.nodeType === 1 && n.classList.contains('rec')) { out.push(n); continue; }
    if (n.nodeType === 1 && n.querySelector && n.querySelector('.nsong')) break;
    if (n.nodeType === 1 && n.querySelector && n.querySelector('.rec')) { out.push(...n.querySelectorAll('.rec')); continue; }
  }
  return out;
}
function newSongFromNote(c) {
  const title = clean(c.textContent), recs = recsAfter(c);
  const spaces = [['', 'Mon espace'], ...teams.filter(t => t.role === 'admin').map(t => [t.id, t.name])];
  const sh = sheet(`<p></p><small>Ce chant n'est pas encore dans la bibliothèque. Tu peux le laisser tel quel (titre provisoire), le relier à un chant existant ou créer sa fiche.</small><small>Titre</small><input class="fld nst-t" autocomplete="off">${spaces.length > 1 ? `<small>Dans</small><select class="fld nst-sp">${spaces.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join('')}</select>` : ''}${recs.length ? `<label class="chk"><input type="checkbox" class="nst-r" checked> Ajouter ${recs.length > 1 ? 'les ' + recs.length + ' enregistrements qui suivent' : 'l\'enregistrement qui suit'} dans la note</label>` : ''}<button class="ok nst-go">Créer la fiche</button><button class="alt nst-link">🔗 Relier à un chant de la bibliothèque</button><button class="alt nst-txt">Remettre en texte</button><button class="cancel">Plus tard</button>`);
  sh.querySelector('p').textContent = '« ' + title + ' »';
  sh.querySelector('.nst-t').value = title;
  if (sh.querySelector('.nst-sp')) sh.querySelector('.nst-sp').value = space && teamOf(space) && teamOf(space).role === 'admin' ? space : '';
  sh.querySelector('.nst-link').onclick = () => { sh.remove(); findSongSheet('« ' + title + ' » : quel chant ?', title, undefined, s => {
    noteSnapT = 0; noteSnap(); noteSnapT = 0; c.dataset.song = s.id; nsongRefresh(c); sched(); toast('Relié à « ' + clean(s.title) + ' »'); }); };
  sh.querySelector('.nst-txt').onclick = () => { noteSnapT = 0; noteSnap(); noteSnapT = 0; c.replaceWith(document.createTextNode(title)); sh.remove(); sched(); };
  sh.querySelector('.nst-go').onclick = async () => {
    const t = clean(sh.querySelector('.nst-t').value) || title, team = (sh.querySelector('.nst-sp') || {}).value || null;
    const s = create('song', { title: t, artist: '', key: '', bpm: '', sig: '', dur: 0, style: '', struct: [], links: '', notes: '' }, team);
    let n = 0;
    if (recs.length && sh.querySelector('.nst-r') && sh.querySelector('.nst-r').checked) {
      for (const r of recs) {
        // copie du son : la note et la fiche gardent chacune le leur (supprimer l'un n'efface pas l'autre)
        const a = await getAudio(r.dataset.id); if (!a || !a.blob) continue;
        const id = uid(); await putAudio({ id, blob: a.blob, d: a.d || +r.dataset.d || 0 }); urls[id] = URL.createObjectURL(a.blob);
        newRec(s.id, team, '', '')(id, +r.dataset.d || a.d || 0, r.dataset.title || t); n++;
      }
    }
    noteSnapT = 0; noteSnap(); noteSnapT = 0;
    c.dataset.song = s.id; nsongRefresh(c); sched(); sh.remove(); haptic();
    toast('Fiche « ' + t + ' » créée' + (n ? ' avec ' + n + ' enregistrement' + (n > 1 ? 's' : '') : '') + ' ✓');
    pushSoon(300);
  };
}


// ---------- Note : menu, lecture en continu, transformer en set ----------
function noteRecs() { return [...body.querySelectorAll('.rec')]; }
function noteBarSync() { $('#n-play').classList.toggle('hidden', noteRecs().length < 2); }
// « Aa » : gras, italique, souligné et ligne de structure (rangée ouverte au-dessus de la barre sur téléphone)
function fmtOpen(on) { $('#editor .tools').classList.toggle('fmton', on); $('#n-aa').setAttribute('aria-expanded', on); }
$('#n-aa').onclick = () => fmtOpen(!$('#editor .tools').classList.contains('fmton'));
document.addEventListener('pointerdown', e => { if ($('#editor .tools').classList.contains('fmton') && !e.target.closest('#n-aa,#n-fmt')) fmtOpen(false); }, true);
$('#n-more').onclick = () => {
  if (!cur) return;
  captureNote();
  const n = cur, nd = docsOf(n).length, nr = noteRecs().length;
  menuSheet('Note', [
    { i: ICO.pin, t: n.pinned ? 'Désépingler' : 'Épingler', s: n.pinned ? '' : 'Toujours en haut de la liste', f: () => { edit('note', n, { pinned: !n.pinned }); toast(n.pinned ? 'Note épinglée' : 'Note désépinglée'); haptic(); } },
    { i: ICO.dir, t: 'Dossier', s: n.folder || 'Aucun pour l\'instant', f: () => folderPick(n, () => { if (n.folder) setPref('noteFolder', n.folder); }) },
    { i: svgOf('#n-doc'), t: nd ? 'Documents (' + nd + ')' : 'Ajouter une image, un PDF…', f: () => { if (nd) noteDocsSheet(n); else noteDocAdd(); } },
    { i: I.play, t: 'Écouter tous les enregistrements', s: nr + ' enregistrement' + (nr > 1 ? 's' : '') + ' à la suite', no: !nr, f: () => playAll() },
    { i: ICO.set, t: 'Transformer en set', s: 'Un chant par ligne', f: () => noteToSet() },
    { i: svgOf('#del'), t: 'Supprimer la note', red: true, f: () => $('#del').click() }]);
};
$('#n-play').onclick = () => playAll();
// Écouter d'affilée tous les enregistrements de la note (boucle, vitesse)
function playAll(startAt = 0, list) {
  const recs = list || noteRecs().map(c => ({ id: c.dataset.id, t: c.dataset.title || 'Enregistrement', d: +c.dataset.d || 0 })); if (!recs.length) return;
  stopPlay();
  const a = new Audio(); a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true;
  let i = startAt, loop = false, speed = +pref('playAllSpeed', '1');
  const sh = sheet(`<p>Écoute en continu</p><small class="pasub"></small><div class="palist"></div><div class="wkbar pabar"><span class="wkfill"></span></div><div class="wktime"><span class="cur">0:00</span><span class="dur"></span></div><div class="rhctl"><button type="button" class="pprev" aria-label="Précédent">⏮</button><button type="button" class="rpl pa-pp" aria-label="Lecture / pause"></button><button type="button" class="pnext" aria-label="Suivant">⏭</button></div><div class="rhopts"><button type="button" class="lp">↻ Répéter celui-ci</button></div><div class="seg speeds">${[0.75, 0.85, 1, 1.1].map(v => `<button data-sp="${v}">${Math.round(v * 100)} %</button>`).join('')}</div><button class="cancel">Fermer</button>`);
  const draw = () => {
    sh.querySelector('.pasub').textContent = (i + 1) + ' / ' + recs.length + ' · ' + recs[i].t;
    html(sh.querySelector('.palist'), recs.map((r, k) => `<button type="button" data-pi="${k}" class="${k === i ? 'on' : ''}"><span>${k + 1}</span><b>${esc(r.t)}</b><i>${r.d ? fmt(r.d) : ''}</i></button>`).join(''));
    sh.querySelector('.pa-pp').innerHTML = a.paused ? I.play : I.pause;
    sh.querySelector('.lp').classList.toggle('on', loop);
    sh.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === speed));
  };
  const tick = () => { const d = isFinite(a.duration) && a.duration || recs[i].d || 0; sh.querySelector('.wkfill').style.width = (d ? a.currentTime / d * 100 : 0) + '%'; sh.querySelector('.cur').textContent = fmt(a.currentTime || 0); sh.querySelector('.dur').textContent = d ? fmt(d) : ''; if (!a.paused && sh.isConnected) requestAnimationFrame(tick); };
  const load = async play => {
    a.pause(); draw();
    const k0 = i; if (!urls[recs[i].id]) await loadAudio(recs[i].id);
    if (!urls[recs[i].id] && recs[i].o && navigator.onLine) { try { if (await fetchAudioFile(recs[i].id, recs[i].o)) await loadAudio(recs[i].id); } catch (e) {} }
    if (k0 !== i || !sh.isConnected) return; // autre piste choisie, ou fenêtre fermée, pendant le chargement
    if (!urls[recs[i].id]) { toast('« ' + recs[i].t + ' » n\'est pas encore sur cet appareil.'); return; }
    a.src = urls[recs[i].id]; a.playbackRate = speed;
    if (play) a.play().then(() => { draw(); tick(); }).catch(() => {});
    draw();
  };
  a.addEventListener('ended', () => { if (loop) { a.currentTime = 0; a.play(); return; } if (i < recs.length - 1) { i++; load(true); } else draw(); });
  a.addEventListener('pause', draw); a.addEventListener('play', () => { draw(); tick(); });
  sh.querySelector('.pabar').addEventListener('pointerdown', e => scrub(e, sh.querySelector('.pabar'), f => { const d = isFinite(a.duration) && a.duration; if (d) { a.currentTime = f * d; tick(); } }));
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pi) { i = +b.dataset.pi; load(true); }
    else if (b.dataset.sp) { speed = +b.dataset.sp; a.playbackRate = speed; setPref('playAllSpeed', String(speed)); draw(); }
    else if (b.classList.contains('pa-pp')) { if (!a.src) load(true); else a.paused ? a.play().catch(() => {}) : a.pause(); }
    else if (b.classList.contains('pprev')) { if (a.currentTime > 3 || !i) { a.currentTime = 0; } else { i--; load(!a.paused); } }
    else if (b.classList.contains('pnext') && i < recs.length - 1) { i++; load(!a.paused); }
    else if (b.classList.contains('lp')) { loop = !loop; draw(); }
  });
  new MutationObserver((m, o) => { if (!sh.isConnected) { a.pause(); o.disconnect(); } }).observe(document.body, { childList: true });
  load(true);
}
// Transformer une note en set : chaque ligne-chant devient un chant du set
function noteToSet() {
  const lines = [];
  for (const blk of [...body.childNodes]) {
    if (blk.nodeType === 1 && (blk.classList.contains('rec') || blk.classList.contains('nst') || isSt(blk))) continue;
    // une « ligne » = un bloc, ou une suite de nœuds au premier niveau jusqu'au saut de ligne
    lines.push(blk);
  }
  // regroupe les nœuds de premier niveau en lignes de texte
  const rows = []; let curRow = [];
  const flush = () => { if (curRow.length) rows.push(curRow); curRow = []; };
  for (const n of lines) {
    if (n.nodeType === 1 && (n.tagName === 'DIV' || n.tagName === 'P' || n.tagName === 'UL' || n.tagName === 'OL')) {
      flush(); if (n.tagName === 'UL' || n.tagName === 'OL') for (const li of n.children) rows.push([li]); else rows.push([n]);
    } else if (n.nodeType === 1 && n.tagName === 'BR') flush(); else curRow.push(n);
  }
  flush();
  const cand = [];
  for (const r of rows) {
    const chipEl = r.map(n => n.nodeType === 1 ? (n.classList && n.classList.contains('nsong') ? n : n.querySelector && n.querySelector('.nsong')) : null).find(Boolean);
    const text = clean(r.map(n => n.textContent).join('')).replace(/^\s*(\d+[.)]|[-•*])\s*/, '');
    if (!text || text.length > 80) continue;
    const listy = /^\s*(\d+[.)]|[-•*])/.test(r.map(n => n.textContent).join('')) || (r[0].tagName === 'LI');
    const ft = fold(text), same = chipEl && chipEl.dataset.song ? null : songsAZ().filter(s => foldTitle(s) === ft);
    const song = same ? same.find(s => (s.team || null) === (space || null)) || same[0] : songs.get(chipEl.dataset.song);
    cand.push({ title: chipEl ? clean(chipEl.textContent) : text, song: song || null, on: !!(chipEl || listy || song) });
  }
  if (!cand.length) { toast('Aucun chant trouvé dans la note : écris un titre par ligne.'); return; }
  const spaces = [['', 'Mon espace'], ...teams.filter(t => t.role === 'admin').map(t => [t.id, t.name])];
  const sh = sheet(`<p>Transformer en set</p><small>Nom du set</small><input class="fld ns-n" autocomplete="off"><div class="fields two"><label>Date<input type="date" class="fld ns-d"></label>${spaces.length > 1 ? `<label>Dans<select class="fld ns-sp">${spaces.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join('')}</select></label>` : ''}</div><small>Chants du set (touche pour inclure / retirer)</small><div class="nslist"></div><button class="ok ns-go">Créer le set</button><button class="cancel">Annuler</button>`);
  sh.querySelector('.ns-n').value = clean(cur.title || '') || 'Set';
  sh.querySelector('.ns-d').value = todayISO();
  if (sh.querySelector('.ns-sp')) sh.querySelector('.ns-sp').value = space && teamOf(space) && teamOf(space).role === 'admin' ? space : '';
  const draw = () => {
    const n = cand.filter(c => c.on).length;
    html(sh.querySelector('.nslist'), cand.map((c, k) => `<button type="button" data-ci="${k}" class="${c.on ? 'on' : ''}"><i>${c.on ? '✓' : ''}</i><b>${esc(c.title)}</b><small>${c.song ? '♪ dans la bibliothèque' + (c.song.key ? ' · ' + esc(keyLabel(c.song.key)) : '') : 'titre provisoire (sans fiche)'}</small></button>`).join(''));
    const go = sh.querySelector('.ns-go'); go.disabled = !n; go.textContent = n ? 'Créer le set (' + n + ' chant' + (n > 1 ? 's' : '') + ')' : 'Choisis au moins un chant';
  };
  draw();
  sh.querySelector('.nslist').addEventListener('click', e => { const b = e.target.closest('[data-ci]'); if (!b) return; cand[+b.dataset.ci].on = !cand[+b.dataset.ci].on; haptic(); draw(); });
  sh.querySelector('.ns-go').onclick = async () => {
    const team = (sh.querySelector('.ns-sp') || {}).value || null;
    const set = create('set', { name: clean(sh.querySelector('.ns-n').value) || 'Set', date: sh.querySelector('.ns-d').value || todayISO(), notes: '' }, team);
    let pos = 0, made = 0;
    for (const c of cand.filter(x => x.on)) {
      let s = c.song;
      // le set est dans un autre espace que la fiche : on reprend la fiche de même titre de cet espace, sinon on en crée une copie
      if (s && (s.team || null) !== team) s = songsAZ().find(x => (x.team || null) === team && foldTitle(x) === foldTitle(s)) || create('song', { title: s.title, artist: s.artist || '', key: s.key || '', bpm: s.bpm || '', sig: s.sig || '', dur: s.dur || 0, style: s.style || '', struct: s.struct || [], links: '', notes: '', chordpro: s.chordpro || '' }, team);
      // pas de fiche : titre provisoire dans le set (rien n'est ajouté à la bibliothèque)
      if (!s) made++;
      create('item', { setId: set.id, songId: s ? s.id : null, title: clean(s ? s.title : c.title), key: null, struct: null, lead: '', note: '', pos: pos++ }, team);
    }
    sh.remove(); haptic();
    toast('Set « ' + set.name + ' » créé (' + pos + ' chant' + (pos > 1 ? 's' : '') + (made ? ', dont ' + made + ' titre' + (made > 1 ? 's' : '') + ' provisoire' + (made > 1 ? 's' : '') : '') + ')');
    await $('#back').onclick();
    if (team !== (space || null)) { space = team || ''; setPref('space', space); }
    tab = 'sets'; setPref('tab', tab); go('set', { id: set.id });
  };
}

// ---------- Tonalité dans une note ----------
function noteKeyChip(k) {
  const el = document.createElement('span'); el.className = 'nkey'; el.contentEditable = 'false';
  el.dataset.k = k; el.textContent = keyLabel(k); return el;
}
// ---------- Structure dans une note (pastilles I, C1, R… avec commentaires) ----------
// Bloc non modifiable au clavier : on le touche pour ouvrir l'éditeur de structure.
function noteStBlock(st) {
  const d = document.createElement('div'); d.className = 'nst'; d.contentEditable = 'false';
  d.dataset.st = stText(st); d.innerHTML = pillsHTML(st) || '<span class="nste">Structure : touche pour ajouter des parties</span>';
  return d;
}
function noteStSheet(blk, fresh, refocus) {
  if (!fresh) { noteSnapT = 0; noteSnap(); noteSnapT = 0; }
  const sh = sheet('<p>Structure</p><small>Touche les parties dans l\'ordre. Touche une pastille pour ajouter un commentaire (doux, fort…), la déplacer ou la supprimer. Tu peux aussi la faire glisser.</small><div class="nstedit"></div><button class="ok cancel">OK</button><button class="alt rmst">Retirer la structure de la note</button>');
  const draw = st => { blk.dataset.st = stText(st); blk.innerHTML = pillsHTML(st) || '<span class="nste">Structure : touche pour ajouter des parties</span>'; sched(); };
  structEditor(sh.querySelector('.nstedit'), () => parseSt(blk.dataset.st || ''), st => draw(st));
  sh.querySelector('.rmst').onclick = () => { blk.remove(); sched(); sh.remove(); };
  // en fermant : le curseur revient juste sous le bloc, pour continuer à écrire
  sh.querySelector('.cancel').addEventListener('click', () => {
    if (!blk.isConnected) return;
    let nx = blk.nextSibling;
    if (!nx || nx.nodeType !== 1 || nx.classList.contains('nst') || nx.classList.contains('rec')) { nx = document.createElement('div'); nx.innerHTML = '<br>'; blk.after(nx); }
    // le curseur se place sous le bloc ; le clavier ne revient que s'il était ouvert avant
    const r = document.createRange(); r.setStart(nx, 0); r.collapse(true); range = r;
    if (refocus) setTimeout(() => { body.focus(); caretAt(nx, 0); }, 30);
  });
}
// Clics dans la note : cases à cocher + lecteurs audio
// Toucher une pastille (structure, tonalité) ouvre sa fenêtre sans faire apparaître le clavier
let pillTap = null;
body.addEventListener('touchstart', e => { const t = e.touches[0]; pillTap = e.target.closest('.nst,.nkey,.nsong') && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, at: Date.now() } : null; }, { passive: true });
body.addEventListener('touchend', e => {
  const el = e.target.closest('.nst,.nkey,.nsong'); if (!el || !pillTap) return;
  const t = e.changedTouches[0], moved = Math.hypot(t.clientX - pillTap.x, t.clientY - pillTap.y) > 10 || Date.now() - pillTap.at > 700; pillTap = null;
  if (moved) return; // défilement ou balayage : ce n'est pas un toucher
  e.preventDefault(); // pas de focus dans le texte, pas de clic synthétique
  if (kbOpen()) body.blur();
  if (el.classList.contains('nst')) noteStSheet(el); else if (el.classList.contains('nsong')) noteSongTap(el); else noteKeyEdit(el);
}, { passive: false });
function noteKeyEdit(nk) {
  keySheet(nk.dataset.k, k => {
    noteSnapT = 0; noteSnap(); noteSnapT = 0;
    if (k) { nk.dataset.k = k; nk.textContent = keyLabel(k); } else nk.remove();
    sched();
  }, 'Retirer la tonalité');
}
body.addEventListener('click', e => {
  const nk = e.target.closest('.nkey');
  if (nk) { e.preventDefault(); noteKeyEdit(nk); return; }
  const ns = e.target.closest('.nsong');
  if (ns) { e.preventDefault(); noteSongTap(ns); return; }
  const nst = e.target.closest('.nst');
  if (nst) { e.preventDefault(); noteStSheet(nst); return; }
  const cb = e.target.closest('.cb');
  if (cb) { cb.classList.toggle('on'); sched(); }
  // liens (ex. vidéo YouTube) : s'ouvrent au toucher
  const a = e.target.closest('a[href]');
  if (a && /^https?:/i.test(a.getAttribute('href'))) { e.preventDefault(); window.open(viewUrl(a.href), '_blank', 'noopener'); }
});
// Déplacer un enregistrement dans la note : appui long dessus, puis glisser ; une ligne dorée
// montre où il sera posé (entre deux lignes). Annulable avec la flèche « annuler ».
{
  let lp = null, drag = null;
  const scroller = () => body.closest('.scroller') || document.scrollingElement;
  const lines = () => [...body.children];
  // texte posé directement dans la note (souvent la 1re ligne) : regroupé en lignes normales
  function wrapLoose() {
    let grp = null;
    for (const n of [...body.childNodes]) {
      const block = n.nodeType === 1 && (isBlock(n) || isRec(n));
      if (block) { grp = null; continue; }
      if (n.nodeType === 3 && !n.textContent.trim() && !grp) { n.remove(); continue; }
      if (!grp) { grp = document.createElement('div'); body.insertBefore(grp, n); }
      grp.appendChild(n);
    }
  }
  const topOf = el => { let n = el; while (n && n.parentNode !== body) n = n.parentNode; return n; };
  function target(y) {
    const rec = drag.el, ls = lines().filter(n => n !== rec);
    for (const n of ls) { const r = n.getBoundingClientRect(); if (y < r.top + r.height / 2) return n; }
    return null; // tout en bas
  }
  function showLine(before) {
    const r0 = body.getBoundingClientRect();
    let y = before ? before.getBoundingClientRect().top : (lines().filter(n => n !== drag.el).pop() || body).getBoundingClientRect().bottom;
    drag.line.style.cssText = `left:${r0.left}px;width:${r0.width}px;top:${y - 2}px`;
  }
  function end(drop) {
    if (!drag) return;
    const { el, line, before } = drag;
    line.remove(); el.classList.remove('recdrag'); document.body.classList.remove('recdragging'); cancelAnimationFrame(drag.raf);
    if (drop) {
      noteSnapT = 0; noteSnap(); noteSnapT = 0; // pour pouvoir annuler
      const cur = topOf(el);
      if (before) body.insertBefore(el, before); else body.appendChild(el);
      if (cur && cur !== el && !cur.textContent.trim() && !cur.querySelector('.rec,img,.cb')) cur.remove(); // ligne restée vide
      if (!el.nextSibling) body.appendChild(Object.assign(document.createElement('div'), { innerHTML: '<br>' })); // on peut écrire après
      sched(); save(); haptic();
    }
    drag = null;
  }
  body.addEventListener('pointerdown', e => {
    const c = e.target.closest('.rec'); if (!c || !body.contains(c) || e.button > 0 || e.target.closest('.tr')) return; // (la barre de lecture sert à avancer dans le son)
    lp = { c, x: e.clientX, y: e.clientY, id: e.pointerId, t: setTimeout(() => {
      // appui long : on « soulève » l'enregistrement
      wrapLoose();
      drag = { el: c, line: Object.assign(document.createElement('div'), { className: 'recdropline' }), y: lp.y, before: c.nextElementSibling, raf: 0 };
      document.body.append(drag.line); c.classList.add('recdrag'); document.body.classList.add('recdragging');
      showLine(drag.before); haptic(); if (kbOpen()) body.blur();
      // défilement automatique près des bords
      const tick = () => { if (!drag) return; const sc = scroller(), h = innerHeight; if (drag.y < 110) sc.scrollTop -= 8; else if (drag.y > h - 130) sc.scrollTop += 8; drag.before = target(drag.y); showLine(drag.before); drag.raf = requestAnimationFrame(tick); };
      drag.raf = requestAnimationFrame(tick);
    }, 380) };
  });
  addEventListener('pointermove', e => {
    if (drag) { drag.y = e.clientY; drag.before = target(e.clientY); showLine(drag.before); e.preventDefault(); return; }
    if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 8) { clearTimeout(lp.t); lp = null; } // défilement : pas d'appui long
  }, { passive: false });
  const up = () => { if (lp) { clearTimeout(lp.t); lp = null; } if (drag) { end(true); body.__noClick = Date.now(); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', () => { if (lp) { clearTimeout(lp.t); lp = null; } end(false); });
  body.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  body.addEventListener('contextmenu', e => { if (e.target.closest('.rec')) e.preventDefault(); });
  // le relâcher après un déplacement ne doit pas lancer la lecture
  body.addEventListener('click', e => { if (body.__noClick && Date.now() - body.__noClick < 400 && e.target.closest('.rec')) { e.stopPropagation(); e.preventDefault(); } }, true);
}
// Lecteurs audio (notes, fiches de chant, chants d'un set)
const recChanged = cont => { sched(); save(); noteBarSync(); };
document.addEventListener('click', e => {
  const c = e.target.closest('.rec'); if (!c) return;
  const cont = c.closest('.recs') || body;
  e.preventDefault();
  if (c.classList.contains('ro') && (e.target.closest('.nm') || e.target.closest('.rn') || e.target.closest('.x'))) { toast('Seuls son auteur et les responsables peuvent modifier cet enregistrement.'); return; }
  if (e.target.closest('.pbadge')) {
    const r = recDocs.get(c.dataset.id); if (!r) return;
    if (c.classList.contains('ro')) { toast('Seuls son auteur et les responsables peuvent modifier cet enregistrement.'); return; }
    const it = items.get(r.parentId), song = songs.get(recSong(r));
    partSheet(it ? itemSt(it) : song ? song.struct : [], 'Cet enregistrement est…', part => {
      const f = { part: part || null };
      if (part && r.official) f.official = false; // l'officiel est toujours un chant complet
      // Le titre suit la partie (« Oh Happy Day – C1 – 6 déc. » → « Oh Happy Day – C2 – 6 déc. »)
      let t = r.title || '';
      if (r.part) { const old = partLabel(r.part).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); t = t.replace(new RegExp(' – ' + old + '( – |$)'), (m, sep) => sep ? ' – ' : ''); }
      if (part) t = withPart(t, part);
      if (t !== r.title) f.title = t;
      edit('rec', r, f); refreshUI(true);
    }, r.part || 'full');
    return;
  }
  if (e.target.closest('.pick')) {
    const r = recDocs.get(c.dataset.id), it = r && items.get(r.parentId); if (!it) return;
    if (!canEdit(it.team)) { toast('Seuls les responsables choisissent l\'enregistrement écouté.'); return; }
    edit('item', it, { listenRec: r.id }); refreshUI(true);
    toast('🎧 C\'est cet enregistrement qui sera écouté dans le set');
    return;
  }
  if (e.target.closest('.star')) {
    const r = recDocs.get(c.dataset.id); if (!r) return;
    if (!canEdit(r.team)) { toast('Seuls les responsables choisissent l\'enregistrement officiel.'); return; }
    if (r.part) { toast('L\'enregistrement officiel doit être le chant complet.'); return; }
    setOfficial(r, !r.official);
    toast(r.official ? '★ Enregistrement officiel du chant' : 'Ce n\'est plus l\'enregistrement officiel');
    return;
  }
  if (e.target.closest('.wk')) { stopPlay(); workSheet(c.dataset.id, c.dataset.title || 'Enregistrement'); return; }
  if (e.target.closest('.nm') || e.target.closest('.rn')) renameRec(c, cont);
  else if (e.target.closest('.sh')) shareRec(c);
  else if (e.target.closest('.x')) {
    // Double toucher : le 1er arme le bouton (« Supprimer ? » en rouge), le 2e supprime
    const x = e.target.closest('.x');
    if (!x.classList.contains('arm')) {
      disarmX(); x.classList.add('arm'); x.setAttribute('aria-label', 'Toucher encore pour supprimer');
      x.__t = setTimeout(() => disarmX(x), 3500);
      try { navigator.vibrate && navigator.vibrate(8); } catch (er) {}
      return;
    }
    disarmX(x);
    (async () => {
      if (playing && playing.chip === c) stopPlay();
      try { navigator.vibrate && navigator.vibrate([10, 40, 18]); } catch (er) {}
      if (cont !== body) { recOp(c, 'remove'); toast('Enregistrement supprimé'); return; }
      c.remove(); laterDelAudio(c.dataset.id, true); recChanged(cont); toast('Enregistrement supprimé');
    })();
  } else if (e.target.closest('.pl')) togglePlay(c);
});

// Bouton ✕ armé : revient à la normale après quelques secondes ou si on touche ailleurs
function disarmX(only) {
  for (const b of only ? [only] : document.querySelectorAll('.rec .x.arm')) { clearTimeout(b.__t); b.classList.remove('arm'); b.setAttribute('aria-label', 'Supprimer'); }
}
document.addEventListener('pointerdown', e => { if (!e.target.closest('.rec .x.arm')) disarmX(); }, true);
// ---------- Audio ----------
function chip(id, d, title) {
  const c = document.createElement('div');
  c.className = 'rec'; c.contentEditable = 'false'; c.dataset.id = id; c.dataset.d = d.toFixed(1);
  c.innerHTML = `<button class="pl" type="button" aria-label="Lire">${I.play}</button><span class="mid"><span class="tl"><button class="nm" type="button" aria-label="Renommer"></button><button class="rn" type="button" aria-label="Renommer l'enregistrement"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/></svg></button></span><span class="row"><span class="tr"><i></i></span><span class="t">${fmt(d)}</span></span></span><button class="wk" type="button" aria-label="Travailler (vitesse, boucle)"><svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg></button><button class="sh" type="button" aria-label="Partager">${I.share}</button><button class="x" type="button" aria-label="Supprimer">${I.x}</button>`;
  setTitle(c, title);
  const r = recDocs.get(id); if (r && r.marks && r.marks.length) drawTicks(c);
  return c;
}
function setTitle(c, t) {
  t = (t || '').replace(/\s+/g, ' ').trim();
  if (t) c.dataset.title = t; else delete c.dataset.title;
  c.querySelector('.nm').textContent = t || 'Sans titre';
}

// ---------- Titres des enregistrements ----------
const isBlock = n => n.nodeType === 1 && /^(DIV|P|LI|UL|OL|BR|H[1-6]|BLOCKQUOTE)$/.test(n.tagName);
const isRec = n => n && n.nodeType === 1 && n.classList.contains('rec');
const clean = s => s.replace(/\s+/g, ' ').trim();
function textOf(n) { const c = n.cloneNode(true); if (c.querySelectorAll) c.querySelectorAll('.rec').forEach(r => r.remove()); return clean(c.textContent); }
// Toutes les lignes écrites dans la note (sans doublons)
function noteLines() {
  const b = body.cloneNode(true); b.querySelectorAll('.rec,.st').forEach(r => r.remove());
  b.querySelectorAll('div,p,li,br').forEach(e => e.before('\n'));
  return [...new Set(b.textContent.split('\n').map(clean).filter(Boolean))];
}
// Ligne où se trouve le curseur : son texte + où placer l'enregistrement
function lineAt(r) {
  if (!r || !body.contains(r.startContainer)) return null;
  let n = r.startContainer;
  if (n === body) { n = body.childNodes[r.startOffset] || body.childNodes[r.startOffset - 1]; if (!n) return null; }
  const el = n.nodeType === 1 ? n : n.parentNode;
  if (el.closest('.rec')) return null;
  const li = el.closest('li');
  if (li && body.contains(li)) return { text: textOf(li), anchor: li, inside: true, blk: li };
  let top = n; while (top.parentNode !== body) top = top.parentNode;
  if (isRec(top) || (top.nodeType === 1 && top.tagName === 'BR')) return null;
  if (isBlock(top)) return { text: textOf(top), anchor: top, blk: top };
  let s = top, e = top, t = '';
  while (s.previousSibling && !isBlock(s.previousSibling)) s = s.previousSibling;
  while (e.nextSibling && !isBlock(e.nextSibling)) e = e.nextSibling;
  for (let x = s; ; x = x.nextSibling) { t += x.textContent; if (x === e) break; }
  const runEnd = e;
  if (e.nextSibling && e.nextSibling.nodeName === 'BR') e = e.nextSibling;
  return { text: clean(t), anchor: e, s, e: runEnd };
}
const isSt = n => n && n.nodeType === 1 && n.classList.contains('st');
// Titre du chant au-dessus d'une ligne de structure
function songAbove(blk) {
  let x = blk.previousSibling;
  while (x) {
    if (isRec(x) || isSt(x) || x.nodeName === 'BR') { x = x.previousSibling; continue; }
    if (isBlock(x)) { const t = textOf(x); if (t) return t; x = x.previousSibling; continue; }
    let t = ''; while (x && !isBlock(x)) { t = x.textContent + t; x = x.previousSibling; }
    if (clean(t)) return clean(t);
  }
  return '';
}
// Titre proposé pour un enregistrement lancé sur cette ligne
function lineTitle(line) {
  if (!line) return '';
  return isSt(line.blk) ? songAbove(line.blk) : line.text.replace(/^\s*(\d+[.)]|[-•*])\s*/, ''); // sans le « 2. » d'une liste
}
// Marque / démarque la ligne du curseur comme « structure »
function toggleStructure(r) {
  const line = lineAt(r);
  if (!line) { toast('Place le curseur sur une ligne'); return; }
  let blk = line.blk;
  if (!blk) { // ligne de texte « nue » : on l'emballe dans un bloc
    blk = document.createElement('div');
    line.s.before(blk);
    let x = line.s; for (;;) { const nx = x.nextSibling, last = x === line.e; blk.append(x); if (last) break; x = nx; }
    if (blk.nextSibling && blk.nextSibling.nodeName === 'BR') blk.nextSibling.remove();
    const sr = document.createRange(); sr.selectNodeContents(blk); sr.collapse(false);
    getSelection().removeAllRanges(); getSelection().addRange(sr); range = sr.cloneRange();
  }
  blk.classList.toggle('st');
  if (!blk.classList.length) blk.removeAttribute('class');
  toast(isSt(blk) ? 'Structure activée' : 'Structure désactivée');
  stState(); sched();
}
// Place l'enregistrement juste sous sa ligne (après les autres enregistrements de cette ligne)
function insertRec(c, line) {
  noteSnapT = 0; noteSnap(); noteSnapT = 0;
  if (!line || !line.anchor.isConnected) return insertBlock(c);
  if (line.inside) line.anchor.append(c);
  else { let a = line.anchor; while (isRec(a.nextSibling)) a = a.nextSibling; a.after(c); }
  if (c.parentNode === body && !c.nextSibling) { const d = document.createElement('div'); d.innerHTML = '<br>'; c.after(d); }
  body.focus();
  caretAt(c.parentNode, [...c.parentNode.childNodes].indexOf(c) + 1);
  sched();
}
function renameRec(c, cont = body) {
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<div><p>Titre de l\'enregistrement</p><input class="ti" placeholder="Titre" enterkeyhint="done"><small></small><div class="lines"></div><button class="ok">Enregistrer</button><button class="cancel">Annuler</button></div>';
  const inp = s.querySelector('.ti'); inp.value = c.dataset.title || '';
  const lines = cont === body ? noteLines() : [...new Set((cont.recSuggest ? cont.recSuggest() : []).map(clean).filter(Boolean))];
  s.querySelector('small').textContent = lines.length ? (cont === body ? 'Ou choisir une ligne de la note :' : 'Suggestions :') : '';
  const box = s.querySelector('.lines');
  for (const l of lines) { const b = document.createElement('button'); b.className = 'line'; b.textContent = l; box.append(b); }
  const done = t => { setTitle(c, t); if (cont === body) recChanged(cont); else recOp(c, 'rename', t); s.remove(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(inp.value); } });
  s.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === s || (b && b.classList.contains('cancel'))) s.remove();
    else if (b && b.classList.contains('line')) done(b.textContent);
    else if (b && b.classList.contains('ok')) done(inp.value);
  });
  mixChoice(s, c.dataset.id);
  document.body.append(s);
  setTimeout(() => { inp.focus(); inp.select(); }, 60);
}
// ---------- Partage (le fichier porte le titre de l'enregistrement) ----------
// Copie en mémoire de l'audio : Safari refuse parfois de partager un fichier lu depuis IndexedDB
const baseType = t => (t || 'audio/mp4').split(';')[0].trim();
async function memBlob(id, blob) {
  blobs[id] = blob;
  try {
    const buf = await blob.arrayBuffer(); if (blobs[id] !== blob) return;
    // MP4 « en flux » (fragmenté), produit par l'enregistreur du téléphone : réécrit en M4A classique
    // pour le partage, sinon WhatsApp & co affichent mal la durée et le curseur (le son n'est pas réencodé)
    let fixed = null; try { fixed = remuxFmp4(buf); } catch (e) { fixed = null; }
    blobs[id] = fixed ? new Blob([fixed], { type: 'audio/mp4' }) : new Blob([buf], { type: baseType(blob.type) });
  } catch (e) {}
}
// ---------- MP4 fragmenté → MP4 classique (sans réencodage) ----------
// On lit les morceaux (moof + mdat) pour récupérer chaque échantillon audio, puis on écrit un fichier
// standard : ftyp, moov (avec durée totale et table des échantillons), mdat.
function remuxFmp4(ab) {
  const u8 = new Uint8Array(ab), dv = new DataView(ab);
  const str = (o) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
  const boxes = (start, end) => {
    const out = []; let o = start;
    while (o + 8 <= end) {
      let size = dv.getUint32(o), hdr = 8; const type = str(o + 4);
      if (size === 1) { size = Number(dv.getBigUint64(o + 8)); hdr = 16; } else if (size === 0) size = end - o;
      if (size < hdr || o + size > end) break;
      out.push({ type, start: o, end: o + size, body: o + hdr }); o += size;
    }
    return out;
  };
  const find = (list, t) => list.find(b => b.type === t);
  const top = boxes(0, u8.length), moov = find(top, 'moov');
  if (!moov || !top.some(b => b.type === 'moof')) return null; // déjà un MP4 classique
  const mk = boxes(moov.body, moov.end);
  const trak = mk.filter(b => b.type === 'trak').find(t => { const md = find(boxes(t.body, t.end), 'mdia'); const h = md && find(boxes(md.body, md.end), 'hdlr'); return h && str(h.body + 8) === 'soun'; });
  if (!trak) return null;
  const tk = boxes(trak.body, trak.end), mdia = find(tk, 'mdia'), md = boxes(mdia.body, mdia.end);
  const mdhd = find(md, 'mdhd'), v1 = u8[mdhd.body] === 1, timescale = dv.getUint32(mdhd.body + (v1 ? 20 : 12));
  const tkhd = find(tk, 'tkhd'), trackId = dv.getUint32(tkhd.body + (u8[tkhd.body] === 1 ? 20 : 12));
  const minf = find(md, 'minf'), stbl = find(boxes(minf.body, minf.end), 'stbl'), stsd = find(boxes(stbl.body, stbl.end), 'stsd');
  if (!stsd) return null;
  // valeurs par défaut de la piste (mvex/trex)
  let defDur = 0, defSize = 0; const mvex = find(mk, 'mvex');
  if (mvex) for (const t of boxes(mvex.body, mvex.end)) if (t.type === 'trex' && dv.getUint32(t.body + 4) === trackId) { defDur = dv.getUint32(t.body + 12); defSize = dv.getUint32(t.body + 16); }
  const samples = []; // [début, taille, durée]
  for (const moof of top.filter(b => b.type === 'moof')) {
    for (const traf of boxes(moof.body, moof.end).filter(b => b.type === 'traf')) {
      const tb = boxes(traf.body, traf.end), tfhd = find(tb, 'tfhd'); if (!tfhd) continue;
      const tf = dv.getUint32(tfhd.body) & 0xffffff; let p = tfhd.body + 4;
      if (dv.getUint32(p) !== trackId) continue; p += 4;
      let base = moof.start, dDur = defDur, dSize = defSize;
      if (tf & 0x01) { base = Number(dv.getBigUint64(p)); p += 8; }
      if (tf & 0x02) p += 4;
      if (tf & 0x08) { dDur = dv.getUint32(p); p += 4; }
      if (tf & 0x10) { dSize = dv.getUint32(p); p += 4; }
      let next = base;
      for (const trun of tb.filter(b => b.type === 'trun')) {
        const fl = dv.getUint32(trun.body) & 0xffffff, n = dv.getUint32(trun.body + 4); let q = trun.body + 8;
        let off = next;
        if (fl & 0x01) { off = base + dv.getInt32(q); q += 4; }
        if (fl & 0x04) q += 4;
        for (let i = 0; i < n; i++) {
          let dur = dDur, size = dSize;
          if (fl & 0x100) { dur = dv.getUint32(q); q += 4; }
          if (fl & 0x200) { size = dv.getUint32(q); q += 4; }
          if (fl & 0x400) q += 4;
          if (fl & 0x800) q += 4;
          if (off + size > u8.length) return null;
          samples.push([off, size, dur]); off += size;
        }
        next = off;
      }
    }
  }
  if (!samples.length) return null;
  // ---- écriture ----
  const be32 = v => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255], be16 = v => [(v >>> 8) & 255, v & 255];
  const cat = parts => { let n = 0; for (const x of parts) n += x.length; const r = new Uint8Array(n); let o = 0; for (const x of parts) { r.set(x, o); o += x.length; } return r; };
  const box = (type, ...parts) => { const b = cat(parts.map(x => x instanceof Uint8Array ? x : new Uint8Array(x))); return cat([new Uint8Array([...be32(b.length + 8), ...[...type].map(c => c.charCodeAt(0))]), b]); };
  const full = (type, v, f, ...parts) => box(type, [v, (f >> 16) & 255, (f >> 8) & 255, f & 255], ...parts);
  const total = samples.reduce((a, s) => a + s[2], 0);
  const matrix = [...be32(0x10000), ...be32(0), ...be32(0), ...be32(0), ...be32(0x10000), ...be32(0), ...be32(0), ...be32(0), ...be32(0x40000000)];
  const stts = []; for (const s of samples) { const l = stts[stts.length - 1]; if (l && l[1] === s[2]) l[0]++; else stts.push([1, s[2]]); }
  const build = mdatOff => {
    const stbl2 = box('stbl', u8.slice(stsd.start, stsd.end),
      full('stts', 0, 0, be32(stts.length), ...stts.map(([c, d]) => [...be32(c), ...be32(d)])),
      full('stsc', 0, 0, be32(1), be32(1), be32(samples.length), be32(1)),
      full('stsz', 0, 0, be32(0), be32(samples.length), ...samples.map(s => be32(s[1]))),
      full('stco', 0, 0, be32(1), be32(mdatOff)));
    const minf2 = box('minf', full('smhd', 0, 0, [0, 0, 0, 0]), box('dinf', full('dref', 0, 0, be32(1), full('url ', 0, 1))), stbl2);
    const mdia2 = box('mdia', full('mdhd', 0, 0, be32(0), be32(0), be32(timescale), be32(total), be16(0x55c4), [0, 0]),
      full('hdlr', 0, 0, be32(0), [...'soun'].map(c => c.charCodeAt(0)), be32(0), be32(0), be32(0), [...'Son'].map(c => c.charCodeAt(0)), [0]), minf2);
    const tkhd2 = full('tkhd', 0, 7, be32(0), be32(0), be32(1), be32(0), be32(total), be32(0), be32(0), be16(0), be16(0), be16(0x0100), be16(0), matrix, be32(0), be32(0));
    const mvhd = full('mvhd', 0, 0, be32(0), be32(0), be32(timescale), be32(total), be32(0x10000), be16(0x0100), [0, 0], be32(0), be32(0), matrix, new Array(24).fill(0), be32(2));
    return box('moov', mvhd, box('trak', tkhd2, mdia2));
  };
  const ftyp = box('ftyp', [...'M4A '].map(c => c.charCodeAt(0)), be32(0x200), ...['M4A ', 'mp42', 'isom'].map(b => [...b].map(c => c.charCodeAt(0))));
  const moovLen = build(0).length, mdatOff = ftyp.length + moovLen + 8;
  let dataLen = 0; for (const s of samples) dataLen += s[1];
  const out = new Uint8Array(mdatOff + dataLen);
  out.set(ftyp, 0); out.set(build(mdatOff), ftyp.length);
  out.set(new Uint8Array([...be32(dataLen + 8), 0x6d, 0x64, 0x61, 0x74]), ftyp.length + moovLen);
  let o = mdatOff; for (const s of samples) { out.set(u8.subarray(s[0], s[0] + s[1]), o); o += s[1]; }
  return out;
}
// Fichiers candidats : chaque plateforme n'accepte que certains couples type/extension
// (Chrome Android refuse « audio/mp4 » mais accepte « audio/x-m4a » ; Safari accepte « audio/mp4 »)
function recFiles(c) {
  const blob = blobs[c.dataset.id]; if (!blob) return [];
  const type = baseType(blob.type);
  const base = ((c.dataset.title || 'Enregistrement').replace(/[\/\\:*?"<>|]+/g, '-').trim().slice(0, 80).replace(/[.\s]+$/, '') || 'Enregistrement');
  // Android (Chrome) n'accepte au partage que certaines extensions : .m4a en « audio/x-m4a »,
  // .weba (pas .webm) pour l'audio WebM… Un type refusé y donne « NotAllowedError: Permission denied ».
  const android = /Android/i.test(navigator.userAgent);
  const opts = /webm/.test(type) ? (android ? [['audio/webm', 'weba'], ['audio/ogg', 'ogg'], ['video/webm', 'webm']] : [['audio/webm', 'webm'], ['audio/webm', 'weba'], ['video/webm', 'webm']])
    : /ogg|opus/.test(type) ? [['audio/ogg', 'ogg'], ['audio/ogg', 'opus']]
    : /mpeg|mp3/.test(type) ? [['audio/mpeg', 'mp3'], ['audio/mp3', 'mp3']]
    : /wav/.test(type) ? [['audio/wav', 'wav'], ['audio/x-wav', 'wav']]
    : /flac/.test(type) ? [['audio/flac', 'flac']]
    : /aac/.test(type) ? [['audio/aac', 'aac'], ['audio/x-m4a', 'm4a']]
    : android ? [['audio/x-m4a', 'm4a'], ['audio/mp4', 'm4a'], ['video/mp4', 'mp4']] : [['audio/mp4', 'm4a'], ['audio/x-m4a', 'm4a'], ['video/mp4', 'mp4']];
  return opts.map(([t, ext]) => new File([blob], base + '.' + ext, { type: t }));
}
// Variantes acceptées par le navigateur ; « skip » saute celles déjà refusées (nouvel essai)
function recFile(c, skip = 0) {
  const fs = recFiles(c); if (!fs.length) return null;
  const ok = navigator.canShare ? fs.filter(f => navigator.canShare({ files: [f] })) : fs;
  return ok[skip] || null;
}
function download(f) {
  const a = document.createElement('a'), u = URL.createObjectURL(f);
  a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
function shareRec(c) {
  const all = recFiles(c);
  if (!all.length) { toast('Préparation de l\'audio…'); shareReady(c.dataset.id).then(ok => toast(ok ? 'Prêt : touche encore « Partager »' : 'Audio pas encore arrivé : il est encore sur l\'appareil qui l\'a enregistré.')); return; }
  if (!all[0].size) { toast('Cet enregistrement est vide'); return; }
  const f = recFile(c);
  if (!f || !navigator.share) {
    shareFallback(c, { name: 'Partage de fichiers non disponible sur ce navigateur' }); return;
  }
  // Uniquement le fichier (pas de titre/texte) : c'est ce que Safari accepte le mieux
  navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') shareFallback(c, e, 1); });
}
// Si le partage échoue : nouvelle tentative (nouveau toucher) ou téléchargement
function shareFallback(c, err, next = 0) {
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<div><p>Le partage n\'a pas marché</p><small></small><button class="ok">Réessayer le partage</button><button class="dl">Enregistrer le fichier</button><button class="cancel">Annuler</button></div>';
  s.querySelector('small').textContent = 'Erreur : ' + (err && (err.name + (err.message ? ' – ' + err.message : '')) || 'inconnue')
    + (recFile(c, next) ? ' — « Réessayer » essaie un autre format de fichier.' : ' — « Enregistrer le fichier » le met dans tes Téléchargements, tu pourras l\'envoyer depuis WhatsApp ou Fichiers.');
  s.querySelector('.dl').style.background = 'var(--bg)';
  s.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === s || (b && b.classList.contains('cancel'))) { s.remove(); return; }
    if (!b) return;
    s.remove();
    if (b.classList.contains('dl')) { const f = recFiles(c)[0]; if (f) download(f); return; }
    // nouvel essai avec la variante suivante (autre type / extension) ; chaque essai demande un toucher
    const f = recFile(c, next) || recFile(c, 0); if (!f) return;
    navigator.share({ files: [f] }).catch(e2 => { if (e2.name !== 'AbortError') shareFallback(c, e2, recFile(c, next + 1) ? next + 1 : 0); });
  });
  document.body.append(s);
}
// ---------- Envoi groupé d'enregistrements ----------
// On coche les enregistrements voulus, puis un seul partage envoie tous les fichiers.
function bulkFiles(chips, variant) {
  const used = new Map();
  return chips.map(c => {
    const fs = recFiles(c); if (!fs.length) return null;
    let f = fs[Math.min(variant, fs.length - 1)];
    const n = used.get(f.name) || 0; used.set(f.name, n + 1);
    if (n) f = new File([f], f.name.replace(/(\.[^.]+)$/, ' (' + (n + 1) + ')$1'), { type: f.type }); // noms uniques
    return f;
  }).filter(Boolean);
}
// Prépare un audio pour le partage : récupéré du cloud s'il n'est pas sur l'appareil, puis mis au
// format lu partout (M4A classique) ; vrai si le fichier est prêt.
async function shareReady(id) {
  try {
    let a = await getAudio(id);
    if (!a && user) { const r = recDocs.get(id); await fetchAudioFile(id, (r && (r.owner || r.uid)) || user.id).catch(() => {}); a = await getAudio(id); }
    if (!a || !a.blob) return false;
    const bl = await playableBlob(a);
    if (!urls[id]) urls[id] = URL.createObjectURL(bl);
    await memBlob(id, bl);
    return !!blobs[id];
  } catch (e) { return false; }
}
// Android : la liste des noms part à part, pour savoir quel audio est lequel (WhatsApp les renomme)
function namesShare(chips) {
  const sh = sheet('<p>Audios envoyés</p><small>WhatsApp renomme les audios. Tu peux envoyer la liste des noms, dans le même ordre, à la même conversation.</small><button class="ok nl">Envoyer la liste des noms</button><button class="cancel">Terminé</button>');
  sh.querySelector('.nl').onclick = () => { sh.remove(); shareText(chips.map((c, i) => (i + 1) + '. 🎙 ' + (c.dataset.title || 'Enregistrement')).join('\n')); };
}
async function bulkShare(chips, title) {
  chips = chips.filter(c => c.dataset.id);
  if (!chips.length) { toast('Aucun enregistrement à envoyer.'); return; }
  const sh = sheet('<p></p><small>Coche les enregistrements à envoyer ensemble (WhatsApp, e-mail…).</small><div class="bulkall"><button type="button" class="ball">Tout cocher</button><button type="button" class="bnone">Tout décocher</button></div><div class="bulklist"></div><button class="ok go">Envoyer</button><button class="alt dl">Enregistrer les fichiers</button><small class="rqh">WhatsApp renomme les audios envoyés « comme audio ». Pour garder les noms : « Enregistrer les fichiers », puis dans WhatsApp 📎 › Document › choisis-les.</small><button class="cancel">Annuler</button>');
  sh.querySelector('p').textContent = title || 'Envoyer plusieurs enregistrements';
  const box = sh.querySelector('.bulklist');
  box.innerHTML = chips.map((c, i) => `<label class="brow2"><input type="checkbox" data-i="${i}" checked><span><b></b><em>${fmt(+c.dataset.d || 0)}</em></span><i class="st"></i></label>`).join('');
  chips.forEach((c, i) => { box.querySelectorAll('b')[i].textContent = c.dataset.title || 'Enregistrement'; });
  const picked = () => chips.filter((c, i) => box.querySelector(`[data-i="${i}"]`).checked);
  // Chrome (Android, ordinateur) refuse plus de 10 fichiers ou 50 Mo par partage, sans que canShare le dise :
  // au-delà, l'envoi se fait en plusieurs fois (un toucher par paquet), les paquets partis sont décochés.
  const limited = /Android|Chrome\//i.test(navigator.userAgent), sent = [];
  const lot = () => {
    const l = picked(); if (!limited) return l;
    const out = []; let w = 0;
    for (const c of l) { const z = (blobs[c.dataset.id] || {}).size || 0; if (out.length && (out.length >= 10 || w + z > 48e6)) break; out.push(c); w += z; }
    return out;
  };
  const upd = () => {
    const n = picked().length, k = lot().length, g = sh.querySelector('.go');
    g.textContent = !n ? 'Envoyer' : k < n ? (k > 1 ? 'Envoyer les ' + k + (sent.length ? ' suivants' : ' premiers') : 'Envoyer le ' + (sent.length ? 'suivant' : 'premier')) + ' (sur ' + n + ')' : sent.length ? 'Envoyer ' + (n > 1 ? 'les ' + n + ' derniers' : 'le dernier') : 'Envoyer ' + n + ' enregistrement' + (n > 1 ? 's' : '');
    g.disabled = !n || !ready; sh.querySelector('.dl').disabled = !n || !ready;
  };
  let ready = false; upd();
  box.addEventListener('change', upd);
  sh.querySelector('.ball').onclick = () => { box.querySelectorAll('input').forEach(x => { x.checked = !x.disabled; }); upd(); };
  sh.querySelector('.bnone').onclick = () => { box.querySelectorAll('input').forEach(x => { x.checked = false; }); upd(); };
  // les fichiers doivent être prêts AVANT le toucher « Envoyer » (le partage doit partir aussitôt)
  sh.querySelector('.go').textContent = 'Préparation…';
  for (const [i, c] of chips.entries()) {
    box.querySelectorAll('.st')[i].textContent = '…';
    const ok = await shareReady(c.dataset.id);
    box.querySelectorAll('.st')[i].textContent = ok ? '' : 'pas encore arrivé (encore sur l\'appareil qui l\'a enregistré)';
    if (!ok) { const inp = box.querySelector(`[data-i="${i}"]`); inp.checked = false; inp.disabled = true; }
  }
  ready = true; upd();
  let variant = 0;
  const go = () => {
    const part = lot(), files = bulkFiles(part, variant); if (!files.length) return;
    if (!navigator.share || (navigator.canShare && !navigator.canShare({ files }))) {
      // essai avec une autre variante de type / extension, sinon téléchargement
      if (variant < 2) { variant++; return go(); }
      toast('Envoi groupé indisponible ici : utilise « Enregistrer les fichiers ».'); variant = 0; return;
    }
    // Fichiers seuls : avec un texte joint, WhatsApp peut ne garder que le texte et perdre les audios
    navigator.share({ files }).then(() => {
      for (const c of part) { const i = chips.indexOf(c); sent.push(c); box.querySelector(`[data-i="${i}"]`).checked = false; const st = box.querySelectorAll('.st')[i]; st.textContent = '✓ envoyé'; st.classList.add('ok1'); }
      if (picked().length) { upd(); return; }
      sh.remove();
      if (/Android/i.test(navigator.userAgent) && sent.length > 1) namesShare(sent);
    }).catch(e => {
      if (e.name === 'AbortError') return;
      reportError('Envoi groupé : ' + e.name + ' – ' + e.message, files.length + ' fichiers, ' + Math.round(files.reduce((t, f) => t + f.size, 0) / 1e4) / 100 + ' Mo, ' + [...new Set(files.map(f => f.type))].join(' '));
      variant = (variant + 1) % 3;
      toast('Erreur ' + e.name + ' : touche encore « Envoyer » pour essayer un autre format, ou « Enregistrer les fichiers ».');
    });
  };
  sh.querySelector('.go').onclick = go;
  sh.querySelector('.dl').onclick = () => { bulkFiles(picked(), 0).forEach((f, k) => setTimeout(() => download(f), k * 400)); };
}
// bouton visible dans une note dès qu'elle contient au moins 2 enregistrements
new MutationObserver(() => $('#n-bulk').classList.toggle('hidden', body.querySelectorAll('.rec').length < 2)).observe(body, { childList: true, subtree: true });
$('#n-bulk').onclick = () => bulkShare([...body.querySelectorAll('.rec')], 'Envoyer les enregistrements de la note');
// « ⋯ » : options rares (importer, envoyer plusieurs ; coller, photo, exporter) dépliées à la demande
document.addEventListener('click', e => { const m = e.target.closest('.recrow .more, .cpact .cpm'); if (!m) return; const box = m.parentNode; box.classList.toggle('open'); m.setAttribute('aria-expanded', box.classList.contains('open')); });
$('#s-bulk').onclick = () => bulkShare([...$('#s-recs').querySelectorAll('.rec')], 'Envoyer les enregistrements du chant');
$('#it-bulk').onclick = () => bulkShare([...$('#it-recs').querySelectorAll('.rec')], 'Envoyer les enregistrements');
function resetChip(c) {
  c.querySelector('.pl').innerHTML = I.play;
  c.querySelector('.tr i').style.width = '0';
  c.querySelector('.t').textContent = fmt(+c.dataset.d);
}
// ---------- Barre de progression : toucher ou glisser pour se déplacer dans l'audio ----------
// apply(fraction 0…1, fin du geste) ; pendant le glissement la barre a la classe « scrub ».
function scrub(e, bar, apply) {
  if (e.button) return;
  e.preventDefault();
  const frac = ev => { const q = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - q.left) / q.width)); };
  bar.classList.add('scrub');
  apply(frac(e), false);
  const mv = ev => { ev.preventDefault(); apply(frac(ev), false); };
  const up = ev => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    bar.classList.remove('scrub'); apply(frac(ev), true);
    // pas de « clic » parasite juste après le geste (seulement celui-là : le toucher suivant passe)
    const stop = c2 => { c2.stopPropagation(); c2.preventDefault(); removeEventListener('click', stop, true); };
    addEventListener('click', stop, true); setTimeout(() => removeEventListener('click', stop, true), 300);
  };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
const setTime = (a, t) => { if (a.readyState >= 1) a.currentTime = t; else a.addEventListener('loadedmetadata', () => { a.currentTime = t; }, { once: true }); };
// Lecteurs des notes, fiches et chants de set
document.addEventListener('pointerdown', e => {
  const tr = e.target.closest('.rec .tr'); if (!tr) return;
  const c = tr.closest('.rec'), d0 = +c.dataset.d || 0;
  scrub(e, tr, (f, fin) => {
    const pl = playing && playing.chip === c ? playing.a : null;
    const d = (pl && isFinite(pl.duration) && pl.duration) || d0; if (!d) return;
    c.querySelector('.tr i').style.width = f * 100 + '%';
    c.querySelector('.t').textContent = fmt(f * d) + ' / ' + fmt(d);
    if (!fin) return;
    if (!pl) togglePlay(c); // pas encore en lecture : on lance à cet endroit
    const a = playing && playing.chip === c ? playing.a : null;
    if (a) setTime(a, f * d);
  });
});
// Puce d'enregistrement ↔ lecture en cours : position, durée et bouton lecture/pause
function chipDraw(k, a, d0) {
  const d = (isFinite(a.duration) && a.duration) || d0 || +k.dataset.d || 1;
  k.querySelector('.tr i').style.width = Math.min(100, a.currentTime / d * 100) + '%';
  k.querySelector('.t').textContent = fmt(a.currentTime) + ' / ' + fmt(d);
  k.querySelector('.pl').innerHTML = a.paused ? I.play : I.pause;
}
// La note ou le set a été redessiné (retour depuis le mini-lecteur, synchro…) : la nouvelle puce
// du même enregistrement reprend la lecture en cours, au même endroit
const shown = el => !!el && el.isConnected && (el.classList.contains('sheet') || el.offsetParent !== null);
const chipOf = id => [...document.querySelectorAll(`.rec[data-id="${CSS.escape(id)}"]`)].find(shown);
function chipSync() {
  if (!playing || shown(playing.chip)) return;
  const k = chipOf(playing.chip.dataset.id) || (playing.chip.isConnected ? null : document.querySelector(`.rec[data-id="${CSS.escape(playing.chip.dataset.id)}"]`)); if (!k) return;
  if (playing.chip.isConnected) resetChip(playing.chip); // puce d'un écran quitté (caché, mais encore en mémoire)
  playing.chip = k; playing.a.__ui = k; chipDraw(k, playing.a);
}
setInterval(chipSync, 600);
function stopPlay() { if (!playing) return; playing.a.pause(); if (playing.chip.isConnected) resetChip(playing.chip); playing = null; }
// ---------- Mini-lecteur en haut de l'écran ----------
// Toute lecture (enregistrement, écoute du set, répétition…) est suivie : quand son lecteur n'est
// plus à l'écran, une barre en haut permet pause/lecture, reculer de 10 s, y retourner et fermer.
const mini = { a: null };
// iPhone / iPad : après une utilisation du micro, iOS envoie le son vers l'écouteur des appels.
// On choisit la sortie : « playback » (haut-parleur, même en mode silencieux) pour écouter,
// « play-and-record » seulement le temps d'enregistrer ou d'accorder.
const audioSess = t => { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch (e) {} };
// Android : tant qu'un micro est ouvert, le téléphone reste en mode « appel » et le son sort par
// l'écouteur. Tous les micros ouverts sont suivis ; une lecture (hors enregistrement) les ferme.
const liveMics = new Set();
if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
  const gum0 = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async c => { const st = await gum0(c); if (c && c.audio) liveMics.add(st); return st; };
}
function closeStrayMics() {
  for (const st of [...liveMics]) {
    const live = st.getTracks().some(t => t.readyState === 'live');
    if (!live) { liveMics.delete(st); continue; }
    if ((rec && rec.stream === st) || st.__keep) continue; // enregistrement ou accordeur en cours
    st.getTracks().forEach(t => t.stop()); liveMics.delete(st);
  }
}
const micBusy = () => { try { return !!rec || recStarting || (typeof T !== 'undefined' && !!T.stream); } catch (e) { return !!rec; } };
{
  const play0 = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this.tagName === 'AUDIO' || !this.tagName || this instanceof HTMLAudioElement) {
      if (!this.__mini) { this.__mini = 1; ['play', 'pause', 'ended', 'timeupdate', 'emptied'].forEach(ev => this.addEventListener(ev, () => { if (mini.a === this) miniDraw(); })); }
      if (!this.__ui) { const sh = [...document.querySelectorAll('.sheet')].pop(); if (sh) this.__ui = sh; }
      if (mini.a && mini.a !== this && !mini.a.paused) { try { mini.a.pause(); } catch (e) {} }
      mini.a = this; setTimeout(miniDraw);
      if (!micBusy()) { audioSess('playback'); if (!rec && !recStarting) closeStrayMics(); }
      monoOut(this);
    }
    return play0.apply(this, arguments);
  };
}
// Android à 2 haut-parleurs (écouteur + bas) : un enregistrement stéréo dont le son est surtout sur un canal sort par l'écouteur.
// On mixe en mono (les deux haut-parleurs jouent la même chose). Uniquement les blobs locaux (pas de souci CORS).
let monoCtx = null;
function monoOut(el) {
  if (!/Android/i.test(navigator.userAgent) || pref('monoOut', '1') !== '1') return;
  try {
    const src = el.currentSrc || el.src || '';
    if (!el.__mono && !src.startsWith('blob:')) return;
    if (!monoCtx) monoCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (!el.__mono) {
      const n = monoCtx.createMediaElementSource(el), g = monoCtx.createGain();
      g.channelCount = 1; g.channelCountMode = 'explicit'; g.channelInterpretation = 'speakers';
      n.connect(g); g.connect(monoCtx.destination); el.__mono = 1;
    }
    if (monoCtx.state !== 'running') monoCtx.resume().catch(() => {});
  } catch (e) { console.warn('mono', e); }
}
const onScreen = el => { if (!el || !el.isConnected || el.offsetParent === null && !el.classList.contains('sheet')) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
let miniLast = 0;
function miniDraw() {
  const a = mini.a, bar = $('#mini'); if (!bar) return;
  const dead = !a || a.ended || (!a.src && !a.currentSrc), d = a && isFinite(a.duration) ? a.duration : 0;
  const show = !dead && !document.body.classList.contains('recording') && !onScreen(a.__ui) && !(a.paused && !a.currentTime);
  bar.classList.toggle('hidden', !show); document.body.classList.toggle('minion', show);
  if (!show) return;
  if (bar.querySelector('.mnbar.scrub')) return; // glissement en cours
  const now = performance.now(); if (now - miniLast < 200 && !a.paused) { bar.querySelector('.mnfill').style.width = (d ? a.currentTime / d * 100 : 0) + '%'; return; } miniLast = now;
  bar.querySelector('.mnt').textContent = a.__title || 'Lecture en cours';
  bar.querySelector('.mntm').textContent = fmt(a.currentTime || 0) + (d ? ' / ' + fmt(d) : '');
  bar.querySelector('.mnpp').innerHTML = a.paused ? I.play : PAUSE_I;
  bar.querySelector('.mnfill').style.width = (d ? a.currentTime / d * 100 : 0) + '%';
  bar.querySelector('.mngo').classList.toggle('hidden', !a.__where && !shown(a.__ui));
}
addEventListener('scroll', () => { if (mini.a) miniDraw(); }, { capture: true, passive: true });
new MutationObserver(() => { if (mini.a) miniDraw(); }).observe(document.body, { childList: true });
async function miniGo() {
  const a = mini.a; if (!a) return;
  const flash = el => { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); };
  // un écran quitté reste en mémoire, caché : on n'y « va » que s'il est vraiment affiché
  if (shown(a.__ui)) { if (a.__ui.classList.contains('sheet')) document.body.append(a.__ui); else flash(a.__ui); return; }
  const w = a.__where; if (!w) return;
  const n = w.note && notes.find(x => x.id === w.note && !x.deleted); if (w.note && !n) { toast('Cette note n\'existe plus.'); return; }
  document.querySelectorAll('.sheet:not(.floatmini)').forEach(x => x.remove());
  if (!$('#editor').classList.contains('hidden')) { await save(); await flush(); cur = null; } // note ouverte : gardée avant de partir
  const t = topNav(); if (t && t.v === 'stage') closeStage();
  if (w.inbox) inboxSheet();
  else if (n) { tab = 'notes'; setPref('tab', tab); nav = []; await Promise.race([openNote(n), new Promise(r => setTimeout(r, 1500))]); }
  else { tab = w.tab; setPref('tab', tab); nav = JSON.parse(JSON.stringify(w.nav)); render(true); }
  setTimeout(() => {
    const c = chipOf(w.id) || document.querySelector(`.rec[data-id="${CSS.escape(w.id)}"]`);
    if (c) { const dt = c.closest('details'); if (dt) dt.open = true; if (playing && playing.a === a) { playing.chip = c; a.__ui = c; chipDraw(c, a); } flash(c); }
    miniDraw();
  }, 350);
}
// Glisser sur la barre (ou sur le titre) du mini-lecteur pour avancer / reculer
function miniSeek(a, t, fin) {
  const d = a.duration, bar = $('#mini .mnbar');
  bar.querySelector('.mnfill').style.width = t / d * 100 + '%';
  $('#mini .mntm').textContent = fmt(t) + ' / ' + fmt(d);
  if (fin) { setTime(a, t); if (playing && playing.a === a && playing.chip.isConnected) chipDraw(playing.chip, a); miniLast = 0; setTimeout(miniDraw, 50); }
}
document.addEventListener('pointerdown', e => {
  if (!mini.a || !(isFinite(mini.a.duration) && mini.a.duration)) return;
  const a = mini.a, d = a.duration, bar = $('#mini .mnbar');
  // barre : toucher ou glisser = position absolue
  if (e.target.closest('#mini .mnbar')) { scrub(e, bar, (f, fin) => miniSeek(a, f * d, fin)); return; }
  // titre : glisser vers la droite / la gauche = avancer / reculer (un simple toucher ne fait rien)
  if (!e.target.closest('#mini .mninfo') || e.button) return;
  const x0 = e.clientX, t0 = a.currentTime, w = bar.getBoundingClientRect().width || 300; let on = false;
  const tAt = ev => Math.max(0, Math.min(d, t0 + (ev.clientX - x0) / w * d));
  const mv = ev => { if (!on && Math.abs(ev.clientX - x0) < 8) return; if (!on) { on = true; bar.classList.add('scrub'); } ev.preventDefault(); miniSeek(a, tAt(ev), false); };
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!on) return; bar.classList.remove('scrub'); miniSeek(a, tAt(ev), true); };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
document.addEventListener('click', e => {
  const b = e.target.closest('#mini button'); if (!b || !mini.a) return;
  const a = mini.a; haptic();
  if (b.classList.contains('mnpp')) a.paused ? a.play().catch(() => {}) : a.pause();
  else if (b.classList.contains('mnback')) a.currentTime = Math.max(0, a.currentTime - 10);
  else if (b.classList.contains('mnfwd')) a.currentTime = Math.min((isFinite(a.duration) && a.duration) || a.currentTime + 10, a.currentTime + 10);
  else if (b.classList.contains('mngo')) miniGo();
  else if (b.classList.contains('mnx')) { a.pause(); if (a.__stop) try { a.__stop(); } catch (x) {} if (playing && playing.a === a) stopPlay(); mini.a = null; }
  miniDraw();
});
// Audio absent de cet appareil et pas encore dans le cloud : il est resté sur l'appareil qui l'a
// enregistré (envoi pas encore fait). On explique quoi faire au lieu d'un simple « introuvable ».
function audioMissingSheet(c) {
  if (document.querySelector('.sheet.amiss')) return;
  const r = recDocs.get(c.dataset.id), mine = !r || (r.owner || r.uid) === (user && user.id);
  const am = user && aMeta(c.dataset.id);
  if (am && am.loc && am.loc.id !== myDev) {
    const asked = am['w_' + myDev], where = mine ? 'ton ' + am.loc.name : 'l\'appareil (' + am.loc.name + ') de la personne qui l\'a enregistré';
    const s2 = sheet(`<p>📱 Sur ${esc(mine ? 'ton ' + am.loc.name : 'l\'appareil de son auteur')}</p><small class="calsum">${asked ? '⏳ Demandé. Il arrivera tout seul dès que l\'app sera ouverte sur ' + esc(where) + '.' : 'Cet audio est gardé sur ' + esc(where) + ', pas dans le cloud. Demande-le : il arrivera dès que l\'app y sera ouverte avec Internet.'}</small><button type="button" class="ok amget">${asked ? 'Annuler la demande' : 'Faire venir sur cet appareil'}</button><button class="cancel">Fermer</button>`);
    s2.classList.add('amiss');
    s2.querySelector('.amget').onclick = async () => { s2.remove(); { const ev = evicted(); if (ev.delete(c.dataset.id)) setEvicted(ev); } audioFail.delete(c.dataset.id); try { await audioWant(c.dataset.id, !asked); toast(asked ? 'Demande annulée' : 'Demande envoyée'); } catch (e) { toast('Demande impossible : vérifie ta connexion.'); } };
    return;
  }
  const sh = sheet(`<p>Audio pas encore arrivé</p><small class="calsum">${!user ? 'Connecte-toi (Réglages) pour récupérer tes audios depuis tes autres appareils.'
    : mine ? 'Il est encore sur l\'appareil qui l\'a enregistré (tablette, autre téléphone…) et n\'a pas encore été envoyé. Ouvre l\'app sur cet appareil, connecté à Internet : il l\'enverra tout seul (Réglages › Données montre « à envoyer »). Il arrivera ensuite ici.'
    : 'Il est encore sur l\'appareil de la personne qui l\'a enregistré. Il arrivera dès qu\'elle ouvrira l\'app connectée à Internet.'}</small>
    <button type="button" class="ok amretry">Réessayer</button><button class="cancel">Fermer</button>`);
  sh.classList.add('amiss');
  sh.querySelector('.amretry').onclick = () => { sh.remove(); audioFail.delete(c.dataset.id); togglePlay(c); };
}
// Lecture déclarée au téléphone (Media Session) : titre sur l'écran verrouillé, et boutons des
// écouteurs Bluetooth / du casque (lecture, pause, ±10 s, chant suivant / précédent) qui pilotent l'app.
function mediaSess(a, title, ex) {
  if (a) { a.__title = title || a.__title; if (ex && ex.stop) a.__stop = ex.stop; }
  const ms = navigator.mediaSession; if (!ms || !a) return;
  try {
    ms.metadata = new MediaMetadata({ title: title || 'Enregistrement', artist: 'Sets & Notes', artwork: [{ src: 'icon-noir-192.png', sizes: '192x192', type: 'image/png' }] });
    const set = (k, f) => { try { ms.setActionHandler(k, f); } catch (e) {} };
    set('play', () => a.play().catch(() => {}));
    set('pause', () => a.pause());
    set('stop', () => { a.pause(); if (ex && ex.stop) ex.stop(); });
    set('seekbackward', d => { a.currentTime = Math.max(0, a.currentTime - ((d && d.seekOffset) || 10)); });
    set('seekforward', d => { a.currentTime = Math.min(a.duration || 1e9, a.currentTime + ((d && d.seekOffset) || 10)); });
    set('seekto', d => { if (d && d.seekTime != null) a.currentTime = d.seekTime; });
    set('nexttrack', ex && ex.next ? () => ex.next() : null);
    set('previoustrack', ex && ex.prev ? () => ex.prev() : null);
    const pos = () => { try { if (isFinite(a.duration) && a.duration > 0) ms.setPositionState({ duration: a.duration, playbackRate: a.playbackRate || 1, position: Math.min(a.currentTime, a.duration) }); } catch (e) {} };
    if (!a.__ms) { // lecteur réutilisé (répétition, écoute du set) : écouteurs ajoutés une seule fois
      a.__ms = 1;
      a.addEventListener('loadedmetadata', pos); a.addEventListener('seeked', pos); a.addEventListener('ratechange', pos);
      a.addEventListener('play', () => { ms.playbackState = 'playing'; pos(); }); a.addEventListener('pause', () => { ms.playbackState = 'paused'; });
    }
  } catch (e) {}
}
function togglePlay(c) {
  if (playing && playing.chip !== c && playing.chip.dataset.id === c.dataset.id) chipSync();
  if (playing && playing.chip === c) { playing.a.paused ? playing.a.play() : playing.a.pause(); return; }
  stopPlay();
  const url = urls[c.dataset.id];
  // son pas encore chargé : on le charge à la demande (depuis l'appareil, sinon le cloud), puis on lit
  if (!url) {
    if (c.__loading) return; c.__loading = true; c.classList.add('loading');
    loadAudio(c.dataset.id).then(() => urls[c.dataset.id] || !user ? null : fetchAudioFile(c.dataset.id, (recDocs.get(c.dataset.id) || {}).owner || user.id).then(() => loadAudio(c.dataset.id)).catch(() => {}))
      .then(() => { c.__loading = false; c.classList.remove('loading'); if (urls[c.dataset.id]) togglePlay(c); else audioMissingSheet(c); });
    return;
  }
  const a = new Audio(url), d = +c.dataset.d || 1;
  playing = { a, chip: c };
  a.__ui = c; a.__where = { nav: JSON.parse(JSON.stringify(nav)), tab, id: c.dataset.id, inbox: !!c.closest('.inbox'), note: cur && !$('#editor').classList.contains('hidden') ? cur.id : null };
  mediaSess(a, c.dataset.title, { stop: () => stopPlay() });
  // la puce peut être redessinée (retour dans la note ou le set) : on suit toujours la puce actuelle
  const ch = () => playing && playing.a === a ? playing.chip : c;
  a.onplay = () => { chipSync(); ch().querySelector('.pl').innerHTML = I.pause; };
  a.onpause = () => { chipSync(); ch().querySelector('.pl').innerHTML = I.play; };
  a.ontimeupdate = () => { chipSync(); const k = ch(); if (k.querySelector('.tr.scrub')) return; chipDraw(k, a, d); };
  a.onended = stopPlay;
  a.play().catch(() => { toast('Lecture impossible'); stopPlay(); });
}

const elapsed = () => rec.acc + (rec.mr.state === 'recording' ? Date.now() - rec.start : 0);
const tick = () => { if (!rec) return; $('#tm').textContent = fmt(elapsed() / 1000); $('#rt').textContent = rec.mr.state === 'paused' ? 'En pause' + (rec.title ? ' · ' + rec.title : '') : rec.title || 'Enregistrement'; };
const PAUSE_I = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const RESUME_I = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg>';
// État « en cours d'enregistrement » visible partout (boutons Enregistrer → Arrêter)
function recState(on) {
  document.body.classList.toggle('recording', on);
  setTimeout(() => { try { recFabSync(); } catch (e) {} });
  for (const id of ['#s-rec', '#it-rec']) { const b = $(id); if (b) b.lastChild.textContent = on ? 'Arrêter' : 'Enregistrer'; }
  try { navigator.vibrate && navigator.vibrate(on ? [12, 60, 12] : 20); } catch (e) {}
}
$('#mic').addEventListener('click', () => {
  if (rec) return stopRec();
  // Le titre est la ligne où se trouve le curseur au moment de lancer l'enregistrement
  // (sur une ligne de structure : titre du chant au-dessus)
  const line = lineAt(range);
  const title = lineTitle(line) || 'Enregistrement ' + (body.querySelectorAll('.rec').length + 1);
  startRec({ title, onDone: async (id, dur, t) => { insertRec(chip(id, dur, t), line && line.text ? line : null); await save(); noteBarSync(); } });
});
// Bouton « Enregistrer » d'une fiche : démarre, ou arrête si un enregistrement est en cours
const recToggle = (title, onDone) => rec ? stopRec() : startRec({ title, onDone });
let recStarting = false;
async function startRec(opts) {
  if (rec || recStarting) return; // deux appuis rapprochés : un seul enregistrement
  recStarting = true;
  try { await startRec0(opts); } finally { recStarting = false; }
}
// Certains appareils livrent un son « stéréo » avec un canal muet (micro mono rangé à gauche) ou très
// déséquilibré : au casque ou sur un téléphone à deux haut-parleurs, le son ne sort que d'un côté.
// L'enregistrement passe par un petit mélangeur : stéréo tel quel tant que les deux canaux sont
// équilibrés ; dès qu'un canal est muet (tout de suite) ou nettement plus faible (≈ −15 dB sur
// quelques secondes de son), le bon canal est recopié des deux côtés, jusqu'à la fin.
async function stereoFix(stream, cap) {
  let ctx = null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    if (ctx.state !== 'running') { try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 600))]); } catch (e) {} }
    if (ctx.state !== 'running') { ctx.close().catch(() => {}); return null; } // pas sûr de capter : micro direct
    const src = ctx.createMediaStreamSource(stream), sp = ctx.createChannelSplitter(2), mg = ctx.createChannelMerger(2);
    const dest = ctx.createMediaStreamDestination(); dest.channelCount = 2;
    src.connect(sp);
    const G = {}; // G.ab : du canal a (entrée) vers b (sortie)
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const g = ctx.createGain(); g.gain.value = a === b ? 1 : 0; sp.connect(g, a); g.connect(mg, 0, b); G[a + '' + b] = g; }
    mg.connect(dest);
    const an = [0, 1].map(i => { const x = ctx.createAnalyser(); x.fftSize = 2048; sp.connect(x, i); return x; });
    const buf = new Float32Array(2048);
    const lvl = x => { x.getFloatTimeDomainData(buf); let s = 0, m = 0; for (let i = 0; i < buf.length; i++) { s += buf[i] * buf[i]; m = Math.max(m, Math.abs(buf[i])); } return [Math.sqrt(s / buf.length), m]; };
    let done = false, n = 0, sum = [0, 0], zero = 0;
    const mono = k => { // k : canal à garder
      done = true; const t = ctx.currentTime;
      for (const b of [0, 1]) { G[k + '' + b].gain.setTargetAtTime(1, t, .02); G[(1 - k) + '' + b].gain.setTargetAtTime(0, t, .02); }
      if (cap) cap.mono = k ? 'droite' : 'gauche';
    };
    const iv = setInterval(() => {
      if (done) return;
      if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return; }
      const [l, ml] = lvl(an[0]), [r, mr] = lvl(an[1]);
      if (Math.max(ml, mr) < .002) return; // silence : rien à juger
      if (!ml || !mr) { if (++zero >= 2) mono(ml ? 0 : 1); return; } // un canal strictement muet
      n++; sum[0] += l; sum[1] += r;
      if (n >= 12) { const lo = Math.min(sum[0], sum[1]), hi = Math.max(sum[0], sum[1]); if (lo < hi * .18) mono(sum[0] >= sum[1] ? 0 : 1); else if (n >= 40) done = true; }
    }, 200);
    ctx.onstatechange = () => { if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {}); };
    return { out: dest.stream, close() { clearInterval(iv); ctx.close().catch(() => {}); } };
  } catch (e) { console.warn('stéréo', e); if (ctx) ctx.close().catch(() => {}); return null; }
}
async function startRec0(opts) {
  audioSess('play-and-record');
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast("Enregistrement non disponible ici. Ouvre l'app dans Safari, via une adresse https."); return; }
  let stream;
  // Mode « musique » (par défaut) : son brut, sans les traitements prévus pour les appels
  // (annulation d'écho, réduction de bruit, gain automatique), qui abîment la musique :
  // son étouffé, coupures, volume qui « pompe ». Mode « voix » : traitements activés.
  const music = pref('recMode', 'music') === 'music', mic = pref('micId', '');
  const want = { echoCancellation: !music, noiseSuppression: !music, autoGainControl: !music, channelCount: { ideal: music ? 2 : 1 }, sampleRate: { ideal: 48000 } };
  if (mic) want.deviceId = { exact: mic };
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: want }); }
  catch (e) {
    if (e && e.name === 'NotAllowedError') { toast('Accès au micro refusé (Réglages › Safari › Micro)'); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !music, noiseSuppression: !music, autoGainControl: !music } }); }
    catch (e2) { try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e3) { toast('Accès au micro refusé (Réglages › Safari › Micro)'); return; } }
  }
  // Mode musique : on vérifie que l'appareil a vraiment coupé ses traitements « appel » (réglage
  // automatique du volume, annulation d'écho, réduction de bruit), sinon on insiste ; ce qui est
  // réellement appliqué est gardé avec l'enregistrement (pour comprendre un son qui « baisse tout seul »)
  let cap = null;
  try {
    const tr0 = stream.getAudioTracks && stream.getAudioTracks()[0];
    if (tr0 && tr0.getSettings) {
      let st = tr0.getSettings();
      if (music && (st.autoGainControl || st.echoCancellation || st.noiseSuppression) && tr0.applyConstraints) { try { await tr0.applyConstraints({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }); } catch (e) {} st = tr0.getSettings(); }
      cap = { mode: music ? 'musique' : 'voix', ec: !!st.echoCancellation, agc: !!st.autoGainControl, ns: !!st.noiseSuppression, sr: st.sampleRate || 0, ch: st.channelCount || 0 };
    }
  } catch (e) {}
  // iPhone / iPad : le « Mode micro » du Centre de contrôle (Isolement de la voix) étouffe la musique
  const iosDev = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && 'ontouchend' in document);
  if (iosDev && music && +pref('micTip', '0') < 3) { setPref('micTip', String(+pref('micTip', '0') + 1)); setTimeout(() => toast('Astuce iPhone/iPad : Centre de contrôle › Mode micro › « Standard » ou « Spectre large » (pas « Isolement de la voix »), sinon la musique est étouffée.'), 1200); }
  stopPlay();
  // AAC (lu partout, iPhone comme Android) si possible, sinon Opus ; débit élevé pour la musique
  const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  const ro = { audioBitsPerSecond: music ? 192000 : 96000 }; if (type) ro.mimeType = type;
  // Micro « stéréo » dont un canal est muet ou très faible : on recopie le bon canal des deux côtés
  const fix = music ? await stereoFix(stream, cap) : null;
  const rs = fix ? fix.out : stream;
  let mr;
  try { mr = new MediaRecorder(rs, ro); } catch (e) { mr = new MediaRecorder(rs, type ? { mimeType: type } : undefined); }
  const chunks = [];
  rec = { mr, stream, fix, chunks, start: Date.now(), acc: 0, iv: setInterval(tick, 250), title: opts.title, onDone: opts.onDone, key: uid(), n: 0, saved: [], cap };
  const r0 = rec;
  // chaque seconde de son est aussi gardée sur l'appareil : si le téléphone ferme l'app pendant
  // l'enregistrement, il est récupéré au prochain lancement (Enregistrements sauvages)
  mr.ondataavailable = e => { if (e.data.size) { chunks.push(e.data); recBackup(r0, e.data); } };
  setPref('recPending', JSON.stringify({ key: r0.key, title: r0.title, at: Date.now() }));
  // micro coupé par le téléphone (appel, autre app, mise en veille sur iPhone) : on garde ce qui est
  // enregistré et on reprend dès le retour dans l'app
  const tr = stream.getAudioTracks && stream.getAudioTracks()[0];
  if (tr) tr.addEventListener('ended', () => { if (rec === r0) recInterrupted(); });
  if (mr.addEventListener) mr.addEventListener('error', () => { if (rec === r0) recInterrupted(); });
  mr.start(1000);
  keepAwake(true); // l'écran reste allumé pendant l'enregistrement (pas de mise en veille)
  $('#pause').innerHTML = PAUSE_I; $('#pause').setAttribute('aria-label', 'Pause');
  $('#recbar').classList.remove('hidden', 'paused'); recState(true); tick();
  startMeter(stream);
}
$('#pause').onclick = () => {
  if (!rec) return;
  if (rec.mr.state === 'recording') { rec.acc += Date.now() - rec.start; rec.mr.pause(); $('#pause').innerHTML = RESUME_I; $('#pause').setAttribute('aria-label', 'Reprendre'); $('#recbar').classList.add('paused'); }
  else { rec.start = Date.now(); rec.mr.resume(); $('#pause').innerHTML = PAUSE_I; $('#pause').setAttribute('aria-label', 'Pause'); $('#recbar').classList.remove('paused'); }
  tick();
};
$('#stop').onclick = () => stopRec();
// Niveau du micro pendant l'enregistrement : rouge quand ça sature (s'éloigner de la source)
let meter = null;
function startMeter(stream) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser(); an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize), box = $('#lvl'), cv = box.querySelector('canvas');
    // Onde dorée qui défile : une barre ajoutée toutes les 70 ms, dessin seulement à ce moment-là
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(120, box.clientWidth || 300), H = 34;
    cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const N = Math.floor(W / 5), bars = new Array(N).fill(0);
    const grad = g.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, 'rgba(210,173,110,.35)'); grad.addColorStop(.7, '#d2ad6e'); grad.addColorStop(1, '#f0d49a');
    let hot = 0, peakHold = 0, last = 0, wasHot = false;
    const loop = t => {
      if (!meter) return;
      an.getFloatTimeDomainData(buf);
      let pk = 0; for (let i = 0; i < buf.length; i += 2) { const v = Math.abs(buf[i]); if (v > pk) pk = v; }
      peakHold = Math.max(pk, peakHold * 0.92);
      if (pk > 0.97) hot = Date.now();
      const isHot = Date.now() - hot < 1200;
      if (isHot !== wasHot) { box.classList.toggle('hot', isHot); wasHot = isHot; }
      if (!t || t - last > 70) {
        last = t || 0;
        const db = 20 * Math.log10(peakHold || 1e-6);
        bars.shift(); bars.push(rec && rec.mr.state === 'paused' ? 0 : Math.max(0, Math.min(1, (db + 54) / 54)));
        g.clearRect(0, 0, W, H); g.fillStyle = isHot ? '#ff453a' : grad;
        for (let i = 0; i < N; i++) { const h = Math.max(2, bars[i] * (H - 2)); g.fillRect(i * 5 + 1, (H - h) / 2, 3, h); }
      }
      meter.raf = requestAnimationFrame(loop);
    };
    meter = { ctx, raf: 0 }; loop();
  } catch (e) { meter = null; }
}
const acClose = c => { try { if (c && c.state !== 'closed') c.close().catch(() => {}); } catch (e) {} }; // moteur son libéré (sans erreur s'il l'est déjà)
function stopMeter() { if (!meter) return; cancelAnimationFrame(meter.raf); acClose(meter.ctx); meter = null; $('#lvl').classList.remove('hot'); }
function recBackup(r, blob) {
  const id = '__rc-' + r.key + '-' + String(r.n++).padStart(6, '0');
  r.saved.push(id);
  putAudio({ id, blob, backup: r.key }).catch(() => {});
}
// Micro coupé pendant l'enregistrement : la partie déjà faite est rangée, puis on recommence
// automatiquement (« suite ») — tout de suite si l'app est affichée, sinon au retour dans l'app.
let recResume = null;
async function recInterrupted() {
  const r = rec; if (!r) return;
  const o = { title: r.title, onDone: r.onDone };
  await stopRec();
  toast('Le téléphone a coupé le micro : la partie enregistrée est gardée.');
  recResume = { title: o.title.replace(/( \(suite\))+$/, '') + ' (suite)', onDone: o.onDone };
  if (!document.hidden) resumeRec();
}
function resumeRec() { const o = recResume; recResume = null; if (o && !rec) startRec(o).then(() => { if (rec) toast('Enregistrement repris'); }); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (recResume) { resumeRec(); return; }
  if (rec) { keepAwake(true); tick(); const tr = rec.stream.getAudioTracks && rec.stream.getAudioTracks()[0]; if (tr && tr.readyState === 'ended') recInterrupted(); else toast('Enregistrement toujours en cours'); }
});
// Au lancement : un enregistrement interrompu (app fermée par le téléphone) est récupéré
async function recoverRec() {
  let p = null; try { p = JSON.parse(localStorage.getItem('recPending') || 'null'); } catch (e) {}
  if (!p || rec) return;
  const parts = (await all('audio')).filter(a => a.backup === p.key && a.blob).sort((a, b) => a.id.localeCompare(b.id));
  try { localStorage.removeItem('recPending'); } catch (e) {}
  if (!parts.length) return;
  const blob = new Blob(parts.map(a => a.blob), { type: parts[0].blob.type || 'audio/mp4' }), id = uid(), d = parts.length;
  await putAudio({ id, blob, d });
  urls[id] = URL.createObjectURL(blob); memBlob(id, blob);
  newRec(INBOX(), null, '', '')(id, d, (p.title || 'Enregistrement') + ' (récupéré)');
  for (const a of parts) await delAudio(a.id);
  wildBadge(); pushSoon(500);
  toast('Un enregistrement interrompu a été récupéré : il est dans « Enregistrements sauvages » (🎙 en haut).');
}
function stopRec() {
  return new Promise(res => {
    const r = rec; if (!r) return res();
    const dur = elapsed() / 1000;
    rec = null; clearInterval(r.iv); stopMeter(); recState(false);
    $('#recbar').classList.add('hidden');
    r.mr.onstop = async () => {
      r.stream.getTracks().forEach(t => t.stop());
      if (r.fix) r.fix.close();
      const blob = new Blob(r.chunks, { type: r.mr.mimeType || 'audio/mp4' });
      if (dur < 0.15) { // micro coupé aussitôt : rien d'utile, on ne garde pas une fiche vide
        try { localStorage.removeItem('recPending'); } catch (e) {}
        setTimeout(() => { for (const x of r.saved) delAudio(x).catch(() => {}); }, 1500);
        keepAwake(awakeWanted()); audioSess('playback'); res(); return;
      }
      const id = uid();
      await putAudio({ id, blob, d: dur });
      urls[id] = URL.createObjectURL(blob); memBlob(id, blob);
      await r.onDone(id, dur, r.title);
      { const rd = recDocs.get(id); if (rd && r.cap) edit('rec', rd, { cap: r.cap }); } // réglages du micro réellement appliqués
      // enregistrement bien rangé : on efface la copie de secours
      try { localStorage.removeItem('recPending'); } catch (e) {}
      setTimeout(() => { for (const x of r.saved) delAudio(x).catch(() => {}); }, 1500);
      keepAwake(awakeWanted()); audioSess('playback'); res();
    };
    if (r.mr.state === 'inactive') r.mr.onstop(); else r.mr.stop();
  });
}

// =====================================================================
// ==========  Données partagées & synchronisation (Supabase)  ==========
// =====================================================================
// Chaque document (note, chant, set, élément de set, enregistrement, note perso) est une ligne
// de la table « docs ». Pour gérer les modifications simultanées (plusieurs appareils, plusieurs
// personnes), chaque champ garde l'heure de sa dernière modification (_ts) : à la fusion, champ
// par champ, la modification la plus récente gagne. La fusion est faite de façon atomique sur le
// serveur (fonction merge_doc) et de la même façon sur chaque appareil.
// Les éléments d'un set et les enregistrements sont des documents séparés : deux personnes qui
// modifient deux chants différents du même set, ou ajoutent chacune un enregistrement, ne se
// gênent pas. Une suppression est une « pierre tombale » (deleted) : le serveur garde le contenu 20 jours
// (corbeille, restaurable avec restore_doc), puis l'efface.
// Sans jeton valide (réseau coupé au moment de le renouveler), la bibliothèque enverrait les demandes SANS compte : le
// serveur répondrait « rien » ou « refusé », et l'app croirait avoir quitté l'équipe ou perdu un droit. On les arrête ici.
const sbFetch = (u, o = {}) => {
  let anon = false; try { const url = String((u && u.url) || u); anon = (!!user || url.includes('/rpc/cas_doc')) && new Headers(o.headers).get('Authorization') === 'Bearer ' + SB_KEY && !url.includes('/auth/v1/'); } catch (e) {}
  return anon ? Promise.reject(new TypeError('Failed to fetch : connexion au compte en attente')) : fetch(u, o);
};
const sb = SB_URL && SB_KEY && window.supabase ? window.supabase.createClient(SB_URL, SB_KEY, { global: { fetch: sbFetch } }) : null;
// Signalement automatique des erreurs de l'app (table app_errors, lisible par l'administrateur seul) :
// 5 au plus par séance, sans doublon ; les coupures réseau et refus de micro, normaux, sont ignorés.
const APP_VER = ((document.querySelector('.ver') || {}).textContent || '').replace(/[·\s]/g, '');
let errSent = 0; const errSeen = new Set();
function reportError(msg, stack) {
  try {
    msg = String(msg || '').slice(0, 1000);
    if (!sb || errSent >= 5 || !msg || errSeen.has(msg) || /ResizeObserver loop|^Script error|NotAllowedError|AbortError|Load failed|Failed to fetch|NetworkError|network|The operation was aborted|play\(\) request/i.test(msg)) return;
    errSeen.add(msg); errSent++;
    sb.from('app_errors').insert({ version: APP_VER, msg, stack: String(stack || '').slice(0, 4000), url: (location.pathname + location.hash).slice(0, 500), ua: navigator.userAgent.slice(0, 400) }).then(() => {}, () => {});
  } catch (e) {}
}
addEventListener('error', e => { if (e.filename && !e.filename.startsWith(location.origin)) return; reportError(e.message, e.error && e.error.stack); });
addEventListener('unhandledrejection', e => { const r = e.reason; reportError(r && (r.message || String(r)), r && r.stack); });
const KIND_STORE = { note: 'notes', song: 'songs', set: 'sets', item: 'items', rec: 'recs', pnote: 'pnotes', rsvp: 'rsvps' };
const META = ['id', 'team', 'ver', 'dirty', 'deleted', 'seq', 'uid', 'base'];
const MEM = { song: songs, set: sets, item: items, rec: recDocs, pnote: pnotes, rsvp: rsvps };
// Le compte est gardé sur l'appareil : reconnu dès l'ouverture, même hors ligne, sans attendre que le réseau renouvelle son
// jeton (il expire au bout d'une heure). Les échanges avec le serveur, eux, commencent quand le jeton est valide (linked).
const AUTH_KEY = 'sb-' + SB_URL.replace(/^https?:\/\/([^./]+).*$/, '$1') + '-auth-token';
const savedUser = () => { try { const s = JSON.parse(localStorage.getItem(AUTH_KEY)); return (s && s.refresh_token && s.user && s.user.id && s.user) || null; } catch (e) { return null; } };
let user = sb && !/[#&]lire=/.test(location.hash) ? savedUser() : null, authFor = null, leaving = false, linkCbs = [];
const linked = () => !!user && authFor === user.id;
const linkWait = (ms = 6000) => linked() || !user || !navigator.onLine ? Promise.resolve(linked()) : new Promise(r => { const t = setTimeout(() => r(false), ms); linkCbs.push(() => { clearTimeout(t); r(true); }); });
let clockOff = 0, syncing = null, syncT, pushT, pushing = null, pushAgain = false;
let lastSync = 0, syncErr = '', audioErr = '';
const now = () => Date.now() + clockOff;
const dataOf = o => { const d = {}; for (const k in o) if (!META.includes(k)) d[k] = o[k]; return d; };
const memOf = (kind, id) => kind === 'note' ? (cur && cur.id === id ? cur : null) : (MEM[kind] && MEM[kind].get(id)) || null;
const recIdsOf = html => { if (!html || !/\brec\b/.test(html)) return []; const t = document.createElement('template'); t.innerHTML = html; return [...t.content.querySelectorAll('.rec')].map(r => r.dataset.id); };
const recMemo = new WeakMap(); // même note, même texte : on ne le relit pas
const recsInNote = n => { let m = recMemo.get(n); if (!m || m.h !== n.html) { m = { h: n.html, ids: recIdsOf(n.html) }; recMemo.set(n, m); } return m.ids; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Contenu d'un document (sans métadonnées ni horodatages)
const fieldsOf = o => { const d = {}; for (const k in o) if (!META.includes(k) && k !== '_ts') d[k] = o[k]; return d; };
// Fusion de texte à trois versions (comme les éditeurs collaboratifs) : on applique au texte local
// les changements faits ailleurs depuis la version commune « base ». Les deux saisies sont gardées.
let dmp = null;
function merge3(base, local, remote) {
  if (local === remote || remote === base) return local;
  if (local === base) return remote;
  if (!window.diff_match_patch) return remote;
  dmp = dmp || new diff_match_patch();
  dmp.Match_Threshold = 0.5; dmp.Match_Distance = 1000; dmp.Patch_DeleteThreshold = 0.5;
  return dmp.patch_apply(dmp.patch_make(base, remote), local)[0];
}
// Fusionne la version du serveur r dans le document local o (qui a des modifications non envoyées).
// Champ par champ : changé d'un seul côté → on garde ce changement ; texte changé des deux côtés →
// fusion caractère par caractère ; autre valeur changée des deux côtés → la plus récente gagne.
// Renvoie true s'il reste des différences locales à envoyer.
// Textes libres fusionnés caractère par caractère ; les champs courts (titre de chant, artiste,
// style, lead…) gardent la valeur la plus récente (fusionner « Pop » et « Gospel » n'aurait pas de sens).
const MERGE_TEXT = { note: ['title', 'html', 'text'], song: ['notes', 'links', 'chordpro'], set: ['notes'], item: ['note', 'chordpro'], pnote: ['text'] };
// Documents d'une note : ajouts et retraits faits de chaque côté sont tous gardés
function mergeDocs(b, l, r) {
  const A = x => Array.isArray(x) ? x.filter(d => d && d.f) : [], by = x => new Map(A(x).map(d => [d.f, d])), B = by(b), L = by(l), R = by(r), out = [];
  for (const [f, d] of R) { const m = L.get(f); if (m) out.push({ ...(same(B.get(f), d) ? m : d), o: m.o || d.o }); else if (!B.has(f)) out.push(d); }
  for (const [f, d] of L) if (!R.has(f) && !B.has(f)) out.push(d);
  return out;
}
function mergeFields(o, r, kind) {
  const base = o.base, ts = { ...(o._ts || {}) }, rts = r._ts || {};
  const keys = new Set([...Object.keys(fieldsOf(o)), ...Object.keys(fieldsOf(r))]);
  let differs = false;
  for (const k of keys) {
    const l = o[k], rv = r[k], b = base ? base[k] : undefined;
    let v;
    if (same(l, rv)) v = l;
    else if (base && same(l, b)) v = rv;
    else if (base && same(rv, b)) v = l;
    else if (base && (MERGE_TEXT[kind] || []).includes(k) && typeof l === 'string' && typeof rv === 'string' && (b == null || typeof b === 'string')) v = merge3(b || '', l, rv);
    else if (kind === 'note' && k === 'docs') v = mergeDocs(b, l, rv);
    else v = (rts[k] || 0) > (ts[k] || 0) ? rv : l;
    if (v !== undefined) o[k] = v; else delete o[k];
    ts[k] = Math.max(ts[k] || 0, rts[k] || 0);
    if (!same(v, rv)) differs = true;
  }
  // Transfert vers une équipe pas encore envoyé : on le garde (et il reste à envoyer)
  if (o.team && o.team !== r.team) differs = true; else o.team = r.team;
  o._ts = ts; o.ver = r.ver; o.uid = r.uid;
  if (differs) o.base = fieldsOf(r); else delete o.base;
  return differs;
}
const errText = e => (e && ((e.name && e.name !== 'Error' ? e.name + ' : ' : '') + (e.message || e.code || ''))) || String(e);

// ---------- Écriture locale ----------
// Les modifications sont enregistrées sur l'appareil après 250 ms (au plus tard 1 s pendant une
// saisie continue), puis envoyées aussitôt.
const pend = new Map(); let pendT, pendSince = 0;
// Suppressions faites ici et pas encore confirmées par le serveur (retirées de la mémoire, gardées sur l'appareil)
const tombs = new Map(); // identifiant → { kind, o }
// =====================================================================
// =====================  Annuler la dernière action  ==================
// =====================================================================
// Chaque modification (chants, sets, chants de set, enregistrements, notes perso) est notée
// avec l'état d'avant. Les modifications d'un même geste sont regroupées ; la frappe dans un
// même champ aussi (une seule annulation pour un mot tapé). Une suppression est annulée en
// recréant une copie (sans les enregistrements audio, qui sont effacés).
const UNDO_KINDS = { song: 'chant', set: 'set', item: 'chant du set', rec: 'enregistrement', pnote: 'note perso' };
let undoStack = [], undoing = false, undoT = 0;
const undoClone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const undoFields = o => { const f = {}; for (const k in o) if (!META.includes(k) && k !== '_ts' && k !== '_by' && k !== 'owner') f[k] = undoClone(o[k]); return f; };
function undoRecord(op, kind, o, fields) {
  if (undoing || !UNDO_KINDS[kind] || !o) return;
  const t = Date.now(), last = undoStack[undoStack.length - 1];
  if (op === 'edit') {
    // frappe continue dans le même champ : on garde la valeur d'origine
    const keys = Object.keys(fields);
    if (last && t - last.t < 1500 && last.ops.length === 1 && last.ops[0].op === 'edit' && last.ops[0].id === o.id && keys.every(k => k in last.ops[0].prev)) { last.t = t; return; }
    const prev = {}; for (const k of keys) prev[k] = undoClone(o[k]);
    pushUndo({ op, kind, id: o.id, prev }, t);
  } else if (op === 'create') pushUndo({ op, kind, id: o.id }, t);
  else pushUndo({ op, kind, id: o.id, team: o.team || null, fields: undoFields(o) }, t);
}
function pushUndo(entry, t) {
  const last = undoStack[undoStack.length - 1];
  // même geste (même tâche ou presque) : même annulation
  if (last && t - last.t < 60 && !(last.ops.length === 1 && last.ops[0].op === 'edit' && entry.op === 'edit' && last.ops[0].id === entry.id)) { last.ops.push(entry); last.t = t; }
  else { undoStack.push({ t, ops: [entry] }); if (undoStack.length > 60) undoStack.shift(); }
  clearTimeout(undoT); undoT = setTimeout(undoUI, 80);
}
const rehIds = new Set();
function undoLabel(g) {
  const lab = x => x.kind === 'pnote' && rehIds.has(x.id) ? 'répétition' : UNDO_KINDS[x.kind];
  const o = g.ops[0], n = lab(o);
  const rm = g.ops.filter(x => x.op === 'remove');
  if (rm.length) { const top = ['set', 'song', 'item', 'rec', 'pnote'].find(k => rm.some(x => x.kind === k)); return 'Suppression (' + lab(rm.find(x => x.kind === top)) + ')'; }
  if (o.op === 'create') return o.kind === 'item' ? 'Ajout au set' : o.kind === 'rec' ? 'Nouvel enregistrement' : 'Création (' + n + ')';
  if (o.op === 'edit' && 'pos' in o.prev) return 'Déplacement';
  const F = { title: 'titre', name: 'nom', key: 'tonalité', struct: 'structure', bpm: 'tempo', notes: 'notes', note: 'note', lead: 'lead', chordpro: 'paroles et accords', tags: 'thèmes', degs: 'degrés', date: 'date', time: 'heure', place: 'lieu', artist: 'artiste', video: 'version YouTube', links: 'liens' };
  const k = Object.keys(o.prev || {})[0];
  return 'Modification' + (F[k] ? ' (' + F[k] + ')' : ' (' + n + ')');
}
function undoLast() {
  const g0 = undoStack[undoStack.length - 1];
  if (!g0) { toast('Rien à annuler.'); undoUI(); return; }
  // annuler la création d'un enregistrement l'efface (son compris) : on demande d'abord
  const recs = g0.ops.filter(x => x.op === 'create' && x.kind === 'rec').map(x => recDocs.get(x.id)).filter(Boolean);
  if (recs.length) {
    ask('Annuler va supprimer ' + (recs.length > 1 ? 'les enregistrements ' : 'l\'enregistrement ') + recs.map(r => '« ' + (clean(r.title || '') || 'Sans titre') + ' »').join(', ') + '. Il restera 20 jours dans la corbeille.', () => { if (undoStack[undoStack.length - 1] === g0) undoApply(); }, recs.length > 1 ? 'Supprimer les enregistrements' : 'Supprimer l\'enregistrement');
    return;
  }
  undoApply();
}
function undoApply() {
  const g = undoStack.pop(); if (!g) return;
  undoing = true;
  const idMap = {};
  try {
    for (const x of g.ops.slice().reverse()) {
      const M = MEM[x.kind];
      if (x.op === 'edit') { const o = M && M.get(idMap[x.id] || x.id); if (o) edit(x.kind, o, undoClone(x.prev)); }
      else if (x.op === 'create') { const o = M && M.get(x.id); if (o) remove(x.kind, o); }
      else if (x.op === 'remove' && x.kind !== 'rec') {
        const f = undoClone(x.fields);
        if (f.setId && idMap[f.setId]) f.setId = idMap[f.setId];
        if (f.songId && idMap[f.songId]) f.songId = idMap[f.songId];
        if (x.kind === 'set') f.shareToken = '';
        const c = create(x.kind, f, x.team); idMap[x.id] = c.id;
        // un chant recréé : les sets qui l'utilisaient pointent vers la copie
        if (x.kind === 'song') for (const it of items.values()) if (it.songId === x.id) edit('item', it, { songId: c.id });
      }
    }
  } finally { undoing = false; }
  // la vue affichée pointait peut-être vers un élément recréé
  for (const t of nav) if (idMap[t.id]) t.id = idMap[t.id];
  for (const t of nav) if (t.item && idMap[t.item]) t.item = idMap[t.item];
  if (typeof rehRefresh === 'function') rehRefresh();
  toast('Annulé : ' + undoLabel(g).toLowerCase() + (g.ops.some(x => x.op === 'remove' && (x.kind === 'set' || x.kind === 'rec')) ? ' (les enregistrements supprimés sont dans la corbeille : Réglages › Corbeille)' : ''));
  try { navigator.vibrate && navigator.vibrate(10); } catch (e) {}
  refreshUI(true); undoUI();
}
function undoUI() {
  const can = undoStack.length > 0;
  document.querySelectorAll('[data-undo]').forEach(b => { b.disabled = !can && !(b.closest('#editor') && noteUndo.length); b.title = can ? 'Annuler : ' + undoLabel(undoStack[undoStack.length - 1]) : 'Rien à annuler'; });
  // petite bulle « Annuler » après un ajout, une suppression ou un déplacement
  const g = undoStack[undoStack.length - 1];
  if (g && Date.now() - g.t < 1000 && g.ops.some(x => x.op !== 'edit' || 'pos' in (x.prev || {}) || 'key' in (x.prev || {}) || 'struct' in (x.prev || {}))) showUndoPill(undoLabel(g));
}
let pillT = 0;
function showUndoPill(label) {
  let p = $('#undopill');
  if (!p) { p = document.createElement('div'); p.id = 'undopill'; p.innerHTML = '<span></span><button type="button">Annuler</button>'; document.body.append(p); p.querySelector('button').onclick = () => { p.classList.remove('on'); undoLast(); }; }
  p.querySelector('span').textContent = label;
  p.classList.add('on'); clearTimeout(pillT); pillT = setTimeout(() => p.classList.remove('on'), 5000);
}
// ---------- Annuler dans une note (texte, mise en forme, structure) ----------
let noteUndo = [], noteSnapT = 0;
function noteSnap() {
  if (!cur) return;
  const h = noteDomHtml(), t = Date.now();
  if (noteUndo.length && (noteUndo[noteUndo.length - 1].h === h || t - noteSnapT < 1200)) { noteSnapT = t; return; }
  noteUndo.push({ h, title: $('#title').value }); if (noteUndo.length > 80) noteUndo.shift();
  noteSnapT = t; undoUI();
}
async function noteUndoLast() {
  const s0 = noteUndo[noteUndo.length - 1]; if (!s0) { toast('Rien à annuler dans cette note.'); return; }
  // des enregistrements disparaîtraient de la note : on demande d'abord
  const keep = new Set((s0.h.match(/data-id="([^"]+)"/g) || []).map(x => x.slice(9, -1)));
  const lost = [...body.querySelectorAll('.rec')].filter(c => !keep.has(c.dataset.id));
  if (lost.length) {
    ask('Annuler va retirer ' + (lost.length > 1 ? 'les enregistrements ' : 'l\'enregistrement ') + lost.map(c => '« ' + (c.dataset.title || 'Sans titre') + ' »').join(', ') + ' de la note.', () => { if (noteUndo[noteUndo.length - 1] === s0) noteUndoApply(); }, lost.length > 1 ? 'Retirer les enregistrements' : 'Retirer l\'enregistrement');
    return;
  }
  noteUndoApply();
}
async function noteUndoApply() {
  const s = noteUndo.pop(); if (!s) return;
  body.innerHTML = s.h; $('#title').value = s.title;
  for (const old of body.querySelectorAll('.rec')) { const c = chip(old.dataset.id, +old.dataset.d || 0, old.dataset.title); old.replaceWith(c); loadAudio(c.dataset.id); }
  noteSnapT = 0; dirty = touched = true; save(); undoUI();
  try { navigator.vibrate && navigator.vibrate(10); } catch (e) {}
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-undo]'); if (!b) return;
  if (b.closest('#editor')) noteUndoLast(); else undoLast();
});
let dataGen = 0; // augmente à chaque modification des données (sert à savoir si une liste a changé)
function storeLocal(kind, o) {
  dataGen++;
  pend.set(kind + ':' + o.id, [kind, o]);
  if (!pendSince) pendSince = Date.now();
  clearTimeout(pendT);
  pendT = setTimeout(flush, Date.now() - pendSince > 1000 ? 0 : 250);
}
let flushWait = 0;
async function flush() {
  clearTimeout(pendT); pendSince = 0;
  if (!pend.size) return;
  const ps = [...pend.values()], by = new Map(); pend.clear();
  for (const [kind, o] of ps) {
    const st = KIND_STORE[kind]; if (!by.has(st)) by.set(st, [[], []]);
    if (o.deleted && !o.ver && !sending.has(o.id)) { by.get(st)[1].push(o.id); tombs.delete(o.id); } // jamais envoyé : rien à propager
    else by.get(st)[0].push(o);
  }
  try { await Promise.all([...by].map(([st, [puts, dels]]) => putMany(st, puts, dels))); flushWait = 0; }
  catch (e) {
    // Écriture impossible (appareil plein…) : tout reste en mémoire, part quand même dans le cloud, et on réessaie
    console.warn('écriture sur l\'appareil', e);
    if (!flushWait && e && e.name === 'QuotaExceededError') toast('Le stockage de cet appareil est plein : libère de la place (Réglages › Données).');
    for (const x of ps) { const k = x[0] + ':' + x[1].id; if (!pend.has(k)) pend.set(k, x); }
    flushWait = Math.min(60000, (flushWait || 2500) * 2); clearTimeout(pendT); pendT = setTimeout(flush, flushWait);
  }
  pushSoon();
}
// Modifie des champs d'un document (chaque champ modifié est horodaté)
function edit(kind, o, fields) {
  undoRecord('edit', kind, o, fields);
  if (!o.dirty && o.ver) o.base = fieldsOf(o); // première modification : on garde la version commune avec le serveur (pour fusionner)
  const t = now(); o._ts = { ...(o._ts || {}) };
  for (const k in fields) { o[k] = fields[k]; o._ts[k] = t; }
  if (o.team && user) { o._by = user.id; o._ts._by = t; }
  o.dirty = true; o.seq = (o.seq || 0) + 1;
  storeLocal(kind, o);
  return o;
}
function create(kind, fields, team = null) {
  const t = now(), o = { id: uid(), ...fields, team: team || null, _ts: {}, ver: 0, dirty: true, seq: 1 };
  for (const k in fields) o._ts[k] = t;
  if (o.team && user) { o._by = user.id; o._ts._by = t; }
  if (MEM[kind]) MEM[kind].set(o.id, o);
  storeLocal(kind, o);
  undoRecord('create', kind, o);
  return o;
}
function remove(kind, o) {
  undoRecord('remove', kind, o);
  o.deleted = true; o.dirty = true; o.seq = (o.seq || 0) + 1;
  if (MEM[kind]) { MEM[kind].delete(o.id); tombs.set(o.id, { kind, o }); }
  if (kind === 'rec') laterDelAudio(o.id); // gardé 20 jours (corbeille), puis effacé
  storeLocal(kind, o);
}
// ---------- Stockage des enregistrements : Cloudflare R2 (10 Go gratuits, écoutes gratuites)
// dès qu'il est configuré ; sinon, et pour les anciens fichiers, le stockage Supabase.
// L'app demande à la fonction « audio-url » un lien temporaire ; les clés R2 restent côté serveur.
let r2State = null, r2Checked = 0;
async function r2Call(body) {
  const { data, error } = await sb.functions.invoke('audio-url', { body });
  if (error) throw error;
  if (data && data.error) throw new Error(data.error);
  return data;
}
async function r2On() {
  if (!sb || !user || !(await linkWait())) return false;
  if (r2State === true || (r2State === false && Date.now() - r2Checked < 10 * 60000)) return r2State;
  let back = 0;
  try { const d = await r2Call({ op: 'status' }); r2State = !!(d && d.enabled); if (d && typeof d.full === 'boolean') setPref('cloudFull-' + user.id, d.full ? '1' : '0'); } catch (e) { r2State = false; back = 9.5 * 60000; } // pas de réponse : on redemande dans 30 s
  r2Checked = Date.now() - back;
  return r2State;
}
function cloudRemove(ids) {
  if (!sb || !user || !ids.length) return;
  sb.storage.from('audio').remove(ids.map(id => user.id + '/' + id)).catch(() => {});
  r2On().then(on => { if (on) for (const id of ids) r2Call({ op: 'delete', id }).catch(() => {}); });
}
async function removeNote(n, recIds) {
  for (const id of recIds) laterDelAudio(id);
  for (const d of docsOf(n)) laterDelAudio(docKey(d));
  remove('note', n);
}
// ---------- Corbeille (20 jours) ----------
// Ce qui est supprimé reste récupérable 20 jours (Réglages › Corbeille). Les fichiers audio
// restent donc sur l'appareil et dans le cloud pendant ce temps ; ensuite ils sont effacés
// (sur le serveur par la purge de la corbeille, ici par cleanAudioLater).
const TRASH_DAYS = 20, DAY = 86400000;
function laterDelAudio(id, cloud) {
  let l = []; try { l = JSON.parse(pref('audioLater', '[]')); } catch (e) {}
  if (!l.some(x => x.id === id)) l.push({ id, at: Date.now(), cloud: !!cloud });
  setPref('audioLater', JSON.stringify(l.slice(-500)));
}
async function cleanAudioLater() {
  let l = []; try { l = JSON.parse(pref('audioLater', '[]')); } catch (e) {}
  if (!l.length) return;
  const used = new Set(recDocs.keys());
  for (const n of await allNotes()) if (!n.deleted) { for (const id of recsInNote(n)) used.add(id); for (const d of docsOf(n)) used.add(docKey(d)); }
  const keep = [];
  for (const x of l) {
    if (used.has(x.id)) continue; // revenu (annulation, corbeille) : on le garde
    if (Date.now() - x.at < TRASH_DAYS * DAY) { keep.push(x); continue; }
    await delAudio(x.id); await del('video', x.id).catch(() => {});
    if (x.cloud) cloudRemove([x.id]);
  }
  setPref('audioLater', JSON.stringify(keep));
}
// Une fois par jour : on vide ce qui est dans la corbeille depuis plus de 20 jours
async function purgeTrash() {
  if (!sb || !linked() || Date.now() - +pref('lastPurge', '0') < DAY) return;
  setPref('lastPurge', String(Date.now()));
  cleanAudioLater().catch(() => {});
  try { if (await r2On()) await r2Call({ op: 'purge' }); } catch (e) { console.warn('corbeille', e); }
}
const TRASH_KIND = { set: 'Set', song: 'Chant', item: 'Chant du set', rec: 'Enregistrement', note: 'Note' };
async function trashSheet() {
  const sh = sheet('<p>Corbeille</p><small>Ce qui a été supprimé reste ici ' + TRASH_DAYS + ' jours, puis est effacé pour de bon. Les responsables d\'équipe voient aussi ce que les membres ont supprimé.</small><div class="trash"><em>Chargement…</em></div><button class="cancel">Fermer</button>');
  const box = sh.querySelector('.trash');
  const draw = async () => {
    const { data, error } = await sb.rpc('trash_list');
    if (error) { html(box, '<em>Corbeille indisponible : ' + esc(errText(error)) + '</em>'); return; }
    const all = data || [], byId = new Map(all.map(x => [x.id, x]));
    // un chant du set ou un enregistrement supprimé avec son set / son chant : on n'affiche que le parent
    const list = all.filter(x => { const p = byId.get((x.data || {}).setId || (x.data || {}).parentId); return !(p && Math.abs(p.at - x.at) < 15000); });
    const name = x => { const d = x.data || {}; return clean(d.name || d.title || (songs.get(d.songId) || {}).title || d.text || '') || 'Sans titre'; };
    html(box, list.length ? list.map(x => {
      const left = Math.max(1, TRASH_DAYS - Math.floor((Date.now() - x.at) / DAY)), d = new Date(x.at);
      const kids = all.filter(y => y !== x && [(y.data || {}).setId, (y.data || {}).parentId].includes(x.id)).length;
      return `<div class="trow"><div><small>${TRASH_KIND[x.kind] || x.kind}${x.team_name ? ' · ' + esc(x.team_name) : ''}</small><b>${esc(name(x))}</b><small>${kids ? kids + ' élément' + (kids > 1 ? 's' : '') + ' avec · ' : ''}supprimé ${x.mine ? 'par toi' : x.by ? 'par ' + esc(x.by) : ''} le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} · encore ${left} j</small></div><button type="button" class="ok rst" data-id="${esc(x.id)}">Restaurer</button></div>`;
    }).join('') : '<em>La corbeille est vide.</em>');
  };
  box.addEventListener('click', async e => {
    const b = e.target.closest('.rst'); if (!b) return;
    b.disabled = true; b.textContent = '…';
    const { data, error } = await sb.rpc('restore_doc', { p_id: b.dataset.id });
    if (error) { toast('Impossible de restaurer : ' + errText(error)); b.disabled = false; b.textContent = 'Restaurer'; return; }
    await sync(); refreshUI(true);
    toast('Restauré' + (data && data.restored > 1 ? ' (' + data.restored + ' éléments)' : '') + ' ✓');
    draw();
  });
  draw();
}

// ---------- Réception d'un document du serveur ----------
// Ancien format (avant la fusion par champ) : on le convertit à la volée.
function normalize(row) {
  const d = { ...(row.data || {}) };
  const ts = d._ts ? { ...d._ts } : {};
  if (!d._ts) for (const k in d) ts[k] = row.updated;
  delete d._ts;
  if (row.kind === 'set' && Array.isArray(d.items)) {
    d.items.forEach((it, i) => {
      if (!it || !it.id || items.has(it.id)) return;
      const t = row.updated, f = { setId: row.id, songId: it.songId, title: it.title || '', key: it.key || null, struct: it.struct || null, lead: it.lead || '', note: it.note || '', pos: i };
      const o = { id: it.id, ...f, team: row.team_id || null, _ts: Object.fromEntries(Object.keys(f).map(k => [k, t])), ver: 0, dirty: true, seq: 1 };
      items.set(o.id, o); storeLocal('item', o);
      for (const r of it.recs || []) legacyRec(r, it.id, row);
    });
  }
  if (row.kind === 'song' && Array.isArray(d.recs)) for (const r of d.recs) legacyRec(r, row.id, row);
  if (row.kind === 'set') delete d.items;
  if (row.kind === 'song') delete d.recs;
  return { ...d, id: row.id, team: row.team_id || null, ver: row.updated, deleted: !!row.deleted, uid: row.user_id, _ts: ts };
}
function legacyRec(r, parentId, row) {
  if (!r || !r.id || recDocs.has(r.id)) return;
  const t = row.updated, f = { parentId, title: r.title || '', d: r.d || 0, owner: row.user_id, at: t };
  const o = { id: r.id, ...f, team: row.team_id || null, _ts: Object.fromEntries(Object.keys(f).map(k => [k, t])), ver: 0, dirty: true, seq: 1 };
  recDocs.set(o.id, o); storeLocal('rec', o);
}
const changedKinds = new Set(); let refreshT;
// Documents en cours d'envoi : les versions reçues pendant l'envoi sont mises en attente et
// appliquées après la réponse du serveur (sinon notre propre envoi, revenu par le temps réel
// avant la confirmation, serait pris pour une modification d'ailleurs et fusionné deux fois).
const sending = new Map();
// « lot » (facultatif) : les écritures sur l'appareil sont regroupées, une seule par type et par page reçue
async function applyRow(row, lot) {
  const kind = row.kind, st = KIND_STORE[kind]; if (!st || !row.id) return false;
  if (kind === 'note') noteGen++; // une autre fenêtre de l'app a pu l'écrire : on relira
  if (sending.has(row.id)) { sending.get(row.id).push(row); return false; }
  // Mot en cours de composition (clavier de téléphone) : on applique après sa validation
  if (composing) { deferred.push(row); return false; }
  // Tout est en mémoire sauf les notes (lues sur l'appareil) et ce qui vient d'être supprimé ici
  let o = memOf(kind, row.id) || (kind === 'note' ? await get(st, row.id) : (tombs.get(row.id) || {}).o);
  if (o && o.ver >= row.updated && !(row.deleted && !o.deleted)) return false; // déjà à jour
  if (row.deleted ? !o : o && o.deleted && o.dirty) return false; // supprimé ailleurs et jamais eu ici, ou supprimé ici (la suppression va partir)
  dataGen++;
  const r = normalize(row);
  if (r.deleted) {
    for (const id of kind === 'rec' ? [o.id] : kind === 'note' ? [...recIdsOf(o.html), ...docsOf(o).map(docKey)] : []) laterDelAudio(id);
    if (MEM[kind]) MEM[kind].delete(row.id);
    tombs.delete(row.id); pend.delete(kind + ':' + row.id);
    if (lot && MEM[kind]) lot.of(st).del.add(row.id); else await del(st, row.id);
    if (kind === 'note' && cur && cur.id === row.id) { cur = null; showList(); toast('Cette note a été supprimée sur un autre appareil.'); }
    changedKinds.add(kind); clearTimeout(refreshT); refreshT = setTimeout(refreshUI, 30);
    return true;
  }
  // Note ouverte : on prend d'abord en compte ce qui vient d'être tapé (pas encore enregistré)
  if (kind === 'note' && cur && cur.id === row.id) { captureNote(); o = cur; }
  else if (o && MEM[kind] && MEM[kind].get(row.id)) o = MEM[kind].get(row.id);
  let n;
  if (!o || !o.dirty) {
    n = { ...r, dirty: false, seq: o ? o.seq || 0 : 0 };
    if (o) { for (const k of Object.keys(o)) if (!(k in n)) delete o[k]; Object.assign(o, n); n = o; }
  } else {
    n = o;
    n.dirty = mergeFields(n, r, kind);
    if (n.dirty) pushSoon(50);
  }
  if (MEM[kind] && !MEM[kind].has(row.id)) MEM[kind].set(row.id, n);
  // Mise à jour de l'éditeur tout de suite, sans attente depuis la capture de la frappe :
  // sinon une touche tapée pendant l'attente serait effacée par la mise à jour.
  if (kind === 'note' && docsOf(n).length) noteDocsSoon();
  if (kind === 'note' && cur === n) { refreshNoteEditor(); drawNoteDocs(); }
  if (lot && MEM[kind]) lot.of(st).put.add(n); else await put(st, n);
  if (kind === 'rec' || (kind === 'pnote' && n.type === 'aud') || (kind === 'note' && recIdsOf(n.html).length)) audioSoon();
  changedKinds.add(kind);
  clearTimeout(refreshT); refreshT = setTimeout(refreshUI, 30);
  return true;
}
// Une page de documents reçus : appliqués un par un en mémoire, écrits sur l'appareil en une fois.
// Les notes sont écrites aussitôt (elles ne sont pas gardées en mémoire).
async function applyRows(rows) {
  const by = new Map(), lot = { of: st => { if (!by.has(st)) by.set(st, { put: new Set(), del: new Set() }); return by.get(st); } };
  try { for (const row of rows) await applyRow(row, lot); }
  finally {
    for (const [st, l] of by) {
      const M = MEM[Object.keys(KIND_STORE).find(k => KIND_STORE[k] === st)];
      await putMany(st, [...l.put].filter(o => M.get(o.id) === o), [...l.del].filter(id => !M.has(id) && !tombs.has(id)));
    }
  }
}
// Note ouverte modifiée ailleurs (et pas en cours d'écriture ici) : on met à jour sans fermer
// Saisie en cours de composition (clavier Android, suggestions, accents) : on attend la fin du mot
let composing = false, pendingRefresh = false, deferred = [];
document.addEventListener('compositionstart', () => { composing = true; });
document.addEventListener('compositionend', () => {
  composing = false;
  // Après l'événement « input » du mot validé (qui met à jour le document), on applique ce qui a été reçu
  setTimeout(async () => {
    const q = deferred; deferred = [];
    for (const r of q) await applyRow(r);
    if (pendingRefresh) { pendingRefresh = false; refreshNoteEditor(); refreshUI(true); }
  }, 0);
});
function refreshNoteEditor() {
  if (!cur || $('#editor').classList.contains('hidden')) return;
  if (composing) { pendingRefresh = true; return; }
  setV('#title', cur.title || '');
  if (noteDomHtml() !== (cur.html || '')) {
    const focused = document.activeElement === body || body.contains(document.activeElement);
    const sel = getSelection();
    let off = null;
    if (focused && sel.rangeCount && body.contains(sel.anchorNode)) { const r = document.createRange(); r.setStart(body, 0); r.setEnd(sel.anchorNode, sel.anchorOffset); off = r.toString().length; }
    const oldText = body.textContent;
    const playingId = playing && playing.chip.isConnected ? playing.chip.dataset.id : null;
    body.innerHTML = cur.html || '';
    for (const old of body.querySelectorAll('.rec')) {
      if (old.dataset.id === playingId) { old.replaceWith(playing.chip); continue; }
      const c = chip(old.dataset.id, +old.dataset.d || 0, old.dataset.title); old.replaceWith(c); loadAudio(c.dataset.id);
    }
    if (off != null) {
      // Le curseur reste au même endroit du texte, décalé si du texte a été ajouté avant lui
      dmp = dmp || (window.diff_match_patch ? new diff_match_patch() : null);
      const pos = dmp ? dmp.diff_xIndex(dmp.diff_main(oldText, body.textContent), off) : off;
      placeCaretAt(pos);
    }
  }
  $('#date').textContent = dfmt(cur.edited || Date.now());
}
function placeCaretAt(pos) {
  const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let n, left = pos;
  while ((n = w.nextNode())) {
    if (n.parentNode.closest && n.parentNode.closest('.rec')) { left -= n.data.length; if (left < 0) left = 0; continue; }
    if (left <= n.data.length) { caretAt(n, left); return; }
    left -= n.data.length;
  }
  const r = document.createRange(); r.selectNodeContents(body); r.collapse(false);
  getSelection().removeAllRanges(); getSelection().addRange(r); range = r.cloneRange();
}

// ---------- Envoi ----------
function pushSoon(ms = 120) { if (!sb || !linked()) return; clearTimeout(pushT); pushT = setTimeout(push, ms); }
function push() {
  if (!sb || !linked() || !navigator.onLine) return Promise.resolve();
  if (pushing) { pushAgain = true; return pushing; }
  pushing = (async () => {
    await flush();
    const todo = [];
    for (const kind of Object.keys(KIND_STORE)) for (const o of kind === 'note' ? await allNotes() : MEM[kind].values()) if (o.dirty) todo.push([kind, memOf(kind, o.id) || o]);
    for (const { kind, o } of tombs.values()) todo.push([kind, o]);
    // nombre d'audios à envoyer (affiché : « envoi des enregistrements 3/12 »)
    { let n = 0; for (const [kind, o] of todo) if (kind === 'rec' && !o.deleted && o.owner === user.id) { const a = await getAudio(o.id); if (a && !a.up) n++; } upProg.n = n; upProg.done = 0; syncUI(); }
    // envoi en parallèle (6 à la fois) : un gros import (des centaines de chants) part bien plus vite
    let next = 0;
    let firstErr = null;
    const worker = async () => { while (next < todo.length && !firstErr) { const [kind, o] = todo[next++]; try { await sendOne(kind, o); } catch (e) { firstErr = firstErr || e; } } };
    await Promise.all(Array.from({ length: Math.min(6, todo.length) }, worker));
    if (firstErr) throw firstErr;
    lastSync = Date.now(); syncErr = '';
  })().catch(e => { syncErr = errText(e); console.warn('envoi', e); })
    .finally(() => { pushing = null; upProg.n = upProg.done = 0; syncUI(); if (pushAgain) { pushAgain = false; pushSoon(); } });
  syncUI();
  return pushing;
}
async function sendOne(kind, o) {
    {
      // Le serveur n'accepte l'envoi que s'il part de sa dernière version ; sinon on fusionne
      // avec sa version actuelle et on renvoie (quelques essais au plus).
      for (let attempt = 0; attempt < 6 && o.dirty; attempt++) {
        if (kind === 'note' && cur === o) captureNote();
        if (kind === 'rec' && !o.owner) edit('rec', o, { owner: user.id });
        await uploadAudio(kind, o);
        const seq = o.seq, gone = !!o.deleted;
        const t0 = Date.now();
        sending.set(o.id, []);
        let res, error;
        try { ({ data: res, error } = await sb.rpc('cas_doc', { p_id: o.id, p_kind: kind, p_team: o.team || null, p_data: dataOf(o), p_expect: o.ver || 0, p_deleted: !!o.deleted })); }
        catch (e) { error = e; }
        const queued = sending.get(o.id) || []; sending.delete(o.id);
        const replay = async () => { for (const q of queued) await applyRow(q); };
        if (error) {
          await replay();
          // Refus (droits) : on abandonne la modification locale et on reprend la version du serveur
          if (linked() && /row-level security|permission|42501|23505|duplicate key/i.test(error.message + ' ' + error.code) && !/denied for function/i.test(error.message || '')) { await discard(kind, o); break; }
          throw error;
        }
        const row = res.row;
        // Décalage d'horloge de cet appareil (pour horodater les champs à l'heure du serveur)
        const off = row.updated - Math.round((t0 + Date.now()) / 2);
        if (Math.abs(off - clockOff) > 1500) clockOff = off;
        if (res.ok) {
          if (gone || row.deleted) { if (MEM[kind] && MEM[kind].delete(o.id)) dataGen++; tombs.delete(o.id); await del(KIND_STORE[kind], o.id); o.dirty = false; break; }
          o.ver = row.updated; o.uid = row.user_id;
          if (o.seq === seq) { o.dirty = false; delete o.base; } else o.base = fieldsOf(normalize(row)); // modifié (ou supprimé) pendant l'envoi : on renvoie
          await put(KIND_STORE[kind], o);
        } else {
          await applyRow(row); // conflit : fusion avec la version du serveur, puis nouvel essai
        }
        await replay();
      }
    }
}
async function discard(kind, o) {
  toast('Modification refusée : seuls les responsables de l\'équipe peuvent modifier cet élément.');
  o.dirty = false; o.ver = 0;
  const { data } = await sb.from('docs').select('id,kind,team_id,user_id,data,updated,deleted').eq('id', o.id).maybeSingle();
  if (data) await applyRow(data);
  else { if (MEM[kind] && MEM[kind].delete(o.id)) dataGen++; await del(KIND_STORE[kind], o.id); refreshUI(); }
  tombs.delete(o.id);
}
const upProg = { n: 0, done: 0 };
async function uploadAudio(kind, o) {
  const ids = o.deleted ? [] : kind === 'note' ? recIdsOf(o.html) : kind === 'rec' && o.owner === user.id ? [o.id] : [];
  for (const id of ids) {
    try {
      const a = await getAudio(id);
      if (!a || a.up || (await r2On(), !cloudOk(id))) continue;
      if (!upProg.n) { upProg.n = 1; upProg.done = 0; } syncUI();
      if (await r2On()) {
        const { url } = await r2Call({ op: 'put', id, size: a.blob.size });
        const r = await fetch(url, { method: 'PUT', body: a.blob, headers: { 'Content-Type': baseType(a.blob.type) } });
        if (!r.ok) throw new Error('Envoi vers Cloudflare : erreur ' + r.status);
      } else {
        const { error } = await sb.storage.from('audio').upload(user.id + '/' + id, a.blob, { upsert: true, contentType: baseType(a.blob.type) });
        if (error) throw error;
      }
      await putAudio({ ...a, up: true }); markCloud(id);
    } catch (e) { if (isQuota(e)) { quotaKeep(id); continue; } audioErr = errText(e); console.warn('audio', id, e); }
    finally { if (upProg.n) { upProg.done++; if (upProg.done >= upProg.n) upProg.n = upProg.done = 0; syncUI(); } }
  }
}

// ---------- Réception (rattrapage) ----------
// Au démarrage, au retour dans l'app et régulièrement : on récupère seulement ce qui a changé
// depuis la dernière fois. Le reste du temps, le temps réel apporte les modifications.
const DOC_COLS = 'id,kind,team_id,user_id,data,updated,deleted';
async function pullPages(since, filter, onPage) {
  let last = 0;
  const ask = t => { const p = (async () => { const { data, error } = await filter(sb.from('docs').select(DOC_COLS).gte('updated', t)).order('updated').limit(500); if (error) throw error; return data; })(); p.catch(() => {}); return p; };
  let next = ask(since);
  for (let guard = 0; guard < 100; guard++) {
    const data = await next, end = data.length ? data[data.length - 1].updated : 0;
    if (data.length === 500) next = ask(since = end > since ? end : since + 1); // la page suivante arrive pendant qu'on range celle-ci
    await applyRows(data);
    if (data.length) { last = end; if (onPage) onPage(last); }
    if (data.length < 500) break;
  }
  return last;
}
// Documents précis, demandés par leur identifiant (3 demandes à la fois)
async function pullIds(ids) {
  const parts = []; for (let i = 0; i < ids.length; i += 100) parts.push(ids.slice(i, i + 100));
  let k = 0;
  await Promise.all(Array.from({ length: Math.min(3, parts.length) }, async () => {
    while (k < parts.length) { const { data, error } = await sb.from('docs').select(DOC_COLS).in('id', parts[k++]); if (error) throw error; await applyRows(data); }
  }));
}
// Contrôle léger (à l'ouverture, puis toutes les 30 min) : pour chaque type, le serveur donne le nombre de
// documents et une empreinte de leurs dates (quelques octets). C'est pareil ici → rien à télécharger.
// Sinon on demande la liste « identifiant : date » des types qui diffèrent, puis seulement les documents
// manquants, anciens ou supprimés. Avant (jusqu'à la v202), toute la base était retéléchargée à chaque ouverture.
// Réponse : true = à jour · false = presque tout manque (appareil neuf) · null = contrôle indisponible.
const SUM_MOD = 1000000007; let checkedAt = 0;
async function localVers() { // type → identifiant → version du serveur connue ici
  const out = {};
  for (const kind of Object.keys(KIND_STORE)) { const m = out[kind] = new Map(); for (const o of kind === 'note' ? await allNotes() : MEM[kind].values()) if (o.ver) m.set(o.id, o.ver); }
  for (const { kind, o } of tombs.values()) if (o.ver) out[kind].set(o.id, o.ver); // suppression pas encore envoyée
  return out;
}
const sumVers = l => { const out = {}; for (const kind in l) { let n = 0; for (const v of l[kind].values()) n += v % SUM_MOD; out[kind] = [l[kind].size, n]; } return out; };
async function checkDocs(key) {
  const d = await sb.rpc('docs_digest'); if (!d || d.error || !d.data || !d.data.k) return null;
  const srv = d.data.k, loc = await localVers(), sum = sumVers(loc), skip = 'pullSkip:' + user.id;
  const diff = Object.keys(KIND_STORE).filter(k => String(srv[k] || [0, 0]) !== String(sum[k]));
  const done = () => { checkedAt = Date.now(); if (d.data.u > +pref(key, 0)) setPref(key, d.data.u); return true; };
  if (!diff.length || pref(skip, '') === JSON.stringify([srv, sum])) return done(); // identique (ou écart déjà vérifié, ex. document disparu du serveur)
  const nSrv = Object.values(srv).reduce((n, x) => n + x[0], 0), nLoc = Object.values(sum).reduce((n, x) => n + x[0], 0);
  if (nSrv - nLoc > 300 && nLoc < nSrv * .4) return false;
  const m = await sb.rpc('docs_manifest', { p_kinds: diff }); if (!m || m.error || !m.data) return null;
  const need = [];
  for (const k of diff) { const s = m.data[k] || {}; for (const id in s) if (loc[k].get(id) !== s[id]) need.push(id); for (const id of loc[k].keys()) if (!(id in s)) need.push(id); }
  await pullIds(need);
  const sum2 = sumVers(await localVers());
  setPref(skip, diff.some(k => String(srv[k] || [0, 0]) !== String(sum2[k])) ? JSON.stringify([srv, sum2]) : '');
  return done();
}
async function pull(full) {
  const key = 'pull:' + user.id, since = +pref(key, 0);
  if (since || !full) await pullPages(since, q => q, t => setPref(key, t));
  if (!full && Date.now() - checkedAt < 30 * 60000) return;
  const ok = await checkDocs(key).catch(e => { console.warn('contrôle', e); return null; });
  if (ok || (ok === null && !full)) return;
  // Appareil neuf (ou vidé) : d'abord les notes, sets, enregistrements… (quelques centaines), ENSUITE le
  // répertoire de chants (plusieurs milliers) : sinon les notes n'arrivaient qu'après tous les chants.
  const live1 = q => ok === false ? q.eq('deleted', false) : q; // sans les documents supprimés
  const a = await pullPages(0, q => live1(q).neq('kind', 'song'));
  changedKinds.add('note'); refreshUI(); // les notes s'affichent sans attendre les chants
  const b = await pullPages(0, q => live1(q).eq('kind', 'song'));
  const m = a && b ? Math.min(a, b) : a || b; // la suite reprendra à partir de là
  if (m) setPref(key, m);
  if (ok === false) await checkDocs(key).catch(() => {}); // contrôle final
}
// Audios introuvables dans le cloud : prochains essais espacés (1 min, 2, 4… jusqu'à 6 h), gardés
// d'un lancement de l'app à l'autre pour ne pas redemander le même fichier en boucle.
const audioFail = (() => { try { return new Map(Object.entries(JSON.parse(pref('audioFail', '{}')))); } catch (e) { return new Map(); } })(); let audioT;
const audioFailSave = () => { const o = {}; for (const [k, v] of audioFail) if (Date.now() - v.t < 7 * 864e5) o[k] = v; setPref('audioFail', JSON.stringify(o)); };
const audioWait = n => Math.min(6 * 3600000, 60000 * 2 ** (n - 1));
// L'appareil qui a enregistré signale que l'audio est dans le cloud (les autres le téléchargent alors)
function markCloud(id) { const r = recDocs.get(id); if (r && !r.cloud && !r.deleted && (!r.owner || (user && r.owner === user.id))) sysEdit('rec', r, { cloud: 1 }); audioFail.delete(id); }
// Un enregistrement reçu en temps réel : on télécharge son audio aussitôt
function audioSoon() { if (!sb || !linked()) return; clearTimeout(audioT); audioT = setTimeout(() => fetchMissingAudio().then(() => audioMix()).catch(() => {}), 300); }
// Télécharge un enregistrement sur cet appareil (Cloudflare d'abord, sinon l'ancien stockage Supabase)
async function fetchAudioFile(id, owner) {
  if (await getAudio(id)) return true;
  if (!(await linkWait())) throw new Error('pas de connexion');
  { const ev = evicted(); if (ev.delete(id)) setEvicted(ev); } // écouté : il redevient un audio gardé
  let data = null;
  if (await r2On()) {
    try { const { url } = await r2Call({ op: 'get', id, owner }); const r = await fetch(url); if (r.ok) data = await r.blob(); } catch (e) {}
  }
  if (!data) { const res = await sb.storage.from('audio').download(owner + '/' + id); if (res.error) throw res.error; data = res.data; }
  if (!data) return false;
  await putAudio({ id, blob: new Blob([await data.arrayBuffer()], { type: baseType(data.type) }), d: 0, up: true });
  audioFail.delete(id);
  if (document.querySelector(`.rec[data-id="${CSS.escape(id)}"]`)) loadAudio(id);
  return true;
}
// ---------- Transfert des anciens enregistrements (stockage Supabase → Cloudflare R2) ----------
// Pour chacun de MES fichiers encore chez Supabase : copie vers Cloudflare, vérification (on le
// relit et on compare la taille), puis seulement on retire la copie Supabase. Une fois par jour
// tant qu'il en reste ; sans risque si c'est interrompu (on reprend au même point).
async function migrateToR2(force) {
  if (!sb || !linked() || !navigator.onLine || !(await r2On())) return null;
  if (!force && Date.now() - +pref('r2migr-' + user.id, '0') < 86400000) return null;
  const { data: files, error } = await sb.storage.from('audio').list(user.id, { limit: 1000 });
  if (error) return null;
  let moved = 0, failed = 0, bytes = 0;
  for (const f of files || []) {
    if (!f.name || f.name.startsWith('.')) continue;
    try {
      const dl = await sb.storage.from('audio').download(user.id + '/' + f.name);
      if (dl.error || !dl.data) throw dl.error || new Error('lecture');
      const blob = dl.data, type = baseType(blob.type || 'audio/mp4');
      const { url } = await r2Call({ op: 'put', id: f.name, size: blob.size });
      const put = await fetch(url, { method: 'PUT', body: blob, headers: { 'Content-Type': type } });
      if (!put.ok) throw new Error('Cloudflare ' + put.status);
      const { url: gu } = await r2Call({ op: 'get', id: f.name, owner: user.id });
      const back = await fetch(gu); const n = back.ok ? (await back.blob()).size : -1;
      if (n !== blob.size) throw new Error('vérification : tailles différentes');
      const rm = await sb.storage.from('audio').remove([user.id + '/' + f.name]);
      if (rm.error) throw rm.error;
      moved++; bytes += blob.size;
    } catch (e) { failed++; console.warn('transfert audio', f.name, e); }
  }
  if (!failed) setPref('r2migr-' + user.id, String(Date.now()));
  if (moved) toast(moved + ' enregistrement' + (moved > 1 ? 's' : '') + ' transféré' + (moved > 1 ? 's' : '') + ' vers Cloudflare (' + (bytes / 1048576).toFixed(1).replace('.', ',') + ' Mo)' + (failed ? ' · ' + failed + ' à réessayer' : ''));
  return { moved, failed, bytes };
}
// ---------- Audios : cloud ou appareil (mode mixte) ----------
// Selon le compte (décidé côté serveur) : soit tous les audios restent dans le cloud, soit mode mixte :
// les audios récents (3 mois), officiels et des prochains sets sont dans le cloud ; les plus anciens peuvent
// rester sur un seul appareil (« loc ») et repasser par le cloud le temps d'une copie (« Faire venir »).
// Infos rangées sur l'enregistrement, ou dans un petit document perso (« au-<id> ») pour ceux des notes :
//   keep : 'cloud' | 'dev' (choix), loc : { id, name, at }, tmp : copie temporaire dans le cloud, w_<appareil> : demandes
const MIX_DAYS = 90;
const mixOn = () => !!user && pref('cloudFull-' + user.id, '1') === '0'; // réponse inconnue : tout reste dans le cloud
const aMeta = id => recDocs.get(id) || pnotes.get('au-' + id) || null;
function aEdit(id, f) {
  const r = recDocs.get(id); if (r) { sysEdit('rec', r, f); return; }
  let o = pnotes.get('au-' + id);
  if (!o) { o = { id: 'au-' + id, type: 'aud', parentId: null, team: null, _ts: {}, ver: 0, seq: 0 }; pnotes.set(o.id, o); }
  sysEdit('pnote', o, f);
}
const cloudOk = id => { if (!mixOn()) return true; const m = aMeta(id); return m ? !(m.loc || m.keep === 'dev') : pref('audDevOnly', '0') !== '1'; };
const aWants = m => Object.keys(m).filter(k => k.startsWith('w_') && m[k] && k !== 'w_' + myDev);
// Audios à garder dans le cloud quoi qu'il arrive : versions officielles et sets à venir
function cloudUseful() {
  const s = new Set(), t = todayISO();
  for (const r of recDocs.values()) if (r.official) s.add(r.id);
  for (const x of sets.values()) if (!x.deleted && !x.template && x.date && x.date >= t) { for (const r of setAudioList(x)) s.add(r.id); for (const it of itemsOf(x.id)) { const o = officialOf(it.songId); if (o) s.add(o.id); } }
  return s;
}
// L'appareil peut-il garder un audio pour de bon ? (sinon le navigateur peut effacer les données de l'app)
async function durable() {
  try { if (installed()) { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return true; } return !!(navigator.storage && navigator.storage.persist && await navigator.storage.persist()); } catch (e) { return false; }
}
// Limite de place par compte (mode mixte) : au-delà, l'audio reste sur l'appareil (« quota ») et
// repart tout seul dans le cloud dès qu'il y a de nouveau de la place (vérifié au plus toutes les 6 h).
const isQuota = e => String((e && e.message) || '') === 'quota';
const quotaFull = () => !!user && Date.now() - +pref('quotaAt-' + user.id, '0') < 6 * 3600000;
const quotaClear = () => { try { localStorage.removeItem('quotaAt-' + user.id); } catch (e) {} };
function quotaKeep(id) {
  aEdit(id, { loc: { id: myDev, name: devName(), at: Date.now() }, quota: 1, tmp: 0, cloud: 0 }); pushSoon(200);
  setPref('quotaAt-' + user.id, String(Date.now()));
  if (Date.now() - +pref('quotaSay', '0') < DAY) return;
  setPref('quotaSay', String(Date.now()));
  actionToast('Ton espace cloud est plein : les nouveaux audios restent sur cet appareil.', 'Voir', () => mixSheet(), 12000);
  durable().catch(() => {}); // demande au navigateur de ne pas effacer les audios
}
// Demander (ou annuler) la venue d'un audio sur cet appareil
async function audioWant(id, on) {
  const r = recDocs.get(id), k = 'w_' + myDev;
  if (r && (r.owner || r.uid) !== user.id) { const { data, error } = await sb.rpc('audio_want', { p_id: id, p_dev: myDev, p_on: !!on }); if (error || !data) throw error || new Error('refusé'); }
  else { aEdit(id, { [k]: on ? Date.now() : 0 }); pushSoon(100); }
}
// Anciens audios qui peuvent quitter le cloud et rester sur cet appareil : [{ id, title, at, size }]
async function mixOld(recent) {
  if (!mixOn()) return [];
  const mine = await myAudioIds(), keep = cloudUseful(), lim = Date.now() - MIX_DAYS * DAY, inNote = new Map(), out = [];
  for (const n of await allNotes()) if (!n.deleted) for (const id of recsInNote(n)) inNote.set(id, n);
  for (const a of await all('audio')) {
    if (!a.up || a.backup || a.prog || !a.blob || !mine.has(a.id) || keep.has(a.id)) continue;
    const m = aMeta(a.id), r = recDocs.get(a.id), n = inNote.get(a.id); if (m && (m.loc || m.keep === 'cloud')) continue;
    const at = Math.max((r && r.at) || 0, (n && (n.edited || n.created)) || 0); if (!recent && (!at || at > lim)) continue;
    out.push({ id: a.id, old: !!at && at <= lim, title: (r && r.title) || (n && 'Note : ' + (clean(n.title || '') || 'sans titre')) || 'Audio', at: at || Date.now(), size: a.blob.size });
  }
  return out.sort((a, b) => a.at - b.at);
}
// Un audio quitte le cloud : on vérifie d'abord que la copie de cet appareil est lisible et complète.
// « tmp » reste posé tant que le fichier n'est pas effacé du cloud : si c'est interrompu, audioMix termine.
async function audioToDevice(id, choice) {
  if (!mixOn() || !navigator.onLine || !(await r2On()) || !(await durable())) return false;
  const a = await getAudio(id); if (!a || !a.blob || !a.blob.size) return false;
  try { if ((await a.blob.arrayBuffer()).byteLength !== a.blob.size) return false; } catch (e) { return false; }
  if (a.up) { const { size } = await r2Call({ op: 'size', id }); if (size !== a.blob.size && size !== 0) return false; }
  await putAudio({ ...a, up: false });
  aEdit(id, { ...(choice ? { keep: 'dev' } : {}), loc: { id: myDev, name: devName(), at: Date.now() }, tmp: Date.now(), cloud: 0, quota: 0 });
  quotaClear(); await push();
  await audioMix(); return true;
}
// Un audio revient dans le cloud (choix, set à venir, version officielle…) : envoyé par uploadPendingAudio
async function audioToCloud(id, choice) {
  const a = await getAudio(id);
  if (a) await putAudio({ ...a, up: false });
  aEdit(id, { ...(choice ? { keep: 'cloud' } : {}), ...(a ? { loc: null, tmp: 0, quota: 0 } : {}) });
  pushSoon(100); return !!a;
}
let mixBusy = false;
async function audioMix() {
  if (!sb || !linked() || mixBusy || !navigator.onLine || !(await r2On())) return;
  mixBusy = true;
  try {
    const useful = cloudUseful(), mine = await myAudioIds();
    for (const id of mine) {
      let m = aMeta(id); if (m ? !(m.loc || m.keep === 'dev' || m.tmp) : cloudOk(id)) continue;
      const a = await getAudio(id); if (!a || !a.blob) continue; // l'appareil qui a l'audio s'en occupe
      if (!m || (m.keep === 'dev' && !m.loc && !a.up)) { if (!mixOn() || a.up) continue; aEdit(id, { keep: 'dev', loc: { id: myDev, name: devName(), at: Date.now() } }); m = aMeta(id); }
      if (!m.loc) continue;
      if (!mixOn() || (m.keep !== 'dev' && (m.keep === 'cloud' || useful.has(id) || (m.quota && Date.now() - m.loc.at < MIX_DAYS * DAY)))) {
        if (!mixOn() || !m.quota) { await audioToCloud(id); continue; }
        if (!quotaFull()) { // refusé faute de place : on redemande, et on n'y touche que si c'est accepté
          let url = ''; try { ({ url } = await r2Call({ op: 'put', id, size: a.blob.size })); } catch (e) { if (!isQuota(e)) throw e; setPref('quotaAt-' + user.id, String(Date.now())); }
          if (url) { await audioToCloud(id); continue; }
        }
      }
      if (m.loc.id !== myDev) continue; // copie de passage : c'est l'appareil d'origine qui répond aux demandes
      if (m['w_' + myDev]) aEdit(id, { ['w_' + myDev]: 0 });
      const w = aWants(m);
      if (w.length && !(m.tmp && m.cloud)) {
        const { url } = await r2Call({ op: 'put', id, why: 'tmp' });
        const r = await fetch(url, { method: 'PUT', body: a.blob, headers: { 'Content-Type': baseType(a.blob.type) } });
        if (r.ok) aEdit(id, { cloud: 1, tmp: Date.now() });
      } else if (m.tmp && (!w.length || Date.now() - m.tmp > 7 * DAY)) {
        const d = await r2Call({ op: 'delete', id });
        if (d && d.ok) aEdit(id, { cloud: 0, tmp: 0, ...Object.fromEntries(w.map(k => [k, 0])) });
      }
    }
    pushSoon(100);
  } finally { mixBusy = false; }
}
// Une fois par jour : on libère le cloud (si c'est accepté), sinon on propose, au plus une fois par semaine
async function mixDaily() {
  if (!mixOn() || Date.now() - +pref('mixDay', '0') < DAY) return;
  setPref('mixDay', String(Date.now()));
  const l = await mixOld(); if (!l.length) { setPref('mixDay', String(Date.now() - DAY + 3600000)); return; } // rien pour l'instant : on regarde de nouveau dans 1 h
  if (pref('mixAuto', '0') === '1') { for (const x of l) await audioToDevice(x.id).catch(() => false); return; }
  if (Date.now() - +pref('mixAsk', '0') < 7 * DAY) return;
  setPref('mixAsk', String(Date.now()));
  actionToast(l.length + ' ancien' + (l.length > 1 ? 's' : '') + ' audio' + (l.length > 1 ? 's' : '') + ' à garder seulement sur cet appareil ?', 'Voir', () => mixSheet(), 12000);
}
// « Ton cloud : 120 Mo / 200 Mo »
async function quotaBar(box) {
  try {
    const u = await r2Call({ op: 'mine' }); if (!u || !u.limit) return;
    const p = Math.min(100, u.used / u.limit * 100);
    html(box, `<div class="urow"><b>Ton espace cloud</b><span>${moFmt(u.used)} / ${Math.round(u.limit / 1048576)} Mo</span></div><span class="ubar${p > 90 ? ' red' : p > 70 ? ' warn' : ''}"><i style="width:${Math.max(p, 1.5)}%"></i></span>${p > 70 ? '<small class="rqh">Quand il est plein, les nouveaux audios restent sur l\'appareil. Pour faire de la place : garde des audios seulement sur cet appareil, ou supprimes-en (la place revient après les 20 jours de corbeille).</small>' : ''}`);
  } catch (e) {}
}
async function mixSheet() {
  const full = quotaFull(), l = await mixOld(full), dev = devName(), sh = sheet(`<p>Anciens audios</p><small class="calsum">Pour ne pas remplir le cloud partagé, les audios de plus de 3 mois restent sur un seul appareil. Tes autres appareils et ton équipe peuvent toujours les demander (« Faire venir »). Les versions officielles et les audios des prochains sets restent dans le cloud.</small><div class="mixq"></div>
    ${l.length ? `<div class="rhpick mixl">${l.map(x => `<label><input type="checkbox"${x.old ? ' checked' : ''} value="${esc(x.id)}"><span><b>${esc(x.title)}</b><small>${dShort(new Date(x.at).toISOString().slice(0, 10))} · ${moFmt(x.size)}</small></span></label>`).join('')}</div><label class="rhauto"><input type="checkbox" class="mixau" checked> Faire pareil tout seul pour les prochains</label><button type="button" class="ok mixgo">Garder sur cet appareil</button><small class="rqh">⚠️ Il n'y aura plus de copie de secours : si cet appareil (${esc(dev)}) est perdu ou si l'app est supprimée, ces audios sont perdus. Décoche ceux à garder dans le cloud.</small>` : '<small>Aucun audio ancien à déplacer depuis cet appareil.</small>'}<button class="cancel">Fermer</button>`);
  quotaBar(sh.querySelector('.mixq'));
  const go = sh.querySelector('.mixgo'); if (!go) return;
  go.onclick = async () => {
    if (!(await durable())) { toast('Ajoute d\'abord l\'app à l\'écran d\'accueil : sinon le navigateur peut effacer les audios.'); return; }
    go.disabled = true; let n = 0, bad = 0;
    const boxes = [...sh.querySelectorAll('.mixl input')];
    for (const b of boxes) {
      if (!b.checked) { if (l.find(x => x.id === b.value).old) aEdit(b.value, { keep: 'cloud' }); continue; }
      go.textContent = 'Vérification… ' + (n + bad + 1); if (await audioToDevice(b.value).catch(() => false)) n++; else bad++;
    }
    setPref('mixAuto', sh.querySelector('.mixau').checked ? '1' : '0'); pushSoon(); sh.remove();
    toast(n + ' audio' + (n > 1 ? 's' : '') + ' gardé' + (n > 1 ? 's' : '') + ' sur cet appareil' + (bad ? ' · ' + bad + ' laissé' + (bad > 1 ? 's' : '') + ' dans le cloud (non vérifié' + (bad > 1 ? 's' : '') + ')' : ''));
  };
}
// Choix pour un audio, dans la fenêtre de son titre
function mixChoice(s, id) {
  const r = recDocs.get(id); if (!mixOn() || (r && (r.owner || r.uid) !== user.id)) return;
  const m = aMeta(id), b = document.createElement('div'); b.className = 'mixch';
  const dev = !!(m && (m.loc || m.keep === 'dev'));
  b.innerHTML = `<small>${dev ? '📱 Seulement sur ' + esc(!m.loc || m.loc.id === myDev ? 'cet appareil' : 'ton ' + m.loc.name) : '☁️ Dans le cloud'}</small><button type="button" class="alt">${dev ? '☁️ Garder dans le cloud' : '📱 Seulement sur cet appareil'}</button>`;
  s.querySelector('.cancel').before(b);
  b.querySelector('button').onclick = async e => {
    e.stopPropagation();
    if (dev) { s.remove(); quotaClear(); try { localStorage.removeItem('quotaSay'); } catch (x) {} toast(await audioToCloud(id, true) ? 'Cet audio revient dans le cloud' : 'Il reviendra dans le cloud quand tu ouvriras l\'app sur l\'autre appareil'); uploadPendingAudio().catch(() => {}); return; }
    ask('Garder cet audio seulement sur cet appareil ? Il n\'y aura plus de copie de secours dans le cloud.', async () => {
      s.remove(); if (!(await durable())) { toast('Ajoute d\'abord l\'app à l\'écran d\'accueil : sinon le navigateur peut effacer les audios.'); return; }
      toast(await audioToDevice(id, true).catch(() => false) ? '📱 Gardé seulement sur cet appareil' : 'Impossible pour l\'instant : il reste dans le cloud (audio absent d\'ici, ou pas de connexion).');
    }, 'Garder ici');
  };
}
// Audios effacés de cet appareil pour libérer la place : pas retéléchargés tout seuls (seulement à l'écoute)
const evicted = () => { try { return new Set(JSON.parse(localStorage.getItem('evicted') || '[]')); } catch (e) { return new Set(); } };
const setEvicted = s => { try { localStorage.setItem('evicted', JSON.stringify([...s].slice(-5000))); } catch (e) {} };
// Ce qui doit être sur le cloud : les audios de mes notes et de mes enregistrements (sets, chants…)
async function myAudioIds() {
  const ids = new Set();
  for (const n of await allNotes()) if (!n.deleted) for (const id of recsInNote(n)) ids.add(id);
  for (const r of recDocs.values()) if (!r.deleted && !r.video && (r.owner || r.uid) === user.id) ids.add(r.id);
  return ids;
}
// Renvoi des audios qui ne sont pas encore partis (envoi interrompu, réseau faible…) : à chaque synchro,
// jusqu'à ce que ça réussisse ; les autres appareils peuvent alors les récupérer.
let upPendingBusy = false;
async function uploadPendingAudio() {
  if (!sb || !linked() || upPendingBusy) return 0;
  upPendingBusy = true; let n = 0;
  try {
    const mine = await myAudioIds(); await r2On();
    for (const a of await all('audio')) {
      if (a.up || a.backup || !a.blob || !mine.has(a.id) || !cloudOk(a.id)) continue;
      try {
        if (await r2On()) {
          const { url } = await r2Call({ op: 'put', id: a.id, size: a.blob.size });
          const r = await fetch(url, { method: 'PUT', body: a.blob, headers: { 'Content-Type': baseType(a.blob.type) } });
          if (!r.ok) throw new Error('Envoi vers Cloudflare : erreur ' + r.status);
        } else {
          const { error } = await sb.storage.from('audio').upload(user.id + '/' + a.id, a.blob, { upsert: true, contentType: baseType(a.blob.type) });
          if (error) throw error;
        }
        await putAudio({ ...a, up: true }); markCloud(a.id); n++;
      } catch (e) { if (isQuota(e)) { quotaKeep(a.id); continue; } audioErr = errText(e); console.warn('audio (renvoi)', a.id, e); }
    }
  } finally { upPendingBusy = false; }
  return n;
}
// État des audios pour Réglages › Données
async function audioSyncState() {
  const local = new Map((await all('audio')).filter(a => !a.backup).map(a => [a.id, a]));
  const mine = await myAudioIds(), ev = evicted();
  let toSend = 0; for (const id of mine) { const a = local.get(id); if (a && !a.up) toSend++; }
  const all2 = new Set(mine); for (const r of recDocs.values()) if (!r.deleted && !r.video) all2.add(r.id);
  let missing = 0; for (const id of all2) if (!local.has(id) && !ev.has(id)) missing++;
  return { here: local.size, toSend, missing };
}
// Un audio précis est demandé (écoute) : même s'il avait été effacé pour la place, on le récupère
function wantAudio(id) { const ev = evicted(); if (ev.delete(id)) setEvicted(ev); audioFail.delete(id); return linkWait().then(() => fetchMissingAudio()); }
// Un seul passage à la fois : un appel pendant un passage en relance un (un seul) juste après
let fmaRun = null, fmaAgain = false;
function fetchMissingAudio() {
  if (!linked()) return Promise.resolve(1);
  if (fmaRun) { fmaAgain = true; return fmaRun; }
  return fmaRun = (async () => {
    let left = 0;
    try { do { fmaAgain = false; left = await fetchMissingAudio1(); } while (fmaAgain); } finally { fmaRun = null; }
    return left; // encore attendus (nouvel essai plus tard)
  })();
}
async function fetchMissingAudio1() {
  const want = new Map();
  for (const n of await allNotes()) if (!n.deleted) for (const id of recsInNote(n)) want.set(id, user.id);
  for (const r of recDocs.values()) if (!r.video && !r.deleted) want.set(r.id, r.owner || r.uid || user.id);
  const ev = evicted();
  const have = new Set(await tx('audio', 'readonly', s => s.getAllKeys())); // une seule lecture au lieu d'une par enregistrement
  let left = 0;
  for (const [id, owner] of want) {
    if (ev.has(id) || have.has(id)) continue; // effacé pour la place : revient seulement si on l'écoute
    // absent du cloud : nouvel essai après 1 min, puis 2, 4, 8… (au plus 30 min)
    const fl = audioFail.get(id); if (fl && Date.now() - fl.t < audioWait(fl.n)) { left++; continue; }
    // enregistrement fait ailleurs et pas encore envoyé par cet appareil : on attend son signal
    const rd = recDocs.get(id); if (rd && rd.dev && rd.dev !== myDev && !rd.cloud) continue;
    const am = aMeta(id); if (am && am.loc && !(am.cloud && am['w_' + myDev])) continue; // resté sur un appareil : vient seulement si on le demande
    try {
      if (await getAudio(id)) continue;
      let data = null;
      if (await r2On()) {
        try { const { url } = await r2Call({ op: 'get', id, owner }); const r = await fetch(url); if (r.ok) data = await r.blob(); } catch (e) {}
      }
      if (!data) { // anciens enregistrements (ou Cloudflare indisponible) : stockage Supabase
        const res = await sb.storage.from('audio').download(owner + '/' + id);
        if (res.error) throw res.error;
        data = res.data;
      }
      if (data) {
        await putAudio({ id, blob: new Blob([await data.arrayBuffer()], { type: baseType(data.type) }), d: 0, up: true });
        if (audioFail.delete(id)) audioFailSave();
        if (am && am['w_' + myDev]) { audioWant(id, false); toast('🎧 « ' + (am.title || 'Audio') + ' » est arrivé sur cet appareil'); }
        if (document.querySelector(`.rec[data-id="${CSS.escape(id)}"]`)) loadAudio(id);
      }
    } catch (e) { left++; const fl = audioFail.get(id); audioFail.set(id, { t: Date.now(), n: Math.min(10, ((fl && fl.n) || 0) + 1) }); audioFailSave(); audioErr = errText(e); console.warn('audio', id, e); }
  }
  return left;
}
// Audios à chaque synchro : si rien n'a bougé (documents, notes, fichiers) depuis un passage complet et sans
// reste, on ne revérifie pas tout ; au plus tard toutes les 20 min quand même (délais, place dans le cloud…).
let audSeen = '', audAt = 0;
async function audioPass(full) {
  const sig = () => [user.id, dataGen, noteGen, audGen, mixOn(), pref('audDevOnly', '0')].join();
  if (!full && audSeen && audSeen === sig() && Date.now() - audAt < 20 * 60000) return;
  await audioMix().catch(e => { audioErr = audioErr || errText(e); console.warn('audios mixtes', e); });
  await uploadPendingAudio(); noteDocsSoon(); const left = await fetchMissingAudio();
  audSeen = audioErr || left ? '' : sig(); audAt = Date.now();
}
let pulledAt = 0; // dernière réception complète
function syncSoon(ms = 300) { if (!sb || !linked()) return; clearTimeout(syncT); syncT = setTimeout(() => sync(), ms); }
let wantFull = false;
function sync(full) {
  if (!sb || !linked() || !navigator.onLine) { syncUI(); return Promise.resolve(); }
  // Une synchro est déjà en cours : on en relance une complète juste après si besoin
  // (ex. on vient de rejoindre une équipe : il faut récupérer tous ses documents)
  if (syncing) { if (full) wantFull = true; return syncing.then(() => { if (wantFull) { wantFull = false; return sync(true); } }); }
  audioErr = '';
  syncing = (async () => { await push(); await pull(full); await push(); pulledAt = lastSync = Date.now(); syncErr = ''; if (vrec) return; /* on filme : les transferts attendront */ await audioPass(full); mixDaily().catch(() => {}); await autoOffline().catch(() => {}); vtRun().catch(() => {}); lastSync = Date.now(); purgeTrash(); migrateToR2().catch(() => {}); })()
    .catch(e => { syncErr = errText(e); console.warn('sync', e); })
    .finally(() => { syncing = null; syncUI(); if ($('#grid .nsync')) renderTab(); });
  syncUI();
  return syncing;
}
function syncUI() {
  const c = $('#cloud');
  c.classList.toggle('on', !!user); c.classList.toggle('busy', !!(syncing || pushing)); c.classList.toggle('err', !!(user && syncErr));
  $('#sync').textContent = !user ? '' : upProg.n ? '· envoi des enregistrements ' + Math.min(upProg.n, upProg.done + 1) + '/' + upProg.n : syncErr ? '· erreur de synchro' : !navigator.onLine ? '· hors ligne' : !linked() && performance.now() > 8000 ? '· connexion en attente' : lastSync ? '· synchronisé' : '';
}
setTimeout(syncUI, 8500); // toujours pas relié au compte (réseau trop faible) : on le dit

// ---------- Temps réel ----------
let rt = null, rtOk = false, rowQ = Promise.resolve();
function live() {
  rtOk = false; lgRelay();
  if (rt) { try { sb.removeChannel(rt); } catch (e) {} rt = null; }
  if (!user) return;
  try {
    rt = sb.channel('sync-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
        const row = p.new;
        if (!row || !row.id) return;
        if (!('data' in row)) return syncSoon(100);
        rowQ = rowQ.then(() => applyRow(row)).catch(e => console.warn('temps réel', e));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_members' }, () => loadTeams(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => loadTeams())
      .subscribe(st => { rtOk = st === 'SUBSCRIBED'; if (rtOk) syncSoon(50); });
  } catch (e) { rt = null; console.warn('temps réel indisponible', e); } // la synchro classique continue
}

// ---------- Fenêtre « Réglages et synchronisation » ----------
// ---------- Espace utilisé (limites de l'offre gratuite Supabase) ----------
const FREE = { audio: 1024 ** 3, db: 500 * 1024 ** 2 };
const mo = b => b >= 1024 ** 3 ? (b / 1024 ** 3).toFixed(2).replace('.', ',') + ' Go' : b >= 1024 ** 2 ? Math.round(b / 1024 ** 2) + ' Mo' : Math.max(1, Math.round(b / 1024)) + ' Ko';
// Télécommande caméra : total du mois sur tes appareils (chacun compte ce qu'il envoie et reçoit)
function camUseHTML(bar) {
  const m = camMonth(), o = user && pnotes.get('cu-' + user.id), devs = {};
  if (o && !o.deleted) for (const k in o) if (/^d_/.test(k) && o[k] && o[k].m === m) devs[k.slice(2)] = o[k];
  if (camUse.m === m && (camUse.n || camUse.ls || camUse.ps || camUse.rb)) devs[myDev] = { ...camUse, name: devName() };
  const l = Object.values(devs), rb = l.reduce((a, d) => a + (d.rb || 0), 0);
  const cap = turnInfo.cap || 100 * 1024 ** 3;
  const relay = `<div class="urow"><b>Relais vidéo (Cloudflare)</b><span>${turnInfo.st === 'non_configure' ? 'pas encore activé' : turnInfo.st === 'cloudflare' ? 'clé refusée par Cloudflare' : turnInfo.st === 'plafond' ? 'arrêté (plafond atteint)' : mo(Math.max(rb, turnInfo.used || 0)) + ' / ' + Math.round(cap / 1024 ** 3) + ' Go'}</span></div>${turnInfo.st === 'non_configure' || turnInfo.st === 'cloudflare' ? '' : bar(Math.max(rb, turnInfo.used || 0), cap)}`
    + `<div class="urow sm"><span>Seulement quand la liaison directe ne passe pas. Gratuit jusqu'à 1 000 Go/mois chez Cloudflare ; plafond de sécurité à ${Math.round(cap / 1024 ** 3)} Go : au-delà, le relais s'arrête jusqu'au mois suivant.</span></div>`;
  if (!l.length) return relay;
  const n = l.reduce((a, d) => a + (d.n || 0), 0), b = l.reduce((a, d) => a + (d.b || 0), 0), ls = l.reduce((a, d) => a + (d.ls || 0), 0), ps = l.reduce((a, d) => a + (d.ps || 0), 0);
  const hm = x => x >= 3600 ? Math.floor(x / 3600) + ' h ' + String(Math.round(x % 3600 / 60)).padStart(2, '0') : Math.round(x / 60) + ' min';
  return `<div class="urow"><b>Télécommande caméra (${esc(new Date(m + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))})</b><span>${n.toLocaleString('fr-FR')} messages · ${mo(b)}</span></div>${bar(n, 2000000)}`
    + `<div class="urow sm"><span>Messages temps réel : ${(n / 20000).toFixed(n < 20000 ? 2 : 1).replace('.', ',')} % des 2 millions par mois${b > 1024 ** 2 ? ' · données : ' + (b / (5 * 1024 ** 3) * 100).toFixed(1).replace('.', ',') + ' % des 5 Go' : ''}</span></div>`
    + (ls + ps ? `<div class="urow sm"><span>Image : ${hm(ls)} en direct (gratuit, ne passe pas par le cloud)${ps ? ' · ' + hm(ps) + ' en aperçu (ancien mode, par le serveur)' : ''}</span></div>` : '')
    + (l.length > 1 ? `<div class="urow sm"><span>${l.map(d => esc(d.name || 'appareil') + ' : ' + (d.n || 0).toLocaleString('fr-FR')).join(' · ')}</span></div>` : '') + relay;
}
async function drawUsage(box) {
  if (user && sb && turnInfo.st === '?') await rtcCfg().catch(() => {});
  const bar = (used, max) => { const p = Math.min(100, used / max * 100); return `<span class="ubar${p > 90 ? ' red' : p > 70 ? ' warn' : ''}"><i style="width:${Math.max(p, 1.5)}%"></i></span>`; };
  let local = '';
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (e.usage != null) local = `<div class="urow sm"><b>Sur cet appareil</b><span>${mo(e.usage)}</span></div>`; } } catch (e) {}
  try {
    const { data, error } = await sb.rpc('usage_stats'); if (error || !data) throw error || new Error('vide');
    const u = typeof data === 'string' ? JSON.parse(data) : data;
    const dur = b => { const h = b / (192000 / 8) / 3600; return h >= 1 ? Math.floor(h) + ' h ' + String(Math.round((h % 1) * 60)).padStart(2, '0') : Math.round(h * 60) + ' min'; }; // à 192 kb/s
    let r2 = null;
    if (await r2On()) { try { r2 = await r2Call({ op: 'usage' }); } catch (e) { r2 = { err: true }; } }
    const old = `<div class="urow sm"><span>${u.files} fichier${u.files > 1 ? 's' : ''}${u.mine ? ' · dont les tiens : ' + mo(u.mine) : ''}</span><span>reste ≈ ${dur(Math.max(0, FREE.audio - u.audio))}</span></div>`;
    html(box, (r2 ? (r2.err ? '<div class="urow"><b>Enregistrements (Cloudflare)</b><span>indisponible</span></div>'
        : `<div class="urow"><b>Enregistrements (Cloudflare)</b><span>${mo(r2.bytes)} / 10 Go</span></div>${bar(r2.bytes, r2.limit)}`
        + `<div class="urow sm"><span>${r2.files} fichier${r2.files > 1 ? 's' : ''}${r2.mine ? ' · dont les tiens : ' + mo(r2.mine) : ''} · écoutes gratuites</span><span>reste ≈ ${dur(Math.max(0, r2.limit - r2.bytes))}</span></div>`)
        + `<div class="urow"><b>Anciens enregistrements</b><span>${mo(u.audio)} / 1 Go</span></div>${bar(u.audio, FREE.audio)}` + old
      : `<div class="urow"><b>Enregistrements</b><span>${mo(u.audio)} / 1 Go</span></div>${bar(u.audio, FREE.audio)}` + old)
      + `<div class="urow"><b>Données</b><span>${mo(u.db)} / 500 Mo</span></div>${bar(u.db, FREE.db)}`
      + `<div class="urow sm"><span>chants, sets, notes, accords…</span></div>` + camUseHTML(bar) + local
      + '<div class="urow sm note"><span>Compte pour tout le projet (toi et tes équipes). Les téléchargements (5 Go/mois) ne sont visibles que sur le tableau de bord Supabase.</span></div>');
  } catch (e) {
    html(box, '<em>Impossible de calculer l\'espace pour l\'instant (connexion ?).</em>' + local);
  }
}
// ---------- Icône de l'app (noire ou blanche) ----------
// Le choix change l'icône proposée à l'installation (écran d'accueil). Une app déjà installée
// garde son icône : iPhone et Android ne laissent pas un site la changer ensuite.
const appIcon = () => pref('appIcon', 'noir') === 'blanc' ? 'blanc' : 'noir';
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function applyIcon() {
  const n = appIcon();
  const set = (id, href) => { const l = document.getElementById(id); if (l && l.getAttribute('href') !== href) l.setAttribute('href', href); };
  set('lnk-touch', 'icon-' + n + '-180.png'); set('lnk-icon', 'icon-' + n + '-192.png');
  set('lnk-manifest', n === 'blanc' ? 'manifest-blanc.webmanifest' : 'manifest.webmanifest');
  document.documentElement.style.setProperty('--appico', 'url(icon-' + n + '-180.png)'); // petite icône dans l'en-tête
}
applyIcon();
// ---------- Administration de l'app (réservé à l'administrateur) ----------
const dAgo = iso => { if (!iso) return 'jamais'; const d = new Date(iso), days = Math.floor((Date.now() - d) / 864e5); return days < 1 ? 'aujourd\'hui' : days < 2 ? 'hier' : days < 31 ? 'il y a ' + days + ' j' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); };
async function adminSheet() {
  const sh = sheet('<p>Administration de l\'app</p><div class="adm"><p class="empty-st">Chargement…</p></div><button class="cancel">Fermer</button>');
  const box = sh.querySelector('.adm');
  const loadErrors = async () => {
    try {
      const { data } = await sb.from('app_errors').select('at,version,msg,url,ua').order('at', { ascending: false }).limit(20);
      const ua = u => /iPhone|iPad/.test(u || '') ? 'iPhone/iPad' : /Android/.test(u || '') ? 'Android' : /Mac/.test(u || '') ? 'Mac' : /Windows/.test(u || '') ? 'Windows' : 'autre';
      box.insertAdjacentHTML('beforeend', `<small>Erreurs récentes (${(data || []).length})</small><div class="admlist adminerr">${(data || []).map(x => `<div class="admrow"><span><b>${esc(x.msg)}</b><em>${esc([x.at && new Date(x.at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), x.version, ua(x.ua), x.url].filter(Boolean).join(' · '))}</em></span></div>`).join('') || '<p class="empty-st">Aucune erreur signalée 👍</p>'}</div>`);
    } catch (e) {}
  };
  const load = async () => {
    const { data, error } = await sb.rpc('admin_overview');
    if (error || !data) { html(box, '<p class="empty-st">Impossible de charger : ' + esc((error && error.message) || 'erreur') + '</p>'); return; }
    const d = typeof data === 'string' ? JSON.parse(data) : data, c = d.counts;
    let r2 = null; if (await r2On()) { try { r2 = await r2Call({ op: 'usage' }); } catch (e) {} }
    html(box, `<div class="admstats">${[['Comptes', c.users], ['Équipes', c.teams], ['Chants', c.songs], ['Sets', c.sets], ['Enregistrements', c.recs], ['Notes', c.notes]].map(([l, n]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>`
      + `<small>Espace</small><div class="admspace"><span>Données : <b>${mo(c.db)}</b> / 500 Mo</span><span>Audio Supabase : <b>${mo(c.audio)}</b> / 1 Go</span>${r2 && !r2.error ? `<span>Audio Cloudflare : <b>${mo(r2.bytes)}</b> / 10 Go</span>` : ''}</div>`
      + `<small>Équipes (${d.teams.length})</small><div class="admlist">${d.teams.map(t => `<button class="admrow" data-team="${esc(t.id)}"><span><b>${esc(t.name)}</b><em>${t.members} membre${t.members > 1 ? 's' : ''} · ${t.songs} chants · ${t.sets} sets · code ${esc(t.code)}${t.admins ? '' : ' · ⚠ aucun responsable'}</em></span><i>›</i></button>`).join('') || '<p class="empty-st">Aucune équipe.</p>'}</div>`
      + `<small>Comptes (${d.users.length})</small><div class="admlist">${d.users.map(u => `<div class="admrow acc"><span><b>${esc(u.email || '(sans e-mail)')}${u.id === user.id ? ' (toi)' : ''}${u.admin ? ' · administrateur' : ''}</b><em>Inscrit ${dAgo(u.created)} · dernière connexion ${dAgo(u.last)} · ${u.docs} document${u.docs > 1 ? 's' : ''}${u.teams.length ? ' · ' + u.teams.map(t => esc(t.name) + (t.role === 'admin' ? ' (resp.)' : '')).join(', ') : ''}</em></span>${u.id === user.id || u.admin ? '' : `<button class="admdel" data-del="${esc(u.id)}" data-mail="${esc(u.email || '')}">Supprimer</button>`}</div>`).join('')}</div>`);
  };
  // Messages reçus et sauvegardes
  const loadMore = async () => {
    const d1 = document.createElement('div'); box.prepend(d1);
    const [f, b] = await Promise.all([sb.rpc('admin_feedback'), sb.functions.invoke('backup', { body: { op: 'list' } })]).catch(() => [{}, {}]);
    const fl = Array.isArray(f.data) ? f.data : [], bl = (b.data && b.data.list) || null, last = bl && bl[0], late = !last || Date.now() - new Date(last.at) > 2 * DAY;
    html(d1, `<small>Messages reçus (${fl.filter(x => !x.done).length} à lire)</small><div class="admlist">${fl.map(x => `<div class="admrow fbrow${x.done ? ' done' : ''}"><span><b>${x.kind === 'bug' ? '🐞' : '💡'} ${esc(x.msg)}</b><em>${esc([x.email, new Date(x.at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), x.info].filter(Boolean).join(' · '))}</em></span><button type="button" data-fbd="${x.id}" data-v="${x.done ? '' : '1'}">${x.done ? 'Rouvrir' : 'Fait'}</button></div>`).join('') || '<p class="empty-st">Aucun message.</p>'}</div>
      <small>Sauvegarde automatique</small><div class="admspace"><span>${bl ? (late ? '⚠️ ' : '✓ ') + (last ? 'Dernière : <b>' + dAgo(last.at) + '</b> (' + mo(last.size) + ') · ' + bl.length + ' gardée' + (bl.length > 1 ? 's' : '') : 'Aucune sauvegarde') : 'Indisponible pour l\'instant'}</span></div><div class="row2"><button type="button" class="alt" data-bk="run">Sauvegarder maintenant</button><button type="button" class="alt" data-bk="get"${last ? ` data-name="${esc(last.name)}"` : ' disabled'}>Télécharger</button></div>`);
    d1.onclick = async e => {
      const fd = e.target.closest('[data-fbd]'), bk = e.target.closest('[data-bk]');
      if (fd) { fd.disabled = true; const { error } = await sb.from('feedback').update({ done: !!fd.dataset.v }).eq('id', +fd.dataset.fbd); if (error) toast('Erreur : ' + errText(error)); d1.remove(); loadMore(); }
      if (bk) {
        bk.disabled = true; const run = bk.dataset.bk === 'run'; if (run) bk.textContent = 'En cours…';
        const { data, error } = await sb.functions.invoke('backup', { body: run ? { op: 'run' } : { op: 'get', name: bk.dataset.name } });
        if (error || !data || data.error) toast('Sauvegarde impossible : ' + ((data && data.error) || errText(error)));
        else if (run) toast('Sauvegarde faite et vérifiée : ' + data.count.docs + ' éléments'); else { const a = document.createElement('a'); a.href = data.url; a.download = bk.dataset.name.split('/').pop(); document.body.append(a); a.click(); a.remove(); }
        if (run) { d1.remove(); loadMore(); } else bk.disabled = false;
      }
    };
  };
  box.addEventListener('click', e => {
    const tb = e.target.closest('[data-team]');
    if (tb) { if (teamOf(tb.dataset.team)) { sh.remove(); manageTeam(tb.dataset.team); } else { toast('Équipe pas encore chargée : réessaie dans un instant.'); loadTeams(true); } return; }
    const del = e.target.closest('[data-del]'); if (!del) return;
    const mail = del.dataset.mail || 'ce compte';
    // double confirmation : la suppression d'un compte est définitive
    ask('Supprimer le compte ' + mail + ' ? Ses chants, sets et enregistrements d\'équipe sont gardés ; ses documents personnels et ses notes sont supprimés.', () => {
      ask('Confirmer la suppression définitive de ' + mail + ' ?', async () => {
        const { error } = await sb.rpc('admin_delete_user', { p_user: del.dataset.del });
        if (error) { toast('Erreur : ' + error.message); return; }
        toast('Compte supprimé.'); await loadTeams(true); load();
      }, 'Supprimer définitivement');
    }, 'Continuer');
  });
  load().then(() => { loadMore(); return loadErrors(); });
}
// Icônes des rubriques des Réglages
const SICO = (o => { for (const k in o) o[k] = '<svg viewBox="0 0 24 24">' + o[k] + '</svg>'; return o; })({
  display: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/>',
  stage: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8.5 21h7M12 17v4"/>',
  notif: '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  role: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c0-3.9 3.6-6.5 8-6.5s8 2.6 8 6.5"/>',
  tuner: '<path d="M8 3v7a4 4 0 0 0 8 0V3M12 14v7"/>',
  logic: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M9 5v8M15 5v8M9 13v6M15 13v6"/>',
  vids: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>',
  account: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  data: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  admin: '<path d="M12 3 5 6v5c0 5 3 8.5 7 10 4-1.5 7-5 7-10V6z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.5a2.7 2.7 0 1 1 4 2.4c-.9.5-1.3 1-1.3 1.9M12 17v.01"/>',
  feedback: '<path d="M4 5h16v11H9.5L4 20z"/>',
  out: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>'
});
// Réglages : le compte d'abord, puis des rubriques courtes (préférences, outils, compte et données, aide)
function cloudSheet() {
  const s = document.createElement('div'); s.className = 'sheet setsh';
  const row = (ico, name, sub, attr) => `<button type="button" ${attr}><em>${SICO[ico]}</em><b>${name}</b><small>${sub}</small><i>›</i></button>`, nv = (k, name, sub) => row(k, name, sub, `data-nav="${k}"`);
  const grp = (t, h) => `<h4>${t}</h4><div class="setnav">${h}</div>`;
  const acct = !sb ? '<div class="acct"><div><b>Synchronisation</b><small>' + (SB_URL ? 'Service injoignable : vérifie ta connexion Internet.' : 'La synchronisation n\'est pas encore configurée.') + '</small></div></div>'
    : user ? '<div class="acct"><div><b class="who"></b><small class="st"></small></div><button type="button" class="ok now">Synchroniser</button></div>'
    : '<details class="acct login" open><summary><b>Se connecter</b><small>Pour retrouver tes notes, chants et sets sur tous tes appareils, et travailler en équipe.</small></summary><input class="em" type="email" placeholder="E-mail" autocomplete="email"><input class="pw" type="password" placeholder="Mot de passe (6 caractères min.)" autocomplete="current-password"><button type="button" class="link small forgot">Mot de passe oublié ?</button><button class="ok in">Se connecter</button><button class="alt up">Créer un compte</button></details>';
  s.innerHTML = '<div><p>Réglages</p>' + acct
    + '<h4>Préférences</h4><div class="setseg"><span>Notation des accords</span><div class="seg"><button data-n="fr">Do Ré Mi</button><button data-n="en">C D E</button></div></div>'
    + '<div class="setnav">' + nv('display', 'Affichage', 'Thème, taille du texte, écran allumé') + nv('stage', 'Mode scène', 'Choisir ce que montre mon écran') + nv('notif', 'Rappels et agenda', 'Notifications, lien pour ton agenda') + nv('role', 'Mon rôle', myRoles().map(k => MYROLES.find(r => r[0] === k)[2]).join(', ') || 'Musicien, directeur musical, choriste, lead') + '</div>'
    + '<details class="setmore"><summary><em>' + '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>' + '</em><b>Plus de réglages</b><small>Icône de l\'app, son des enregistrements, raccourci, micro</small></summary>'
    + '<small>Icône de l\'app</small><div class="icopick"><button data-ico="noir"><img src="icon-noir-180.png" alt=""><span>Noire</span></button><button data-ico="blanc"><img src="icon-blanc-180.png" alt=""><span>Blanche</span></button></div><small class="icohelp"></small>'
    + '<small>Enregistrements</small><div class="seg"><button data-rq="music">Musique</button><button data-rq="voice">Voix</button></div><small class="rqh">Musique : son naturel, idéal en répétition. Voix : réduit le bruit, pour la parole. Sur iPhone/iPad, choisis aussi « Standard » ou « Spectre large » dans Centre de contrôle › Mode micro (pendant un enregistrement).</small>'
    + '<small>Raccourci pour enregistrer</small><div class="seg rsc"><button data-sc="">Aucun</button><button data-sc="fab">Bouton micro</button><button data-sc="two">2 doigts</button><button data-sc="shake">Secouer</button></div><small class="rqh schelp"></small>'
    + '<label class="micsel hidden"><small>Micro</small><select class="fld mic"></select></label></details>'
    + grp('Outils', nv('tuner', 'Accordeur', 'Guitare, basse, ukulélé, chromatique') + nv('vids', 'Mes vidéos', 'Celles gardées sur cet appareil') + nv('logic', 'Logic Pro (iPad)', 'Le lancer avec « Tout filmer »'))
    + grp('Compte et données', (user ? nv('account', 'Mon compte', 'Mot de passe, e-mail, suppression') : '') + nv('data', 'Données et sauvegarde', 'Exporter, importer, place sur l\'appareil') + (user ? row('trash', 'Corbeille', 'Supprimés depuis moins de 20 jours', 'class="trashbtn"') + row('admin', 'Administration de l\'app', 'Comptes, équipes, espace, erreurs', 'class="adminbtn hidden"') + row('out', 'Se déconnecter', 'Tes données perso restent sur cet appareil', 'class="out"') : ''))
    + (user ? '<div class="usage"><small>Espace utilisé (offre gratuite)</small><div class="ubox"><em>Calcul…</em></div></div>' : '')
    + grp('Aide', nv('help', 'Aide et à propos', 'Premiers pas, astuces, confidentialité') + nv('feedback', 'Signaler ou proposer', 'Un problème, une idée'))
    + `<small class="sver">Sets & Notes · ${esc(APP_VER)}</small><button class="cancel">Fermer</button></div>`;
  if (user) {
    s.querySelector('.who').textContent = user.email;
    s.querySelector('.st').textContent = (syncErr ? 'Erreur : ' + syncErr : lastSync ? 'Dernière synchro : ' + new Date(lastSync).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Connecté') + (audioErr ? ' — Audio non transféré (réessai automatique) : ' + audioErr : '');
  }
  if (user && s.querySelector('.usage')) drawUsage(s.querySelector('.ubox'));
  if (s.querySelector('.trashbtn')) s.querySelector('.trashbtn').onclick = () => { s.remove(); trashSheet(); };
  if (user && isAdmin && s.querySelector('.adminbtn')) { const ab = s.querySelector('.adminbtn'); ab.classList.remove('hidden'); ab.onclick = () => { s.remove(); adminSheet(); }; }
  const markIco = () => {
    s.querySelectorAll('[data-ico]').forEach(x => x.classList.toggle('on', x.dataset.ico === appIcon()));
    s.querySelector('.icohelp').textContent = installed()
      ? 'App déjà installée : pour voir la nouvelle icône sur l\'écran d\'accueil, supprime le raccourci puis réinstalle l\'app (Partager › Sur l\'écran d\'accueil).'
      : 'Choisis l\'icône avant d\'installer l\'app sur l\'écran d\'accueil.';
  };
  markIco();
  const markN = () => { s.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x.dataset.n === notation)); s.querySelectorAll('[data-rq]').forEach(x => x.classList.toggle('on', x.dataset.rq === pref('recMode', 'music'))); s.querySelectorAll('[data-sc]').forEach(x => x.classList.toggle('on', x.dataset.sc === pref('recShortcut', ''))); const h = s.querySelector('.schelp'); if (h) h.textContent = SC_HELP[pref('recShortcut', '')]; };
  markN();
  // Choix du micro (micro externe USB / Lightning, carte son…) quand il y en a plusieurs
  (async () => {
    try {
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
      if (devs.length < 2) return;
      const sel = s.querySelector('.mic');
      sel.innerHTML = '<option value="">Micro par défaut</option>' + devs.filter(d => d.deviceId && d.deviceId !== 'default').map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Micro ' + (i + 1))}</option>`).join('');
      sel.value = pref('micId', ''); if (sel.value !== pref('micId', '')) sel.value = '';
      sel.onchange = () => { setPref('micId', sel.value); toast(sel.value ? 'Micro choisi : ' + sel.options[sel.selectedIndex].text : 'Micro par défaut'); };
      s.querySelector('.micsel').classList.remove('hidden');
    } catch (e) {}
  })();
  s.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (e.target === s || (b && b.classList.contains('cancel'))) { s.remove(); return; }
    if (!b) return;
    if (b.dataset.sc != null) { await setRecShortcut(b.dataset.sc); markN(); return; }
    if (b.dataset.nav) { s.remove(); ({ display: displaySheet, data: dataSheet, account: accountSheet, help: helpSheet, role: roleSheet, feedback: feedbackSheet, tuner: tunerSheet, notif: notifSheet, stage: stageLayoutSheet, vids: myVidsSheet, logic: logicSheet })[b.dataset.nav](); return; }
    if (b.classList.contains('forgot')) { forgotPassword(s.querySelector('.em').value.trim()); return; }
    if (b.classList.contains('adminbtn') || b.classList.contains('trashbtn') || (!b.dataset.ico && !b.dataset.n && !b.dataset.rq && s.querySelector('.em') && !b.classList.contains('in') && !b.classList.contains('up')) || b.dataset.ico == null && !b.dataset.n && !b.dataset.rq && !b.classList.contains('now') && !b.classList.contains('out') && !s.querySelector('.em')) return;
    if (b.dataset.ico) { setPref('appIcon', b.dataset.ico); applyIcon(); markIco(); haptic(); return; }
    if (b.dataset.n) { notation = b.dataset.n; setPref('notation', notation); markN(); render(); return; }
    if (b.dataset.rq) { setPref('recMode', b.dataset.rq); markN(); toast(b.dataset.rq === 'music' ? 'Son naturel : idéal pour la musique' : 'Anti-bruit : idéal pour la voix parlée'); return; }
    if (b.classList.contains('now')) { s.remove(); await linkWait(); await sync(true); toast(syncErr ? 'Erreur de synchro : ' + syncErr : navigator.onLine && linked() ? 'Tout est synchronisé' : 'Pas de connexion : la synchro partira toute seule au retour d\'Internet.'); return; }
    if (b.classList.contains('out')) {
      ask('Se déconnecter de cet appareil ? Tes données perso restent ici. Il faudra ton mot de passe pour te reconnecter.', async () => {
        b.disabled = leaving = true; await flush(); const r = navigator.onLine ? await sb.auth.signOut({ scope: 'local' }) : { error: 1 }; // cet appareil seulement
        if (r && r.error) { try { localStorage.removeItem(AUTH_KEY); } catch (e) {} setPref('space', ''); location.reload(); return; } // sans Internet : déconnecté quand même sur cet appareil
        s.remove(); toast('Déconnecté. Tes données perso restent sur cet appareil.');
      }, 'Se déconnecter');
      return; }
    const email = s.querySelector('.em').value.trim(), password = s.querySelector('.pw').value;
    if (!email || password.length < 6) { toast('E-mail et mot de passe (6 caractères min.) requis'); return; }
    b.disabled = true;
    let { data, error } = b.classList.contains('up') ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword({ email, password });
    // Compte créé sans session (confirmation d'e-mail activée) ou création refusée parce que le
    // compte existe déjà : on tente directement la connexion avec le même mot de passe.
    if (b.classList.contains('up') && (error ? /registered|rate limit|security purposes/i.test(error.message || '') : !data.session)) {
      const r = await sb.auth.signInWithPassword({ email, password });
      if (!r.error) { data = r.data; error = null; }
      else if (!error) error = r.error;
    }
    b.disabled = false;
    if (error) {
      const m = error.message || '';
      toast(/not confirmed/i.test(m) ? 'Compte créé ! Ouvre le lien de confirmation reçu par e-mail (regarde aussi dans les spams), puis reviens ici et touche « Se connecter ».'
        : /rate limit|security purposes|after \d+ seconds/i.test(m) ? 'Trop de tentatives : attends une minute avant de réessayer.'
        : /Invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect'
        : /registered/i.test(m) ? 'Ce compte existe déjà : touche « Se connecter »'
        : 'Erreur : ' + m);
      return;
    }
    if (!data.session) { toast('Compte créé. Ouvre le lien de confirmation reçu par e-mail, puis touche « Se connecter ».'); return; }
    s.remove(); toast('Connecté, synchronisation…');
  });
  document.body.append(s);
}
$('#cloud').onclick = cloudSheet;

// =====================================================================
// ===============  Bibliothèque de chants & sets  =====================
// =====================================================================
// Chant : { title, artist, key, bpm, sig, dur (s), style, struct[], links, notes }
// Set   : { name, date (AAAA-MM-JJ), notes }
// Élément de set : { setId, songId, title (copie), key|null, struct|null, lead, note, pos }
//   key / struct à null = on reprend ceux de la fiche du chant ; pos = ordre dans le set.
// Enregistrement : { parentId (chant ou élément de set), title, d (s), owner, at }
// + pour tous : team (équipe ou null = perso), _ts (horodatage par champ), _by (dernier auteur).
// Section de structure : { t: 'C', n: 1, x: 2, i: 'doux' }  →  « C1 ×2 doux »

// ---------- Préférences ----------
function pref(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
function setPref(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
var notation = pref('notation', 'fr');
let tab = pref('tab', 'sets');
if (!['sets', 'songs', 'notes', 'members'].includes(tab)) tab = 'sets';

// ---------- Tonalités ----------
const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const FRN = { C: 'Do', Db: 'Ré♭', D: 'Ré', Eb: 'Mi♭', E: 'Mi', F: 'Fa', 'F#': 'Fa♯', G: 'Sol', Ab: 'La♭', A: 'La', Bb: 'Si♭', B: 'Si' };
function keyLabel(k) {
  if (!k) return '';
  const m = /m$/.test(k), r = m ? k.slice(0, -1) : k;
  return (notation === 'fr' ? (FRN[r] || r) : r.replace('b', '♭').replace('#', '♯')) + (m ? 'm' : '');
}
// Choix d'une tonalité. inherit : libellé du bouton « comme le chant » (renvoie null)
function keySheet(k, onPick, inherit) {
  let minor = /m$/.test(k || '');
  const sh = sheet('<p>Tonalité</p><div class="seg"><button class="maj">Majeur</button><button class="min">Mineur</button></div><div class="grid12"></div><button class="alt none"></button><button class="cancel">Annuler</button>');
  sh.querySelector('.none').textContent = inherit || 'Aucune';
  const draw = () => {
    sh.querySelector('.maj').classList.toggle('on', !minor); sh.querySelector('.min').classList.toggle('on', minor);
    sh.querySelector('.grid12').innerHTML = ROOTS.map(r => { const v = r + (minor ? 'm' : ''); return `<button data-k="${v}" class="${v === k ? 'on' : ''}">${esc(keyLabel(v))}</button>`; }).join('');
  };
  draw();
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('maj')) { minor = false; draw(); }
    else if (b.classList.contains('min')) { minor = true; draw(); }
    else if (b.dataset.k) { sh.remove(); onPick(b.dataset.k); }
    else if (b.classList.contains('none')) { sh.remove(); onPick(null); }
  });
}

// ---------- Structures ----------
const SEC = {
  I: ['Intro', '#7d7266'], C: ['Couplet', '#3b5f9a'], PR: ['Pré-refrain', '#2f7d78'], R: ['Refrain', '#9b6b2b'],
  P: ['Pont', '#7a4a86'], Inst: ['Instrumental', '#4f7a3a'], Int: ['Interlude', '#6d7a2d'], Tag: ['Tag', '#a33b5c'],
  Vamp: ['Vamp', '#926e23'], Fin: ['Fin', '#4a3b2e']
};
const ALIAS = { intro: 'I', i: 'I', couplet: 'C', c: 'C', v: 'C', pr: 'PR', prerefrain: 'PR', refrain: 'R', r: 'R', ch: 'R', pont: 'P', p: 'P', b: 'P', bridge: 'P',
  inst: 'Inst', instrumental: 'Inst', solo: 'Inst', int: 'Int', interlude: 'Int', tag: 'Tag', vamp: 'Vamp', fin: 'Fin', f: 'Fin', outro: 'Fin', o: 'Fin', end: 'Fin' };
const secLabel = s => s.t + (s.n || '');
const secColor = t => (SEC[t] || ['', '#888'])[1];
function pillsHTML(st, sm) {
  if (!st || !st.length) return '';
  // le commentaire (« doux », « fort »…) s'affiche à côté de la pastille, dans sa couleur
  return `<span class="pills${sm ? ' sm' : ''}">` + st.map((s, i) => `<span class="pill${s.i ? ' wc' : ''}" data-i="${i}" style="--c:${secColor(s.t)}"><span class="pk">${esc(secLabel(s))}${s.x > 1 ? '<b>×' + s.x + '</b>' : ''}</span>${s.i ? '<em>' + esc(s.i) + '</em>' : ''}</span>`).join('') + '</span>';
}
const stText = st => (st || []).map(s => secLabel(s) + (s.x > 1 ? 'x' + s.x : '') + (s.i ? '(' + s.i + ')' : '')).join(' ');
// Saisie rapide : « I C1 R C2 R P Rx2 C3(doux) Fin »
function parseSt(txt) {
  const enc = String(txt || '').replace(/\(([^)]*)\)/g, (m, a) => '(' + [...a].map(c => c.codePointAt(0)).join('.') + ')');
  const out = [];
  for (const tok of enc.split(/[\s,;·→>|\/-]+/).filter(Boolean)) {
    const dec = a => a ? clean(a.split('.').filter(Boolean).map(n => String.fromCodePoint(+n)).join('')) : '';
    let m = tok.match(/^[x×*](\d+)$/i);
    if (m && out.length) { out[out.length - 1].x = Math.min(9, +m[1] || 1); continue; }
    m = tok.match(/^\(([\d.]*)\)$/);
    if (m && out.length) { out[out.length - 1].i = dec(m[1]); continue; }
    m = tok.match(/^([a-zé]+?)(\d*)(?:[x×*](\d+))?(?:\(([\d.]*)\))?$/i);
    if (!m) continue;
    const t = ALIAS[m[1].toLowerCase().replace('é', 'e')]; if (!t) continue;
    out.push({ t, n: Math.min(99, +m[2] || 0), x: Math.min(9, +m[3] || 1), i: dec(m[4]) });
  }
  return out;
}
// Éditeur de structure : pastilles + palette + saisie rapide
// opts.compact : si la structure existe déjà, on n'affiche que les pastilles et un bouton
// « Modifier » (la palette et la saisie rapide apparaissent seulement en modification).
function structEditor(host, getSt, setSt, opts = {}) {
  host.innerHTML = '<div class="pw"></div><div class="palette"></div><input class="fld quick" placeholder="Saisie rapide : I C1 R C2 R P Rx2 Fin" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">' + (opts.compact ? '<button type="button" class="link small stmod edit-only">✎ Modifier la structure</button>' : '');
  if (opts.compact) {
    host.classList.add('stcompact');
    host.querySelector('.stmod').addEventListener('click', () => { const on = !host.classList.contains('editing'); host.classList.toggle('editing', on); host.querySelector('.stmod').textContent = on ? '✓ Terminé' : '✎ Modifier la structure'; haptic(); });
  }
  const wrap = host.querySelector('.pw'), pal = host.querySelector('.palette'), quick = host.querySelector('.quick');
  pal.innerHTML = Object.keys(SEC).map(t => `<button type="button" data-t="${t}" style="--c:${secColor(t)}" aria-label="${SEC[t][0]}">${t}</button>`).join('');
  const draw = () => {
    const st = getSt();
    if (opts.compact && !st.length) host.classList.add('editing'); // rien à lire : on montre directement de quoi la créer
    html(wrap, st.length ? pillsHTML(st) : '<span class="empty-st">' + (host.closest('.ro') ? 'Pas de structure.' : 'Touche les parties ci-dessous dans l\'ordre, ou utilise la saisie rapide.') + '</span>');
    if (document.activeElement !== quick) quick.value = stText(st);
  };
  pal.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b || host.closest('.ro')) return;
    const st = getSt().map(x => ({ ...x })), t = b.dataset.t;
    st.push({ t, n: t === 'C' ? 1 + Math.max(0, ...st.filter(x => x.t === 'C').map(x => x.n || 0)) : 0, x: 1, i: '' });
    setSt(st); draw();
  });
  wrap.addEventListener('click', e => { const p = e.target.closest('.pill'); if (p && !host.closest('.ro')) pillSheet(+p.dataset.i); });
  sortable(wrap, '.pill', (from, to) => {
    const st = getSt().map(x => ({ ...x }));
    if (from !== to && from >= 0 && to >= 0) { const [x] = st.splice(from, 1); st.splice(to, 0, x); setSt(st); }
    wrap.__h = null; draw();
  }, { enabled: () => !host.closest('.ro') });
  quick.addEventListener('change', () => { setSt(parseSt(quick.value)); draw(); });
  quick.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); quick.blur(); } });
  function pillSheet(i) {
    const st = getSt().map(x => ({ ...x })), s0 = { ...st[i] };
    const sh = sheet('<p></p><small>Répétitions</small><div class="stepper"><button class="xm">−</button><span class="xv"></span><button class="xp">+</button></div>'
      + '<small>Numéro</small><div class="stepper"><button class="nm2">−</button><span class="nv"></span><button class="np">+</button></div>'
      + '<small>Indication</small><input class="ind fld" placeholder="Ex. doux, batterie seule…" autocomplete="off"><div class="chips">'
      + ['doux', 'fort', 'crescendo', 'piano seul', 'batterie seule', 'a cappella', 'tous', 'break', 'ralenti', '+1 modulation'].map(c => `<button class="chip">${c}</button>`).join('')
      + '</div><div class="row2"><button class="alt left">← Avant</button><button class="alt right">Après →</button></div><button class="ok okb">OK</button><button class="danger rm">Supprimer la section</button><button class="cancel">Annuler</button>');
    const ind = sh.querySelector('.ind'); ind.value = s0.i || '';
    const upd = () => {
      sh.querySelector('p').textContent = secLabel(s0) + ' – ' + SEC[s0.t][0];
      sh.querySelector('.xv').textContent = '×' + (s0.x || 1);
      sh.querySelector('.nv').textContent = s0.n || '–';
      sh.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.textContent === s0.i));
    };
    ind.addEventListener('input', () => { s0.i = clean(ind.value); upd(); });
    upd();
    const commit = arr => { setSt(arr); draw(); sh.remove(); };
    sh.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const c = b.classList;
      if (c.contains('xm')) s0.x = Math.max(1, (s0.x || 1) - 1);
      else if (c.contains('xp')) s0.x = Math.min(9, (s0.x || 1) + 1);
      else if (c.contains('nm2')) s0.n = Math.max(0, (s0.n || 0) - 1);
      else if (c.contains('np')) s0.n = Math.min(99, (s0.n || 0) + 1);
      else if (c.contains('chip')) { s0.i = s0.i === b.textContent ? '' : b.textContent; ind.value = s0.i; }
      else if (c.contains('left') || c.contains('right')) {
        const j = i + (c.contains('left') ? -1 : 1); if (j < 0 || j >= st.length) return;
        st[i] = s0; [st[i], st[j]] = [st[j], st[i]]; commit(st); return;
      }
      else if (c.contains('okb')) { st[i] = s0; commit(st); return; }
      else if (c.contains('rm')) { st.splice(i, 1); commit(st); return; }
      else return;
      upd();
    });
  }
  draw();
  return { draw };
}

// ---------- Glisser-déposer pour réordonner ----------
// Téléphone : appui long (¼ s) puis glisser. Souris : cliquer-glisser. Un simple toucher garde son
// action habituelle (ouvrir, modifier…). onMove(de, vers, élément) reçoit les positions.
function sortable(box, sel, onMove, opts = {}) {
  let st = null, scrollT = 0;
  const items = () => [...box.querySelectorAll(sel)];
  const scroller = () => box.closest('.scroller') || box.closest('.sheet>div') || document.scrollingElement;
  box.addEventListener('pointerdown', e => {
    if (st || (e.pointerType === 'mouse' && e.button) || (opts.enabled && !opts.enabled())) return;
    if (e.target.closest('input,textarea,select,[contenteditable="true"],.nodrag')) return;
    const el = e.target.closest(sel); if (!el || !box.contains(el)) return;
    st = { el, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, active: false, touch: e.pointerType !== 'mouse', tx: 0, ty: 0 };
    if (st.touch) st.timer = setTimeout(start, 260);
  });
  function start() {
    if (!st || st.active) return;
    const r = st.el.getBoundingClientRect();
    Object.assign(st, { active: true, from: items().indexOf(st.el), offX: st.x0 - r.left, offY: st.y0 - r.top });
    st.el.classList.add('dragging'); box.classList.add('sorting'); document.body.classList.add('nosel');
    try { st.el.setPointerCapture(st.id); } catch (er) {}
    try { navigator.vibrate && navigator.vibrate(12); } catch (er) {}
    scrollT = setInterval(autoScroll, 16);
  }
  function place() {
    const el = st.el;
    // position « naturelle » de l'élément (sans le décalage), puis décalage pour qu'il suive le doigt
    const r = el.getBoundingClientRect(), nx = r.left - st.tx, ny = r.top - st.ty;
    st.tx = st.x - st.offX - nx; st.ty = (opts.axis === 'x' ? 0 : st.y - st.offY - ny);
    if (opts.axis === 'y') st.tx = 0;
    el.style.transform = `translate(${st.tx}px,${st.ty}px) scale(1.03)`;
    // élément visé sous le doigt : on y insère l'élément déplacé
    const t = items().find(x => { if (x === el) return false; const q = x.getBoundingClientRect(); return st.x >= q.left && st.x <= q.right && st.y >= q.top && st.y <= q.bottom; });
    if (t) {
      const list = items(), a = list.indexOf(el), b = list.indexOf(t);
      const before = el.getBoundingClientRect();
      t.parentNode.insertBefore(el, b > a ? t.nextSibling : t);
      const after = el.getBoundingClientRect();
      st.tx -= after.left - before.left; st.ty -= after.top - before.top; // reste sous le doigt
      el.style.transform = `translate(${st.tx}px,${st.ty}px) scale(1.03)`;
    }
  }
  function autoScroll() {
    if (!st || !st.active) return;
    const sc = scroller(); if (!sc) return;
    const r = sc === document.scrollingElement ? { top: 0, bottom: innerHeight } : sc.getBoundingClientRect();
    const d = st.y < r.top + 60 ? -1 : st.y > r.bottom - 60 ? 1 : 0;
    if (d) { const before = sc.scrollTop; sc.scrollTop += d * 8; if (sc.scrollTop !== before) place(); }
  }
  addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    st.x = e.clientX; st.y = e.clientY;
    if (!st.active) {
      if (Math.hypot(st.x - st.x0, st.y - st.y0) > 8) { if (st.touch) { clearTimeout(st.timer); st = null; } else start(); }
      if (!st || !st.active) return;
    }
    e.preventDefault(); place();
  }, { passive: false });
  box.addEventListener('touchmove', e => { if (st && st.active) e.preventDefault(); }, { passive: false });
  box.addEventListener('contextmenu', e => { if (st) e.preventDefault(); });
  const end = e => {
    if (!st || (e && e.pointerId !== st.id)) return;
    clearTimeout(st.timer); clearInterval(scrollT);
    const s0 = st; st = null;
    if (!s0.active) return;
    s0.el.classList.remove('dragging'); s0.el.style.transform = ''; box.classList.remove('sorting'); document.body.classList.remove('nosel');
    // le « clic » qui suit le lâcher ne doit pas ouvrir l'élément
    const stop = ev => { ev.stopPropagation(); ev.preventDefault(); removeEventListener('click', stop, true); };
    addEventListener('click', stop, true); setTimeout(() => removeEventListener('click', stop, true), 350);
    const to = items().indexOf(s0.el);
    box.__h = null; box.__sig = null;
    onMove(s0.from, to, s0.el);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

// ---------- Petits utilitaires ----------
function sheet(html) {
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<div>' + html + '</div>';
  s.addEventListener('click', e => { if (e.target === s || e.target.closest('.cancel')) s.remove(); });
  document.body.append(s); return s;
}
// Menu « ⋯ » : chaque action avec son icône et son nom écrit en toutes lettres.
// list = [{ i: icône, t: nom, s: précision, f: action, no: ne pas montrer, red: suppression }]
function menuSheet(title, list) {
  const L = list.filter(m => m && !m.no);
  const sh = sheet(`<p>${esc(title)}</p><div class="mnu">${L.map((m, k) => `<button type="button" data-mi="${k}"${m.red ? ' class="red"' : ''}><i>${m.i || ''}</i><span><b>${esc(m.t)}</b>${m.s ? `<small>${esc(m.s)}</small>` : ''}</span></button>`).join('')}</div><button type="button" class="cancel">Fermer</button>`);
  sh.addEventListener('click', e => { const b = e.target.closest('[data-mi]'); if (!b) return; sh.remove(); L[+b.dataset.mi].f(); });
  return sh;
}
// Un choix dans une liste (tri, filtre) : une ligne par possibilité, ✓ sur celle en cours. opts = [[valeur, nom, nombre]]
// Un bouton de liste « icône + nom + précision », à mettre dans <div class="mnu">
const mnuBtn = (cls, icon, t, s) => `<button type="button" class="${cls}"><i>${icon}</i><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
function pickSheet(title, opts, cur0, done) {
  const sh = sheet(`<p>${esc(title)}</p><div class="mnu">${opts.map(([k, l, n], i) => `<button type="button" data-pk="${i}" class="pk${k === cur0 ? ' on' : ''}" aria-pressed="${k === cur0}"><span><b>${esc(l)}</b></span>${n == null ? '' : `<em>${n}</em>`}<i>${k === cur0 ? '✓' : ''}</i></button>`).join('')}</div><button type="button" class="cancel">Fermer</button>`);
  sh.addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (!b) return; sh.remove(); haptic(); done(opts[+b.dataset.pk][0]); });
  return sh;
}
// Menus des pages : les boutons d'origine (repliés) gardent leur action, le menu les appelle
const ICO = { copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 6.5l2.5 2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/></svg>',
  sel: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.2 1.2L6.5 5M3 12l1.2 1.2L6.5 11M3 18l1.2 1.2L6.5 17"/></svg>', imp: '<svg viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>', star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>', song: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>', pin: '<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg>', dir: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', set: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>' };
const svgOf = sel => { const v = $(sel + ' svg'); return v ? v.outerHTML : ''; };
const PAGE_MENU = {
  song: () => [{ i: svgOf('#s-dup'), t: 'Dupliquer le chant', s: 'Une copie de la fiche, sans ses enregistrements', f: () => $('#s-dup').click() },
    { i: svgOf('#s-del'), t: 'Supprimer le chant', red: true, no: !canEdit((curSong() || {}).team), f: () => $('#s-del').click() }],
  set: () => { const s = curSet() || {}, ed = canEdit(s.team); return [{ i: svgOf('#set-dup'), t: s.template ? 'Dupliquer le modèle' : 'Dupliquer le set', s: 'Les mêmes chants, à la date du jour', no: !ed, f: () => $('#set-dup').click() },
    { i: ICO.star, t: 'Enregistrer comme modèle', s: 'Pour créer d\'autres sets avec les mêmes chants', no: !ed || !!s.template, f: () => $('#set-tpl').click() },
    { i: svgOf('#set-del'), t: s.template ? 'Supprimer le modèle' : 'Supprimer le set', red: true, no: !ed, f: () => $('#set-del').click() }]; },
  item: () => { const c = curItem() || {}; return [{ i: ICO.song, t: 'Voir la fiche du chant', s: 'Commune à tous les sets', no: !c.song, f: () => $('#it-open').click() },
    { i: svgOf('#it-del'), t: 'Retirer du set', s: c.song ? 'La fiche du chant reste dans la bibliothèque' : '', red: true, no: !c.it || !canEdit(c.it.team), f: () => $('#it-del').click() }]; }
};
document.querySelectorAll('[data-more]').forEach(b => { b.onclick = () => menuSheet({ song: 'Chant', set: 'Set', item: 'Chant du set' }[b.dataset.more], PAGE_MENU[b.dataset.more]()); });
function moreSync() { document.querySelectorAll('[data-more]').forEach(b => { if (!b.closest('.view').classList.contains('hidden')) b.classList.toggle('hidden', !PAGE_MENU[b.dataset.more]().some(m => !m.no)); }); }
// Remplace le contenu d'un élément seulement s'il a changé (pas de clignotement)
function html(el, s) { if (el.__h !== s) { el.__tok = el.__view = null; el.__i = 0; if (el.__io) { el.__io.disconnect(); el.__io = null; } el.innerHTML = s; el.__h = s; } }
// Longue liste (ex. 2 000 chants) : seules les 24 premières lignes sont créées tout de suite ; les
// suivantes s'ajoutent par paquets quand on approche du bas en défilant. Le navigateur n'a ainsi
// jamais des milliers d'éléments à mettre en page (ouverture, retour et recherche restent rapides).
// Variante paresseuse : n lignes, rowAt(i) fabrique le HTML d'une ligne ; sig = repère léger qui
// change quand la liste change (évite de fabriquer le HTML de milliers de lignes jamais affichées).
// view = ce qui est demandé (recherche, tri, thème…) : pareil → on reste au même endroit, sinon on repart du haut.
function htmlRowsLazy(el, n, rowAt, empty, sig, view) {
  if (el.__view !== view) { el.__rows = 0; if (el.__y) el.scrollTop = el.__y = 0; }
  if (n <= 120) { html(el, n ? Array.from({ length: n }, (_, i) => rowAt(i)).join('') : empty); el.__view = view; el.__i = n; return; }
  if (el.__h === sig) return;
  if (el.__io) { el.__io.disconnect(); el.__io = null; }
  const take = (a, b) => { let h = ''; for (let k = a; k < Math.min(b, n); k++) h += rowAt(k); return h; };
  let i = el.__i = Math.min(n, 24 + (el.__rows || 0)); // déjà descendu dans la liste : assez de lignes pour ne pas sauter
  el.innerHTML = take(0, i) + '<div class="morerows" aria-hidden="true"></div>'; el.__h = sig; el.__view = view;
  const tok = el.__tok = {}, sent = el.lastElementChild;
  const io = el.__io = new IntersectionObserver(ents => {
    if (el.__tok !== tok || !sent.isConnected || !ents.some(e => e.isIntersecting)) return;
    sent.insertAdjacentHTML('beforebegin', take(i, i + 80)); i = el.__i = Math.min(n, i + 80);
    if (i >= n) { sent.remove(); io.disconnect(); el.__io = null; }
    else { io.unobserve(sent); io.observe(sent); } // toujours en vue (défilement très rapide) : on continue
  }, { root: getComputedStyle(el).overflowY !== 'visible' ? el : null, rootMargin: '0px 0px 900px 0px' });
  io.observe(sent);
}
// Écrit une valeur dans un champ seulement si elle a changé (le curseur ne saute pas pendant la saisie)
function setV(sel, v) {
  const e = typeof sel === 'string' ? $(sel) : sel;
  v = v == null ? '' : String(v);
  if (e.value === v) return;
  if (composing && document.activeElement === e) { pendingRefresh = true; return; }
  let st = null, en = null;
  try { st = e.selectionStart; en = e.selectionEnd; } catch (er) {}
  if (document.activeElement === e && typeof st === 'number' && window.diff_match_patch) {
    // Texte modifié par quelqu'un d'autre pendant que j'écris : le curseur suit le texte
    dmp = dmp || new diff_match_patch();
    const diffs = dmp.diff_main(e.value, v);
    e.value = v;
    try { e.setSelectionRange(dmp.diff_xIndex(diffs, st), dmp.diff_xIndex(diffs, en)); } catch (er) {}
  } else e.value = v;
}
const parseDur = v => { const m = String(v || '').trim().match(/^(\d{1,3})(?:\s*[:h'.,]\s*(\d{1,2}))?$/); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : 0; };
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const dParse = iso => /^\d{4}-\d\d-\d\d$/.test(iso || '') ? new Date(iso + 'T12:00:00') : null;
const dShort = iso => { const d = dParse(iso); return d ? d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : ''; };
const dLong = iso => { const d = dParse(iso); return d ? d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : ''; };
function ago(t) {
  if (!t) return '';
  const s = (now() - t) / 1000;
  return s < 60 ? 'à l\'instant' : s < 3600 ? 'il y a ' + Math.round(s / 60) + ' min' : s < 86400 ? 'il y a ' + Math.round(s / 3600) + ' h' : 'le ' + new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
// « Modifié par Marie · il y a 5 min »
function modLine(o) {
  if (!o || !o._ts) return '';
  const t = Math.max(0, ...Object.entries(o._ts).filter(([k]) => k !== 'pos').map(([, v]) => +v || 0));
  if (t < 1e12) return '';
  const who = o.team && o._by ? (o._by === (user && user.id) ? 'toi' : memberName(o.team, o._by)) : '';
  return 'Modifié ' + (who ? 'par ' + who + ' · ' : '') + ago(t);
}

// ---------- Équipes ----------
let teams = [], members = [], isAdmin = pref('isAdmin', '') === '1';
try { const c = JSON.parse(pref('teams', '[]')); teams = c.teams || []; members = c.members || []; } catch (e) {}
let space = pref('space', '');
const teamOf = id => teams.find(t => t.id === id);
const myRole = team => !team ? 'admin' : (teamOf(team) || {}).role || '';
const canEdit = team => myRole(team) === 'admin';
const inSpace = o => (o.team || '') === space;
const memberName = (team, id) => { const m = members.find(x => x.team_id === team && x.user_id === id); return (m && m.name) || 'un membre'; };
// Une lecture à la fois : une réponse ancienne ne doit jamais remplacer une plus récente (une équipe tout juste rejointe
// passerait pour quittée, et ses documents seraient retirés). Terminé dès que les équipes sont connues ; la synchro suit.
let teamsAt = 0, teamsRun = null, teamsWait = null;
function loadTeams(membership) {
  if (!sb || !linked()) return Promise.resolve();
  if (teamsRun) {
    if (!teamsWait) teamsWait = { p: teamsRun.then(() => { const m = teamsWait.m; teamsWait = null; return loadTeams(m); }) };
    teamsWait.m = teamsWait.m || membership; return teamsWait.p;
  }
  return teamsRun = readTeams(membership).catch(e => console.warn('équipes', e)).then(() => { teamsRun = null; });
}
async function readTeams(membership) {
  const me = user.id;
  const [{ data: ms, error: e1 }, { data: ts, error: e2 }] = await Promise.all([
    sb.from('team_members').select('team_id,user_id,role,name,joined_at,tags,can_lead'), sb.from('teams').select('id,name,code')]);
  if (e1 || e2) { console.warn('équipes', e1 || e2); return; }
  const had = teams.map(t => t.id).sort().join(), was = JSON.stringify([teams, members, isAdmin, space]); teamsAt = Date.now();
  // administrateur de l'app : il voit toutes les équipes, comme responsable (sup = sans en être membre)
  try { const r = await sb.rpc('am_i_admin'); if (!r.error) { isAdmin = r.data === true; setPref('isAdmin', isAdmin ? '1' : ''); } } catch (e) {} // sans réponse : inchangé
  if (!user || user.id !== me) return; // déconnecté entre-temps
  members = ms; teams = ts.map(t => { const m = ms.find(x => x.team_id === t.id && x.user_id === user.id); return { ...t, role: m ? m.role : isAdmin ? 'admin' : undefined, sup: !m && isAdmin }; }).filter(t => t.role);
  setPref('teams', JSON.stringify({ teams, members }));
  if (space && !teamOf(space)) { space = ''; setPref('space', ''); }
  // Équipes quittées : on retire leurs documents de cet appareil
  let left = 0;
  for (const kind of Object.keys(MEM)) { const out = [...MEM[kind].values()].filter(o => o.team && !teamOf(o.team)); left += out.length; for (const o of out) MEM[kind].delete(o.id); if (out.length) { dataGen++; putMany(KIND_STORE[kind], [], out.map(o => o.id)).catch(() => {}); } }
  if (membership && had !== teams.map(t => t.id).sort().join()) { live(); sync(true).then(() => refreshUI(true)); left = 1; }
  if (left || was !== JSON.stringify([teams, members, isAdmin, space])) refreshUI(true);
}
function spaceName(id) { return id ? (teamOf(id) || {}).name || 'Équipe' : 'Mon espace'; }
function spaceSheet() {
  const list = [{ id: '', name: 'Mon espace', sub: 'Perso, visible par toi seul' }, ...teams.map(t => ({ id: t.id, name: t.name, sub: t.sup ? 'Équipe · accès administrateur' : t.role === 'admin' ? 'Équipe · responsable' : 'Équipe · musicien' }))];
  const sh = sheet('<p>Espace de travail</p><div class="pick"></div>'
    + (user ? '<button class="ok mk">+ Créer une équipe</button><button class="alt jn">Rejoindre une équipe avec un code</button>' + (space ? '<button class="alt mg">Gérer l\'équipe « ' + esc(spaceName(space)) + ' »</button>' : '')
      : '<small>Connecte-toi (Réglages, en haut à droite) pour créer ou rejoindre une équipe.</small>')
    + '<button class="cancel">Fermer</button>');
  sh.querySelector('.pick').innerHTML = list.map(x => `<button data-space="${esc(x.id)}" class="${x.id === space ? 'on' : ''}"><b>${esc(x.name)}</b><em>${esc(x.sub)}</em></button>`).join('');
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.space != null) { space = b.dataset.space; setPref('space', space); sh.remove(); nav = []; render(); }
    else if (b.classList.contains('mk')) { sh.remove(); teamForm('create'); }
    else if (b.classList.contains('jn')) { sh.remove(); teamForm('join'); }
    else if (b.classList.contains('mg')) { sh.remove(); manageTeam(space); }
  });
}
function teamForm(mode, code) {
  const sh = sheet(mode === 'create'
    ? '<p>Créer une équipe</p><input class="fld tn" placeholder="Nom de l\'équipe (ex. Louange Église X)" autocomplete="off"><input class="fld yn" placeholder="Ton prénom (visible par l\'équipe)" autocomplete="given-name"><small>Tu seras responsable de l\'équipe. Tu pourras ensuite inviter les membres avec un code.</small><button class="ok go">Créer</button><button class="cancel">Annuler</button>'
    : '<p>Rejoindre une équipe</p><input class="fld tc" placeholder="Code d\'invitation (6 caractères)" autocomplete="off" autocapitalize="characters"><input class="fld yn" placeholder="Ton prénom (visible par l\'équipe)" autocomplete="given-name"><button class="ok go">Rejoindre</button><button class="cancel">Annuler</button>');
  const yn = sh.querySelector('.yn'); yn.value = pref('myname', '');
  if (code) sh.querySelector('.tc').value = code;
  sh.querySelector('.go').onclick = async () => {
    const name = clean(yn.value), go = sh.querySelector('.go'); if (!name) { toast('Indique ton prénom'); return; }
    setPref('myname', name); go.disabled = true;
    const { data, error } = mode === 'create'
      ? await sb.rpc('create_team', { p_name: clean(sh.querySelector('.tn').value), p_member_name: name })
      : await sb.rpc('join_team', { p_code: clean(sh.querySelector('.tc').value), p_member_name: name });
    if (error) { go.disabled = false; toast(/code_invalide/.test(error.message) ? 'Code inconnu : vérifie-le auprès du responsable.' : 'Erreur : ' + errText(error)); return; }
    sh.remove();
    await loadTeams(true); roleTags(myRoles(), myRoles().includes('musicien') ? pref('instr', '').split(',').filter(Boolean) : []).catch(() => {});
    space = data.id; setPref('space', space); nav = []; render();
    toast(mode === 'create' ? 'Équipe « ' + data.name + ' » créée. Invite les membres depuis « Gérer l\'équipe ».' : 'Bienvenue dans « ' + data.name + ' » !');
    if (mode === 'create' && [...songs.values(), ...sets.values()].some(o => !o.team)) manageTeam(data.id, true);
  };
}
function inviteLink(t) { return location.origin + location.pathname + '#join=' + t.code; }
// Invitation avec QR code (dessiné sur l'appareil, rien n'est envoyé ailleurs)
let qrLibP = null;
const qrLib = () => window.qrcode ? Promise.resolve(window.qrcode) : qrLibP || (qrLibP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/qrcode.js?v=1'; s.onload = () => res(window.qrcode); s.onerror = () => { qrLibP = null; rej(new Error('qr')); }; document.head.append(s); }));
async function qrSvg(txt) {
  const q = (await qrLib())(0, 'M'); q.addData(txt); q.make();
  const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code d'invitation"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
async function inviteShare(t) {
  const text = `Rejoins l'équipe « ${t.name} » dans Sets & Notes : ouvre ce lien (ou entre le code ${t.code} dans « Rejoindre une équipe »).`;
  try { if (navigator.share) { await navigator.share({ title: t.name, text, url: inviteLink(t) }); return; } } catch (er) { if (er && er.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + inviteLink(t)); toast('Invitation copiée : colle-la dans un message.'); } catch (er) { toast('Code d\'invitation : ' + t.code); }
}
function inviteSheet(id) {
  const t = teamOf(id); if (!t) return;
  const sh = sheet(`<p>Inviter dans « ${esc(t.name)} »</p><div class="qrbox"><em>…</em></div><div class="code">${esc(t.code)}</div><small class="calsum">Fais scanner ce QR code avec l'appareil photo, ou donne le code.<br>App déjà installée ? « Mon espace » › « Rejoindre une équipe avec un code ».</small><button type="button" class="ok qrsh">Envoyer le lien</button><button class="cancel">Fermer</button>`);
  sh.classList.add('qrsheet');
  qrSvg(inviteLink(t)).then(v => { sh.querySelector('.qrbox').innerHTML = v; }).catch(() => { sh.querySelector('.qrbox').remove(); });
  sh.querySelector('.qrsh').onclick = () => inviteShare(t);
}
function manageTeam(id, offerTransfer) {
  const t = teamOf(id); if (!t) return;
  const admin = t.role === 'admin';
  const ms = members.filter(m => m.team_id === id).sort((a, b) => (a.role === b.role ? (a.name || '').localeCompare(b.name || '') : a.role === 'admin' ? -1 : 1));
  const sh = sheet(`<p></p>
    ${admin ? '<small>Nom de l\'équipe</small><input class="fld tn" autocomplete="off">' : ''}
    <small>Invitation : donne ce code ou partage le lien</small><div class="code"></div>
    <div class="row2"><button class="alt share">QR code et lien</button>${admin ? '<button class="alt renew">Nouveau code</button>' : ''}</div>
    <small>Membres (${ms.length})</small><div class="members"></div>
    ${t.sup ? '<small class="supnote">Tu gères cette équipe en tant qu\'administrateur de l\'app (tu n\'en es pas membre).</small>' : `<small>Mon prénom dans l'équipe</small><input class="fld yn" autocomplete="given-name">
    ${admin ? '<button class="alt tr">Transférer mes chants et sets perso dans l\'équipe</button>' : ''}
    <button class="danger leave">Quitter l'équipe</button>`}<button class="cancel">Fermer</button>`);
  sh.querySelector('p').textContent = t.name;
  sh.querySelector('.code').textContent = t.code;
  if (admin) sh.querySelector('.tn').value = t.name;
  if (sh.querySelector('.yn')) sh.querySelector('.yn').value = (ms.find(m => m.user_id === user.id) || {}).name || '';
  sh.querySelector('.members').innerHTML = ms.map(m => `<div class="mem"><span><b>${esc(m.name || 'Sans nom')}${m.user_id === user.id ? ' (toi)' : ''}</b><em>${m.role === 'admin' ? 'Responsable' : 'Musicien'}</em></span>${admin && m.user_id !== user.id ? `<button class="alt role" data-u="${m.user_id}" data-r="${m.role === 'admin' ? 'member' : 'admin'}">${m.role === 'admin' ? 'Passer musicien' : 'Passer responsable'}</button><button class="alt kick" data-u="${m.user_id}">Retirer</button>` : ''}</div>`).join('');
  if (admin) sh.querySelector('.tn').addEventListener('change', async e => {
    const { error } = await sb.from('teams').update({ name: clean(e.target.value) || t.name }).eq('id', id);
    if (error) toast('Erreur : ' + error.message); else { await loadTeams(); sh.querySelector('p').textContent = clean(e.target.value); }
  });
  if (sh.querySelector('.yn')) sh.querySelector('.yn').addEventListener('change', async e => {
    const name = clean(e.target.value); if (!name) return;
    setPref('myname', name);
    const { error } = await sb.rpc('set_my_name', { p_team: id, p_name: name });
    if (error) toast('Erreur : ' + error.message); else loadTeams();
  });
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('share')) {
      inviteSheet(id);
    } else if (b.classList.contains('renew')) {
      const { data, error } = await sb.rpc('renew_team_code', { p_team: id });
      if (error) toast('Erreur : ' + error.message); else { sh.querySelector('.code').textContent = data; await loadTeams(); toast('Nouveau code : l\'ancien ne marche plus.'); }
    } else if (b.classList.contains('role')) {
      const { error } = await sb.rpc('set_member_role', { p_team: id, p_user: b.dataset.u, p_role: b.dataset.r });
      if (error) toast(/dernier_responsable/.test(error.message) ? 'Il faut au moins un responsable.' : 'Erreur : ' + error.message);
      else { sh.remove(); await loadTeams(); manageTeam(id); }
    } else if (b.classList.contains('kick')) {
      ask('Retirer ce membre de l\'équipe ?', async () => {
        const { error } = await sb.from('team_members').delete().eq('team_id', id).eq('user_id', b.dataset.u);
        if (error) toast('Erreur : ' + error.message); else { sh.remove(); await loadTeams(); manageTeam(id); }
      }, 'Retirer');
    } else if (b.classList.contains('tr')) {
      sh.remove(); transferToTeam(id);
    } else if (b.classList.contains('leave')) {
      const admins = ms.filter(m => m.role === 'admin').length;
      if (admin && admins <= 1 && ms.length > 1) { toast('Nomme d\'abord un autre responsable avant de quitter l\'équipe.'); return; }
      ask('Quitter l\'équipe « ' + t.name + ' » ? Ses chants et sets disparaîtront de tes appareils.', async () => {
        const { error } = await sb.from('team_members').delete().eq('team_id', id).eq('user_id', user.id);
        if (error) { toast('Erreur : ' + error.message); return; }
        sh.remove(); space = ''; setPref('space', ''); await loadTeams(); nav = []; render();
      }, 'Quitter l\'équipe');
    }
  });
  if (offerTransfer) setTimeout(() => ask('Transférer tes chants et sets perso dans l\'équipe « ' + t.name + ' » ? Toute l\'équipe pourra les voir.', () => transferToTeam(id), 'Transférer'), 300);
}
function transferToTeam(id) {
  let n = 0;
  for (const kind of ['song', 'set', 'item', 'rec']) for (const o of MEM[kind].values()) if (!o.team) { o.team = id; edit(kind, o, {}); n++; }
  space = id; setPref('space', space); nav = []; render();
  toast(n ? 'Chants et sets transférés dans l\'équipe.' : 'Rien à transférer.');
}
// Lien d'invitation : https://…/Notes/#join=CODE
function readJoinLink() {
  const code = (location.hash.match(/join=([A-Za-z0-9]{4,12})/) || [])[1];
  if (code) { setPref('pendingJoin', code.toUpperCase()); history.replaceState(null, '', location.pathname + location.search); }
  return !!code;
}
readJoinLink();
addEventListener('hashchange', () => { if (readJoinLink()) checkPendingJoin(); });
function checkPendingJoin() {
  const code = pref('pendingJoin', ''); if (!code) return;
  if (!user) { if (!document.querySelector('.sheet:not(.ytminimode):not(.floatmini)')) cloudSheet(); toast('Pour rejoindre l\'équipe, crée ton compte (ou connecte-toi). L\'invitation s\'ouvrira ensuite.'); return; }
  setPref('pendingJoin', '');
  if (!teams.some(t => t.code === code)) teamForm('join', code);
}

// ---------- Données dérivées ----------
const itemsOf = setId => [...items.values()].filter(i => i.setId === setId).sort((a, b) => (a.pos - b.pos) || a.id.localeCompare(b.id));
// Chant auquel appartient un enregistrement (fiche du chant, ou chant d'un set)
const recSong = r => !r ? null : songs.has(r.parentId) ? r.parentId : (items.get(r.parentId) || {}).songId || null;
// L'enregistrement officiel d'un chant (un seul) : la version de référence de l'équipe
const officialOf = songId => songId ? [...recDocs.values()].filter(r => r.official && !r.part && !r.video && recSong(r) === songId).sort((a, b) => (b._ts && b._ts.official || 0) - (a._ts && a._ts.official || 0))[0] || null : null;
function setOfficial(r, on) {
  if (on) for (const o of [...recDocs.values()]) if (o !== r && o.official && recSong(o) === recSong(r)) edit('rec', o, { official: false });
  edit('rec', r, { official: !!on });
  refreshUI(true);
}
const recsOf = parentId => [...recDocs.values()].filter(r => r.parentId === parentId && !r.video).sort((a, b) => (a.at || 0) - (b.at || 0));
const itemTitle = it => clean((songs.get(it.songId) || {}).title || it.title || '') || 'Chant supprimé';
// Version choisie pour ce chant du set (« Acoustique », « Noël »…) ; sinon la version d'origine
const verOf = (song, id) => (song && id && (song.versions || []).find(v => v.id === id)) || null;
const itemVer = it => verOf(songs.get(it.songId), it.vid); // vid : version choisie (« ver » est réservé à la synchro)
const itemKey = it => it.key || (itemVer(it) || {}).key || (songs.get(it.songId) || {}).key || '';
const itemSt = it => { if (it.struct) return it.struct; const v = itemVer(it); return v && (v.struct || []).length ? v.struct : (songs.get(it.songId) || {}).struct || []; };
const pnoteOf = parentId => user ? pnotes.get('pn-' + user.id + '-' + parentId) : null;
// Durée d'un chant du set : celle de la fiche, sinon celle de la fiche séquence, sinon une
// estimation (tempo × structure : 8 mesures par partie, 4 pour intro, tag et fin ; 4 min par défaut).
function itemDur(it) {
  const song = songs.get(it.songId) || {};
  if (song.dur) return { d: song.dur, est: false };
  const q = song.abseq && parseDur(song.abseq.dur || ''); if (q) return { d: q, est: false };
  const bpm = parseFloat(song.bpm) || 0, st = itemSt(it), beats = parseInt(song.sig, 10) || 4;
  if (bpm >= 40 && st.length) { const bars = st.reduce((n, x) => n + (/^(I|Tag|Fin)$/.test(x.t) ? 4 : 8), 0); return { d: Math.max(90, Math.min(600, bars * beats * 60 / bpm)), est: true }; }
  return { d: 240, est: true };
}
const minTxt = sec => Math.max(1, Math.round(sec / 60)) + ' min';
// Parties du set avec leur durée : [{ name, its, d, est }] (la 1re peut être sans nom)
function setGroups(set) {
  const g = [];
  itemsOf(set.id).forEach(it => { const n = clean(it.sec || ''); if (n || !g.length) g.push({ name: n, its: [], d: 0, est: false }); const x = itemDur(it), cur = g[g.length - 1]; cur.its.push(it); cur.d += x.d; cur.est = cur.est || x.est; });
  return g;
}
function setSummary(set) {
  const its = itemsOf(set.id); let tot = 0, est = false;
  for (const it of its) { const x = itemDur(it); tot += x.d; est = est || x.est; }
  const over = set.slot && tot > set.slot * 60 + 59;
  return its.length + (its.length > 1 ? ' chants' : ' chant') + (its.length ? ' · ' + (est ? '≈ ' : '~') + minTxt(tot) + (set.slot ? ' / ' + set.slot + ' min prévues' + (over ? ' ⚠' : '') : '') : '');
}
// Détail des durées : par partie et par chant, heure de fin estimée, créneaux prévus
function durSheet(set) {
  const ed = canEdit(set.team);
  const draw = () => {
    const g = setGroups(set), tot = g.reduce((n, x) => n + x.d, 0), slots = set.slots || {};
    const end = /^\d\d:\d\d$/.test(set.time || '') ? (() => { const [h, m] = set.time.split(':').map(Number), t = h * 60 + m + Math.round(tot / 60); return String(Math.floor(t / 60) % 24).padStart(2, '0') + 'h' + String(t % 60).padStart(2, '0'); })() : '';
    html(sh.querySelector('.dulist'), g.map(x => {
      const sl = x.name && slots[x.name], over = sl && x.d > sl * 60 + 59;
      return (x.name ? `<div class="dusec${over ? ' over' : ''}"><b>${esc(x.name)}</b><span>${x.est ? '≈ ' : ''}${minTxt(x.d)}${sl ? ' / ' + sl + ' min' + (over ? ' ⚠' : '') : ''}</span>${ed ? `<button type="button" class="duslot" data-sec="${esc(x.name)}">${sl ? 'Créneau' : '+ Créneau'}</button>` : ''}</div>` : '')
        + x.its.map(it => { const y = itemDur(it); return `<button type="button" class="durow${y.est ? ' est' : ''}" data-it="${esc(it.id)}"><span>${esc(itemTitle(it))}</span><i>${y.est ? '≈ ' : ''}${fmt(y.d)}</i></button>`; }).join('');
    }).join(''));
    const over = set.slot && tot > set.slot * 60 + 59;
    html(sh.querySelector('.dutot'), `<b>Total : ${g.some(x => x.est) ? '≈ ' : ''}${minTxt(tot)}</b>${set.slot ? `<span class="${over ? 'over' : ''}">Prévu : ${set.slot} min${over ? ' · dépasse de ' + minTxt(tot - set.slot * 60) : ''}</span>` : ''}${end ? `<span>Début ${set.time.replace(':', 'h')} → fin vers ${end}</span>` : ''}`);
  };
  const sh = sheet(`<p>Durée du set</p><div class="dutot"></div><div class="dulist"></div>
    <small class="rqh">≈ : durée estimée d'après le tempo et la structure. Touche un chant pour noter sa vraie durée (elle sert aussi au minuteur du mode scène).</small>
    ${ed ? '<button type="button" class="alt duset">Durée prévue pour tout le set</button>' : ''}<button class="cancel">Fermer</button>`);
  sh.classList.add('dursh'); draw();
  const minSheet = (title, v, save) => valueSheet(title, v ? String(v) : '', { placeholder: 'en minutes, ex. 30', type: 'number', clear: 'Pas de créneau' }, val => { const n = Math.round(parseFloat(val) || 0); save(n > 0 ? Math.min(600, n) : null); draw(); drawItems(set); });
  sh.addEventListener('click', e => {
    const r = e.target.closest('.durow');
    if (r) {
      const it = items.get(r.dataset.it), song = it && songs.get(it.songId); if (!song) return;
      if (!canEdit(song.team)) { toast('Seul un responsable peut changer la durée de ce chant.'); return; }
      valueSheet('Durée de « ' + itemTitle(it) + ' »', song.dur ? fmt(song.dur) : '', { placeholder: 'ex. 4:30' }, val => { edit('song', song, { dur: parseDur(val) || 0 }); draw(); drawItems(set); });
      return;
    }
    const b = e.target.closest('.duslot');
    if (b) { const n = b.dataset.sec; minSheet('Créneau prévu : ' + n, (set.slots || {})[n], v => { const o = { ...(set.slots || {}) }; if (v) o[n] = v; else delete o[n]; edit('set', set, { slots: o }); }); return; }
    if (e.target.closest('.duset')) minSheet('Durée prévue pour le set', set.slot, v => edit('set', set, { slot: v }));
  });
}
const STYLES = ['Louange', 'Adoration', 'Gospel', 'Pop', 'Rock', 'Ballade', 'Shuffle', 'Reggae', 'Afro', 'Zouk', 'Kompa', 'Latino', 'Hymne', 'Acoustique', 'Soul', 'Funk', 'Rapide', 'Lent'];
function refreshStyles() {
  const s = new Set([...STYLES, ...[...songs.values()].map(x => clean(x.style || '')).filter(Boolean)]);
  html($('#styles'), [...s].map(v => `<option value="${esc(v)}">`).join(''));
}
const fatDocs = []; // fiches encore gardées en double sur l'appareil (jusqu'à la v202)
async function loadDocs() {
  const kinds = Object.keys(MEM), lists = await Promise.all(kinds.map(k => all(KIND_STORE[k])));
  kinds.forEach((kind, i) => {
    MEM[kind].clear();
    for (const o of lists[i]) {
      if (o.deleted) { if (o.dirty) tombs.set(o.id, { kind, o }); continue; } // suppression à envoyer
      if (o.base && !o.dirty) { delete o.base; fatDocs.push([kind, o]); }
      MEM[kind].set(o.id, o);
    }
  });
  dataGen++; refreshStyles();
}
// Une seule fois après la mise à jour, quand l'app est au repos : ces fiches sont réécrites sans leur double
// (moitié moins de place, ouverture plus rapide). Une fiche modifiée ici garde sa version commune, elle.
async function slimDocs() {
  const by = new Map(); for (const [kind, o] of fatDocs.splice(0)) if (MEM[kind].get(o.id) === o) { if (!by.has(kind)) by.set(kind, []); by.get(kind).push(o); }
  for (const [kind, l] of by) for (let i = 0; i < l.length; i += 250) { await putMany(KIND_STORE[kind], l.slice(i, i + 250).filter(o => MEM[kind].get(o.id) === o)); await new Promise(r => setTimeout(r, 60)); }
  noteGen++;
  await tx('notes', 'readwrite', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; const n = c.value; if (n.base && !n.dirty) { delete n.base; c.update(n); } c.continue(); }; });
}
// Conversion des données de l'ancienne version (une seule fois)
async function migrateLocal() {
  if (pref('schema', '') === '3') return;
  const tsOf = o => o.synced != null && o.synced === o.updated ? 1 : (o.updated || Date.now());
  const mk = (id, f, t, team = null) => ({ id, ...f, team, _ts: Object.fromEntries(Object.keys(f).map(k => [k, t])), ver: 0, dirty: t !== 1, seq: 0 });
  for (const n of await all('notes')) {
    if (n._ts) continue;
    if (n.deleted) { if (n.synced) await put('notes', { id: n.id, deleted: true, dirty: true, ver: 0, _ts: {} }); else await del('notes', n.id); continue; }
    await put('notes', mk(n.id, { title: n.title || '', html: n.html || '', text: n.text || '', recs: n.recs || 0, edited: n.updated || Date.now() }, tsOf(n)));
  }
  for (const s of await all('songs')) {
    if (s._ts) continue;
    const t = tsOf(s);
    if (s.deleted) { if (s.synced) await put('songs', { id: s.id, deleted: true, dirty: true, ver: 0, _ts: {} }); else await del('songs', s.id); continue; }
    for (const r of s.recs || []) await put('recs', mk(r.id, { parentId: s.id, title: r.title || '', d: r.d || 0, owner: null, at: t }, t));
    await put('songs', mk(s.id, { title: s.title || '', artist: s.artist || '', key: s.key || '', bpm: s.bpm || '', sig: s.sig || '', dur: s.dur || 0, style: s.style || '', struct: s.struct || [], links: s.links || '', notes: s.notes || '' }, t));
  }
  for (const s of await all('sets')) {
    if (s._ts) continue;
    const t = tsOf(s);
    if (s.deleted) { if (s.synced) await put('sets', { id: s.id, deleted: true, dirty: true, ver: 0, _ts: {} }); else await del('sets', s.id); continue; }
    (s.items || []).forEach((it, i) => {
      put('items', mk(it.id, { setId: s.id, songId: it.songId, title: it.title || '', key: it.key || null, struct: it.struct || null, lead: it.lead || '', note: it.note || '', pos: i }, t));
      for (const r of it.recs || []) put('recs', mk(r.id, { parentId: it.id, title: r.title || '', d: r.d || 0, owner: null, at: t }, t));
    });
    await put('sets', mk(s.id, { name: s.name || '', date: s.date || '', notes: s.notes || '' }, t));
  }
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('pull:')) localStorage.removeItem(k); } catch (e) {}
  setPref('schema', '3');
}

// ---------- Rafraîchissement de l'écran après une modification reçue ----------
function refreshUI(force) {
  const kinds = new Set(changedKinds); changedKinds.clear();
  if (!force && !kinds.size) return;
  if (kinds.has('rec') && user && [...recDocs.values()].some(r => r.video && r.want && Object.keys(r.want).length && !r.deleted)) { clearTimeout(refreshUI.vt); refreshUI.vt = setTimeout(() => vtRun(), 1500); } // demande de copie venue d'un autre appareil
  if (force || kinds.has('rec')) { wildBadge(); const ib = document.querySelector('.sheet .inbox:not(.wild)'); if (ib && !(playing && ib.contains(playing.chip)) && ib.querySelectorAll('.rec').length !== inboxRecs().length) drawInbox(); }
  if (force || kinds.has('pnote') || kinds.has('set') || kinds.has('rsvp')) rehRefresh();
  if (force || kinds.has('song') || kinds.has('item') || kinds.has('pnote')) document.querySelectorAll('.sheet').forEach(x => { if (x.__rh) try { x.__rh(); } catch (e) {} });
  if (force || kinds.has('rec')) document.querySelectorAll('.sheet.prsh,.sheet.mksh').forEach(x => x.__pr && x.__pr());
  if ([...kinds].some(k => k === 'song')) refreshStyles();
  if (cur && !$('#editor').classList.contains('hidden') && (force || kinds.has('rec'))) renderVids($('#n-vcam'), cur.id);
  const t = topNav();
  if (!t) {
    if ($('#list').classList.contains('hidden')) return;
    if (force || (tab === 'notes' ? kinds.has('note') : [...kinds].some(k => k !== 'note' && k !== 'pnote' && k !== 'rsvp'))) renderTab();
    return;
  }
  if (t.v === 'editor') return;
  render();
}

// ---------- Navigation entre écrans ----------
const VIEWS = ['list', 'editor', 'song', 'set', 'item', 'stage', 'chords', 'cpedit'];
function showView(v) { VIEWS.forEach(x => $('#' + x).classList.toggle('hidden', x !== v)); if (typeof recFabSync === 'function') setTimeout(recFabSync); if (typeof syncBarColor === 'function') syncBarColor(); }
// En-tête de l'accueil qui se compacte quand on fait défiler la liste (avec une marge pour éviter
// les allers-retours) ; une seule lecture par image.
{ let ticking = false, cpt = false; const g = $('#grid');
  g.addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; if (!g.clientHeight) return; const y = g.__y = g.scrollTop; g.__rows = y ? Math.ceil((g.__i || 0) * (y + g.clientHeight) / g.scrollHeight) : 0; const want = cpt ? y > 6 : y > 56 && g.scrollHeight - g.clientHeight > 190; if (want !== cpt) { cpt = want; $('#list').classList.toggle('compact', cpt); } }); }, { passive: true }); }
const topNav = () => nav[nav.length - 1];
const scrollerOf = v => $('#' + v + ' .scroller') || $('#' + v + ' .stmain');
async function go(v, params) {
  await flush();
  const t = topNav(); if (t) t.scroll = scrollerOf(t.v).scrollTop;
  nav.push({ v, ...params }); render(true);
}
async function goBack() {
  if (rec) await stopRec();
  await flush();
  const t = nav.pop();
  if (t && t.v === 'stage') closeStage();
  if (t && t.v === 'song') { const s = songs.get(t.id); if (s && !s.ver && !clean(s.title || '') && !s.artist && !s.key && !(s.struct || []).length && !recsOf(s.id).length && !s.notes && !s.links && ![...items.values()].some(i => i.songId === s.id)) remove('song', s); }
  if (t && t.v === 'set') { const s = sets.get(t.id); if (s && !s.ver && !clean(s.name || '') && !itemsOf(s.id).length && !s.notes) remove('set', s); }
  render();
}
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', goBack));
// ---------- Balayer pour naviguer ----------
// Accueil : onglet suivant / précédent. Sous-pages : balayer vers la droite = retour
// (depuis le bord gauche, ça marche partout, même dans le texte d'une note). Chant d'un set et
// ses accords : chant suivant / précédent (sur le premier chant, vers la droite = retour).
// Pas de balayage sur les champs de saisie, curseurs, barres de lecture et zones qui défilent
// horizontalement.
const SWIPE_SKIP = 'input,textarea,select,[contenteditable="true"],.wkbar,.abar,.rhbar,.tr,.cpkeys,.dragging,.nodrag,.noswipe,.metro,input[type=range]';
function hScrollable(el, stop) {
  for (; el && el !== stop && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 4) { const o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return true; }
  }
  return false;
}
// Attache le geste à une zone. decide(dx, edge) renvoie { run, peek } (ou rien) : run = l'action ;
// peek = l'écran qui apparaît dessous pendant un retour (comme sur iPhone). Sans peek, la page
// glisse comme un carrousel : l'ancienne sort d'un côté, la nouvelle entre de l'autre.
const EASE_OUT = 'cubic-bezier(.22,.9,.24,1)';
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function swipeNav(zone, decide, el, ok = () => true, skip = SWIPE_SKIP) {
  let g = null, busy = false;
  const W = () => innerWidth || 390;
  const style = (v, tr, x, extra = {}) => { if (!v) return; v.style.transition = tr; v.style.transform = x == null ? '' : `translate3d(${x}px,0,0)`; Object.assign(v.style, extra); };
  const clear = v => { if (!v) return; for (const k of ['transition', 'transform', 'opacity', 'boxShadow', 'zIndex', 'background', 'filter', 'willChange']) v.style[k] = ''; v.classList.remove('peeking'); };
  function paint(dx) {
    const v = g.v; if (!v) return;
    const d = g.dec, w = W();
    if (!d) { style(v, 'none', dx * 0.18); return; } // rien de ce côté : la page résiste
    if (d.peek) {
      const x = Math.max(0, dx), f = Math.min(1, x / w);
      if (!g.peekOn) { g.peekOn = true; d.peek.classList.remove('hidden'); d.peek.classList.add('peeking'); d.peek.style.zIndex = '0'; v.style.zIndex = '2'; v.style.background = 'var(--bg)'; }
      style(v, 'none', x, { boxShadow: '-10px 0 28px rgba(0,0,0,' + (0.22 * (1 - f)).toFixed(3) + ')' });
      style(d.peek, 'none', -0.3 * w * (1 - f), { filter: 'brightness(' + (0.86 + 0.14 * f).toFixed(3) + ')' });
    } else style(v, 'none', dx, { opacity: String(1 - Math.min(0.4, Math.abs(dx) / w * 0.6)) });
  }
  function hidePeek(d) { if (d && d.peek && g && g.peekOn) { d.peek.classList.add('hidden'); clear(d.peek); } }
  zone.addEventListener('touchstart', e => {
    g = null;
    if (busy || e.touches.length !== 1 || !ok() || document.body.classList.contains('nosel')) return;
    const t = e.touches[0], edge = t.clientX < 28;
    if (!edge && (e.target.closest(skip) || hScrollable(e.target, zone))) return;
    g = { x: t.clientX, y: t.clientY, t: Date.now(), edge, lock: 0, dx: 0, lx: t.clientX, lt: Date.now(), vx: 0 };
  }, { passive: true });
  zone.addEventListener('touchmove', e => {
    if (!g) return;
    if (document.body.classList.contains('nosel')) { cancel(); return; } // glisser-déposer en cours
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.lock) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } // défilement vertical
      if (!(Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4)) return;
      g.v = el(); g.lock = 1; g.dir = Math.sign(dx); g.dec = decide(dx, g.edge) || null;
      if (g.v) g.v.style.willChange = 'transform';
    }
    if (window.getSelection && String(getSelection()).length && !(document.activeElement && document.activeElement.matches('input,textarea'))) { cancel(); return; }
    // changement de sens : on réévalue l'action (retour ↔ chant suivant)
    if (Math.sign(dx) && Math.sign(dx) !== g.dir) { hidePeek(g.dec); g.peekOn = false; const v = g.v; if (v) { v.style.zIndex = ''; v.style.boxShadow = ''; } g.dir = Math.sign(dx); g.dec = decide(dx, g.edge) || null; }
    const now = Date.now(); g.vx = (t.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = t.clientX; g.lt = now;
    g.dx = dx; paint(dx);
  }, { passive: true });
  function cancel() {
    if (!g) return;
    const v = g.v, d = g.dec, peekOn = g.peekOn; g = null;
    if (!v) return;
    const tr = `transform .3s ${EASE_OUT}, opacity .3s, box-shadow .3s, filter .3s`;
    style(v, tr, 0, { opacity: '', boxShadow: '0 0 0 rgba(0,0,0,0)' });
    if (d && d.peek && peekOn) style(d.peek, tr, -0.3 * W(), { filter: 'brightness(.86)' });
    busy = true;
    setTimeout(() => { clear(v); if (d && d.peek && peekOn) { d.peek.classList.add('hidden'); clear(d.peek); } busy = false; }, 310);
  }
  zone.addEventListener('touchend', () => {
    if (!g || !g.lock) { g = null; return; }
    // un balayage n'est pas un toucher : on ignore le « clic » qui peut suivre (bouton, titre repliable…)
    const block = e => { if (!e.isTrusted) return; e.preventDefault(); e.stopPropagation(); };
    addEventListener('click', block, true); setTimeout(() => removeEventListener('click', block, true), 350);
    const dx = g.dx, d = g.dec, w = W();
    const flick = Math.abs(g.vx) > 0.45 && Math.sign(g.vx) === Math.sign(dx);
    if (!d || !(Math.abs(dx) > w * 0.33 || (flick && Math.abs(dx) > 30))) { cancel(); return; }
    const v = g.v, peekOn = g.peekOn; g = null; busy = true;
    if (!v) { busy = false; d.run(); return; }
    haptic();
    // durée selon la vitesse du geste : un geste rapide finit vite
    const ms = reduceMotion() ? 0 : Math.round(Math.max(170, Math.min(300, (w - Math.abs(dx)) / Math.max(1.2, Math.abs(flick ? 1.6 : 1.2))))), tr = `transform ${ms}ms ${EASE_OUT}, opacity ${ms}ms, box-shadow ${ms}ms, filter ${ms}ms`;
    if (d.peek) {
      if (!peekOn) paint(1);
      style(v, tr, w, { boxShadow: '-10px 0 28px rgba(0,0,0,0)' });
      style(d.peek, tr, 0, { filter: 'brightness(1)' });
      setTimeout(async () => {
        clear(v); v.classList.add('noanim'); clear(d.peek); d.peek.classList.add('noanim');
        await d.run();
        setTimeout(() => { v.classList.remove('noanim'); d.peek.classList.remove('noanim'); busy = false; }, 60);
      }, ms);
    } else {
      const out = dx < 0 ? -w : w;
      style(v, tr, out, { opacity: '0.3' });
      setTimeout(async () => {
        const v0 = v; style(v0, 'none', null, { opacity: '' });
        await d.run();
        const nv = el() || v0;
        style(nv, 'none', -out * 0.6, { opacity: '0.3' }); void nv.offsetWidth;
        const ms2 = reduceMotion() ? 0 : 260;
        style(nv, `transform ${ms2}ms ${EASE_OUT}, opacity ${ms2}ms`, 0, { opacity: '1' });
        setTimeout(() => { clear(nv); if (nv !== v0) clear(v0); busy = false; }, ms2 + 20);
      }, ms);
    }
  }, { passive: true });
  zone.addEventListener('touchcancel', cancel, { passive: true });
}
const TABS = ['sets', 'songs', 'members', 'notes'];
const curView = () => VIEWS.find(v => !$('#' + v).classList.contains('hidden'));
// Chant voisin dans le set (fiche du chant du set ou accords ouverts depuis un set)
function siblingItem(dir) {
  const t = topNav(); if (!t || !t.item || !['item', 'chords'].includes(t.v)) return null;
  const it = items.get(t.item); if (!it) return null;
  const its = itemsOf(it.setId), j = its.findIndex(x => x.id === it.id) + dir, nx = its[j];
  if (!nx || (t.v === 'chords' && !songs.get(nx.songId))) return null;
  return async () => {
    await flush();
    t.item = nx.id; if (t.v === 'chords') t.id = nx.songId;
    render(true); const sc = scrollerOf(t.v); if (sc) sc.scrollTop = 0;
    toast((j + 1) + ' / ' + its.length + ' · ' + itemTitle(nx));
  };
}
swipeNav(document.body, (dx, edge) => {
  const v = curView();
  if (!v || v === 'stage' || v === 'shared') return null;
  if (v === 'list') {
    const tabs = TABS.filter(x => !document.querySelector(`.tabs [data-tab="${x}"]`).classList.contains('hidden'));
    const i = tabs.indexOf(tab) + (dx < 0 ? 1 : -1);
    return i >= 0 && i < tabs.length ? { run: () => document.querySelector(`.tabs [data-tab="${tabs[i]}"]`).click() } : null;
  }
  if (dx > 0 && v === 'editor') return { run: () => $('#back').click(), peek: $('#list') };
  if ((v === 'item' || v === 'chords') && !edge) { const s = siblingItem(dx < 0 ? 1 : -1); if (s) return { run: s }; }
  if (dx <= 0 || v === 'editor') return null;
  const pv = (nav[nav.length - 2] || {}).v || 'list';
  return { run: () => goBack(), peek: pv !== v ? $('#' + pv) : null };
}, () => { const v = curView(); return v ? $('#' + v) : null; }, () => !document.querySelector('.sheet:not(.ytminimode):not(.floatmini)'));
// Bouton retour du téléphone (Android, navigateur) : des entrées « garde » dans l'historique
// interceptent le retour ; on ferme alors la fenêtre ouverte ou on revient à l'écran précédent.
// Sur l'accueil (onglet Sets), il faut appuyer deux fois pour quitter.
// Chrome ignore les entrées ajoutées sans geste de l'utilisateur (l'app se fermerait au 1er appui) :
// les gardes sont donc posées au toucher, avec une réserve de 2 pour enchaîner plusieurs retours.
let exitArmed = 0, popIgnore = false;
const guardDepth = () => (history.state && history.state.app === 'in' && history.state.d) || 0;
function guardFill(force) {
  try { for (let d = guardDepth(); d < 2; d++) history.pushState({ app: 'in', d: d + 1 }, ''); } catch (e) {}
}
try { if (!history.state || !history.state.app) history.replaceState({ app: 'root' }, ''); } catch (e) {}
for (const ev of ['pointerup', 'keydown', 'touchend', 'click']) addEventListener(ev, () => { if (guardDepth() < 2 && (!navigator.userActivation || navigator.userActivation.isActive)) guardFill(); }, { capture: true, passive: true });
addEventListener('popstate', async () => {
  if (popIgnore) { popIgnore = false; return; }
  const depth = guardDepth();
  const shs = document.querySelectorAll('.sheet:not(.ytminimode):not(.floatmini)');
  let done = true;
  if (shs.length) { const sh = shs[shs.length - 1], c = sh.querySelector('.cancel'); if (c) c.click(); else sh.remove(); }
  else if (!$('#editor').classList.contains('hidden')) $('#back').click();
  else if (nav.length) await goBack();
  else if (tab !== 'sets') { tab = 'sets'; setPref('tab', tab); $('#q').value = ''; renderTab(); }
  else done = false;
  if (done) { haptic(); exitArmed = 0; if (!depth) guardFill(); return; }
  // Accueil : 1er appui → message ; on se place sur la toute première entrée pour que le 2e appui
  // (dans les 2,5 s) ferme l'app. Sinon, la garde revient au prochain toucher.
  exitArmed = Date.now();
  toast('Appuie encore sur retour pour quitter');
  if (depth) { popIgnore = true; history.go(-depth); }
});
// Thème : l'identité Maranatha (logo, brun et or, titres élégants) seulement dans l'espace
// de l'équipe Maranatha ; ailleurs, le thème général de l'app (graphite et or champagne).
const isMarTeam = id => { const t = id && teamOf(id); return !!t && /maranatha/i.test(t.name || ''); };
let marFont = false;
function setTheme(team) {
  const mar = isMarTeam(team);
  // police élégante de l'espace Maranatha : chargée seulement quand on y entre
  if (mar && !marFont) { marFont = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Marcellus&display=swap'; document.head.append(l); }
  if (document.body.classList.contains('mar') === mar) return;
  document.body.classList.toggle('mar', mar);
  syncBarColor();
}
// Couleur de la barre d'état (téléphone) : celle du fond de l'écran affiché (noir en mode scène)
let barColor = '';
function syncBarColor() {
  const stage = !$('#stage').classList.contains('hidden');
  const c = stage ? '#000000' : getComputedStyle(document.body).backgroundColor;
  if (c === barColor) return; barColor = c;
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.remove());
  const m = document.createElement('meta'); m.name = 'theme-color'; m.content = c; document.head.append(m);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => setTimeout(syncBarColor));
function render(fresh) {
  const t = topNav();
  if (!t) { setTheme(tab === 'notes' ? null : space || null); showView('list'); renderTab(); return; }
  const doc = ['song', 'chords', 'cpedit'].includes(t.v) ? songs.get(t.id) : sets.get(t.id);
  if (!doc) { nav.pop(); toast('Cet élément a été supprimé.'); return render(); }
  setTheme(doc.team);
  showView(t.v);
  const prev = nav[nav.length - 2];
  if (t.v !== 'stage') $('#' + t.v + ' [data-back] span').textContent = !prev ? { sets: 'Sets', songs: 'Chants', notes: 'Notes' }[tab] : { set: 'Set', song: 'Chant', item: 'Retour', chords: 'Accords', cpedit: 'Retour' }[prev.v] || 'Retour';
  const ed = canEdit(doc.team);
  $('#' + t.v).classList.toggle('ro', !ed);
  $('#' + t.v).querySelectorAll('.form input, .form textarea, .form select, .form .fld').forEach(e => { if (!e.closest('.mine')) e.disabled = !ed; });
  ({ song: renderSong, set: renderSet, item: renderItem, stage: renderStage, chords: renderChords, cpedit: renderCpEdit })[t.v](t);
  if (fresh) scrollerOf(t.v).scrollTop = 0;
  rememberPlace(t.v === 'stage' ? { v: 'set', id: t.id } : t.v === 'cpedit' ? null : { v: t.v, id: t.id, item: t.item || null });
  undoUI(); moreSync();
}

// ---------- Accueil : onglets ----------
function renderTab() {
  // onglet Membres : seulement dans un espace partagé (équipe)
  const teamSpace = !!(space && teamOf(space));
  $('.tabs [data-tab="members"]').classList.toggle('hidden', !teamSpace);
  if (tab === 'members' && !teamSpace) { tab = 'sets'; setPref('tab', tab); }
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#h1').textContent = { sets: 'Sets', songs: 'Chants', notes: 'Notes', members: 'Membres' }[tab];
  $('#space').classList.toggle('hidden', tab === 'notes' || (!user && !teams.length));
  $('#space span').textContent = spaceName(space);
  $('#q').placeholder = { sets: 'Rechercher un set ou un chant', songs: 'Titre, auteur, paroles…', notes: 'Rechercher une note', members: 'Rechercher un membre' }[tab];
  $('#new').setAttribute('aria-label', { sets: 'Nouveau set', songs: 'Nouveau chant', notes: 'Nouvelle note', members: 'Inviter' }[tab]);
  $('#new').classList.toggle('hidden', tab === 'members' || (tab !== 'notes' && !canEdit(space || null)));
  // boutons à côté de la recherche : trier et ⋯ pour les chants, filtrer pour les notes
  if (tab !== 'songs') for (const x of ['#l-sort', '#l-more']) $(x).classList.add('hidden');
  if (tab !== 'notes') $('#l-filt').classList.add('hidden');
  // grand bouton d'import : seulement tant que la bibliothèque est petite ; ensuite dans « ⋯ » à côté de la recherche
  $('#batchrow').classList.toggle('hidden', tab !== 'songs' || !canEdit(space || null) || songs.size >= 8);
  if (tab !== 'songs' && tab !== 'notes') $('#tagbar').classList.add('hidden');
  $('#grid').classList.toggle('rows', tab !== 'notes');
  setTimeout(drawOtherHits);
  if (tab !== 'notes') $('#nfold').classList.add('hidden');
  return tab === 'notes' ? renderNotes() : tab === 'songs' ? renderSongs() : tab === 'members' ? renderMembers() : renderSets();
}
// ---------- Onglet Membres (espace partagé) ----------
const AVC = ['#3b5f9a', '#a8742f', '#2f7d78', '#7a4a86', '#4f7a3a', '#a33b5c', '#6f7d2e', '#b0852a'];
const initials = n => (clean(n || '') || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function renderMembers() {
  const t = teamOf(space); if (!t) return;
  const q = $('#q').value.trim().toLowerCase();
  const all = members.filter(m => m.team_id === space).sort((a, b) => (a.role === b.role ? (a.name || '').localeCompare(b.name || '', 'fr') : a.role === 'admin' ? -1 : 1));
  const list = all.filter(m => !q || [m.name, ...(m.tags || [])].join(' ').toLowerCase().includes(q));
  const nAdm = all.filter(m => m.role === 'admin').length;
  $('#count').textContent = all.length + (all.length > 1 ? ' membres' : ' membre') + ' · ' + nAdm + (nAdm > 1 ? ' responsables' : ' responsable');
  const recN = id => [...recDocs.values()].filter(r => r.team === space && (r.owner || r.uid) === id).length;
  const since = d => d ? new Date(d).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';
  const hue = id => AVC[[...String(id)].reduce((n, c) => n + c.charCodeAt(0), 0) % AVC.length];
  html($('#grid'), `<div class="memhead"><div><b>${esc(t.name)}</b><small>Code d'invitation : <span class="code">${esc(t.code)}</span></small></div><button type="button" class="ok memshare">Inviter</button>${t.role === 'admin' ? '<button type="button" class="alt memmanage">Gérer</button>' : ''}</div>${t.role === 'admin' ? '<button type="button" class="memstats"><span>📊</span><b>Statistiques de l\'équipe</b><small>Enregistrements, chants à compléter, prochains sets</small><i>›</i></button>' : ''}`
    + (list.length ? list.map(m => { const n = recN(m.user_id); return `<button type="button" class="memc" data-u="${esc(m.user_id)}"><span class="av" style="--c:${hue(m.user_id)}">${esc(initials(m.name))}</span><span class="mi"><b>${esc(m.name || 'Sans nom')}${user && m.user_id === user.id ? ' <i>(toi)</i>' : ''}</b>${(m.tags || []).length ? '<span class="rtags">' + m.tags.map(x => `<em style="--c:${roleColor(x)}">${esc(x)}</em>`).join('') + '</span>' : ''}<small>${[m.can_lead && m.role !== 'admin' && '🎛 dirige le mode scène', since(m.joined_at) && 'depuis ' + since(m.joined_at), n && n + ' enregistrement' + (n > 1 ? 's' : '')].filter(Boolean).join(' · ')}</small></span><span class="rb${m.role === 'admin' ? ' adm' : ''}">${m.role === 'admin' ? 'Responsable' : 'Musicien'}</span></button>`; }).join('')
      : emptyHTML(q ? 'search' : 'members', q ? 'Aucun membre trouvé' : 'Aucun membre.'))
    + (t.sup ? '<p class="memsup">Tu vois cette équipe en tant qu\'administrateur de l\'app (tu n\'en es pas membre).</p>' : ''));
}
$('#grid').addEventListener('click', async e => {
  if (tab !== 'members') return;
  const t = teamOf(space); if (!t) return;
  if (e.target.closest('.memshare')) {
    inviteSheet(space);
    return;
  }
  if (e.target.closest('.memmanage')) { manageTeam(space); return; }
  if (e.target.closest('.memstats')) { statsSheet(space); return; }
  const mc = e.target.closest('.memc'); if (mc) memberSheet(space, mc.dataset.u);
});
// ---------- Statistiques de l'équipe (responsables) ----------
function statsSheet(teamId) {
  const t = teamOf(teamId); if (!t) return;
  const today = new Date().toISOString().slice(0, 10);
  const tSongs = [...songs.values()].filter(x => x.team === teamId && !x.deleted);
  const tSets = [...sets.values()].filter(x => x.team === teamId && !x.template && !x.deleted);
  const tRecs = [...recDocs.values()].filter(r => r.team === teamId);
  const ms = members.filter(m => m.team_id === teamId);
  const title = x => clean(x.title || '') || 'Sans titre';
  const setName = x => (dShort(x.date) ? dShort(x.date) + ' · ' : '') + (clean(x.name || '') || 'Set sans nom');
  const dd = at => at ? new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '';
  // enregistrements par membre
  const per = ms.map(m => { const rs = tRecs.filter(r => (r.owner || r.uid) === m.user_id); return { m, n: rs.length, last: Math.max(0, ...rs.map(r => r.at || 0)) }; }).sort((a, b) => b.n - a.n || (a.m.name || '').localeCompare(b.m.name || ''));
  const maxN = Math.max(1, ...per.map(x => x.n));
  // chants à compléter
  const hasRef = s => !!officialOf(s.id) || fullRecs(s.id).length > 0;
  const todo = [
    ['Sans enregistrement de référence', tSongs.filter(s => !hasRef(s))],
    ['Sans structure', tSongs.filter(s => !(s.struct || []).length)],
    ['Sans tonalité', tSongs.filter(s => !s.key)],
    ['Sans paroles ni accords', tSongs.filter(s => !clean(s.chordpro || ''))],
    ['Sans durée (utile au minuteur)', tSongs.filter(s => !s.dur)]];
  // chants joués (sets passés)
  const played = new Map();
  for (const st of tSets.filter(x => x.date && x.date <= today)) for (const it of itemsOf(st.id)) { const p = played.get(it.songId) || { n: 0, last: '' }; p.n++; if (st.date > p.last) p.last = st.date; played.set(it.songId, p); }
  const top = [...played.entries()].map(([id, p]) => ({ s: songs.get(id), ...p })).filter(x => x.s).sort((a, b) => b.n - a.n).slice(0, 5);
  const never = tSongs.filter(s => !played.has(s.id));
  const old = [...played.entries()].map(([id, p]) => ({ s: songs.get(id), ...p })).filter(x => x.s && x.last < new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10)).sort((a, b) => a.last.localeCompare(b.last));
  // prochains sets : ce qui manque
  const next = tSets.filter(x => x.date && x.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4).map(st => {
    const its = itemsOf(st.id), w = [];
    if (!its.length) w.push('aucun chant');
    const noLead = its.filter(i => !clean(i.lead || '')).length; if (its.length && noLead) w.push(noLead + ' sans lead');
    const noSt = its.filter(i => !itemSt(i).length).length; if (noSt) w.push(noSt + ' sans structure');
    const noKey = its.filter(i => !itemKey(i)).length; if (noKey) w.push(noKey + ' sans tonalité');
    const noRec = its.filter(i => !listenRecOf(i) && !officialOf(i.songId) && !fullRecs(i.songId).length).length; if (noRec) w.push(noRec + ' sans audio');
    return { st, n: its.length, w };
  });
  const list = (arr, f, none = 'Rien à signaler 👍') => arr.length ? arr.map(f).join('') : '<div class="sempty">' + none + '</div>';
  const songBtn = (s, extra = '') => `<button type="button" data-song="${esc(s.id)}"><span>${esc(title(s))}</span>${extra}<i>›</i></button>`;
  const sh = sheet(`<p>Statistiques</p><small class="stsub">${esc(t.name)}</small>
    <div class="kpis"><div><b>${ms.length}</b><small>membres</small></div><div><b>${tSongs.length}</b><small>chants</small></div><div><b>${tSets.length}</b><small>sets</small></div><div><b>${tRecs.length}</b><small>enregistrements</small></div></div>
    <h4>Prochains sets</h4><div class="slist">${list(next, x => `<button type="button" data-set="${esc(x.st.id)}"><span>${esc(setName(x.st))}<small class="${x.w.length ? 'warn' : 'okk'}">${x.w.length ? '⚠ ' + esc(x.w.join(' · ')) : '✓ ' + x.n + ' chant' + (x.n > 1 ? 's' : '') + ', complet'}</small></span><i>›</i></button>`, 'Aucun set prévu.')}</div>
    <h4>Enregistrements par membre</h4><div class="sbars">${per.map(x => `<div><span>${esc(x.m.name || 'Sans nom')}</span><span class="sbar"><i style="width:${x.n / maxN * 100}%"></i></span><b>${x.n}</b>${x.last ? `<small>dernier : ${dd(x.last)}</small>` : '<small>—</small>'}</div>`).join('')}</div>
    <h4>Chants à compléter</h4>${todo.map(([lbl, arr]) => `<details class="sdet"><summary><span>${lbl}</span><b class="${arr.length ? 'n' : 'z'}">${arr.length}</b></summary><div class="slist">${list(arr, s => songBtn(s))}</div></details>`).join('')}
    <h4>Chants les plus joués</h4><div class="slist">${list(top, x => songBtn(x.s, `<small>${x.n} fois · dernier ${esc(dShort(x.last) || x.last)}</small>`), 'Aucun set passé pour l\'instant.')}</div>
    <details class="sdet"><summary><span>Pas joués depuis 3 mois</span><b class="${old.length ? 'n' : 'z'}">${old.length}</b></summary><div class="slist">${list(old, x => songBtn(x.s, `<small>dernier ${esc(dShort(x.last) || x.last)}</small>`))}</div></details>
    <details class="sdet"><summary><span>Jamais joués</span><b class="${never.length ? 'n' : 'z'}">${never.length}</b></summary><div class="slist">${list(never, s => songBtn(s))}</div></details>
    <button class="cancel">Fermer</button>`);
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-song],[data-set]'); if (!b) return;
    sh.remove();
    if (b.dataset.song) go('song', { id: b.dataset.song }); else go('set', { id: b.dataset.set });
  });
}

// =====================================================================
// ===========  Versions d'un chant et feuille d'arrangement  ==========
// =====================================================================
// Arrangement (du chant ou de l'une de ses versions) : { rows: ['Lead', 'Chœurs', 'Piano'…],
// cells: { 'Piano': { 'C1.1': 'doux' } }, lvl: { 'R.2': 5 } }. Les cases sont repérées par la
// partie et son rang (« R.2 » = 2e refrain), pour distinguer le premier refrain du dernier.
const VOICE_ROWS = ['Lead', 'Chœurs'];
const ARR_DEFAULT = ['Lead', 'Chœurs', 'Piano', 'Guitare', 'Basse', 'Batterie'];
const ARR_CHIPS = ['tacet', 'doux', 'pad', 'arpèges', 'rythmique', 'groove', 'build', 'break', 'fort', 'tous', 'riff', 'nappe'];
const VOICE_CHIPS = ['tacet', 'unisson', 'harmonie haute', 'harmonie basse', 'questions-réponses', 'a cappella', 'tous', 'assemblée'];
const LVL_NAMES = ['', 'très doux', 'doux', 'moyen', 'plein', 'à fond'];
// rôle d'un membre → ligne de la feuille
const ROLE_ROW = { chant: 'Lead', lead: 'Lead', choriste: 'Chœurs', 'chœurs': 'Chœurs', clavier: 'Piano', 'guitare électrique': 'Guitare' };
const rowOfRole = r => { const k = clean(r || '').toLowerCase(); return ROLE_ROW[k] || clean(r || ''); };
function secKeys(st) {
  const n = {}; return (st || []).map(s => { const l = secLabel(s); n[l] = (n[l] || 0) + 1; return { s, l, key: l + '.' + n[l] }; });
}
function arrOf(song, ver) { const a = (ver || song || {}).arr || {}; return { rows: a.rows || [], cells: a.cells || {}, lvl: a.lvl || {} }; }
function saveArr(song, ver, a) {
  if (ver) edit('song', song, { versions: (song.versions || []).map(v => v.id === ver.id ? { ...v, arr: a } : v) });
  else edit('song', song, { arr: a });
}
// Mes lignes : celles qui correspondent à mes pastilles de rôle dans l'équipe du chant
function myRows(team, rows) {
  if (!user || !team) return [];
  const m = members.find(x => x.team_id === team && x.user_id === user.id); if (!m) return [];
  const mine = new Set((m.tags || []).map(rowOfRole).map(x => x.toLowerCase()));
  return rows.filter(r => mine.has(r.toLowerCase()));
}
function arrRows(song, a) {
  if (a.rows.length) return a.rows;
  // pas encore de lignes : celles des rôles présents dans l'équipe, sinon une base classique
  const fromTeam = song && song.team ? [...new Set(members.filter(m => m.team_id === song.team).flatMap(m => (m.tags || []).map(rowOfRole)))] : [];
  const base = [...VOICE_ROWS, ...fromTeam.filter(r => !VOICE_ROWS.includes(r) && !/^(son|projection|direction musicale)$/i.test(r))];
  for (const r of ARR_DEFAULT) if (base.length < 6 && !base.includes(r)) base.push(r);
  return base;
}
// Courbe d'intensité : un point par partie, niveaux 1 à 5. Le dessin (SVG étiré à la largeur)
// ne porte pas de texte ; les noms des parties sont de vraies pastilles placées sous chaque point,
// pour rester nets et lisibles à toutes les tailles.
function lvlCurve(st, lvl, opts = {}) {
  const ks = secKeys(st); if (!ks.length || !ks.some(k => lvl[k.key])) return '';
  const W = 300, H = opts.h || 56, pad = 12, dx = ks.length > 1 ? (W - 2 * pad) / (ks.length - 1) : 0;
  let last = 3; const vals = ks.map(k => { const v = lvl[k.key] || last; last = v; return v; });
  const pts = vals.map((v, i) => [ks.length > 1 ? pad + i * dx : W / 2, H - 6 - (v - 1) / 4 * (H - 14)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += ` C${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`; }
  const area = d + ` L${pts[pts.length - 1][0]} ${H} L${pts[0][0]} ${H} Z`;
  const pct = x => (x / W * 100).toFixed(2) + '%';
  return `<div class="lvlw" style="--h:${H}px"><div class="lvlp"><svg class="lvlc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lgc" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#lgc)" stroke="none"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>`
    + pts.map(([x, y], i) => `<i class="lvld" style="left:${pct(x)};top:${y}px" title="${esc(ks[i].l)} : ${vals[i]} / 5"></i>`).join('') + '</div>'
    + `<div class="lvll">${ks.map((k, i) => `<span class="pill" style="left:${pct(pts[i][0])};--c:${secColor(k.s.t)}">${esc(k.l)}</span>`).join('')}</div></div>`;
}
// Résumé « ma ligne » : pastilles de parties suivies de ma consigne
function myLineHTML(st, a, rows) {
  const ks = secKeys(st);
  return rows.map(r => `<div class="arrmy"><span class="lbl">${esc(r)}</span><span class="arrmyl">${ks.map(k => { const v = (a.cells[r] || {})[k.key]; return `<span class="pill" style="--c:${secColor(k.s.t)}">${esc(k.l)}</span>${v ? `<em class="${v === 'tacet' ? 'off' : ''}">${esc(v)}</em>` : '<em class="none">·</em>'}`; }).join('')}</span></div>`).join('');
}
// Feuille d'arrangement (tableau parties × lignes). ctx() → { song, ver, st, ed }
function arrEditor(host, ctx) {
  host.classList.add('arrbox');
  const draw = () => {
    const { song, ver, st, ed } = ctx(); if (!song) { host.innerHTML = ''; return; }
    const a = arrOf(song, ver), rows = arrRows(song, a), ks = secKeys(st), mine = myRows(song.team, rows);
    if (!ks.length) { html(host, '<p class="empty-st">Ajoute une structure au chant pour noter l\'arrangement partie par partie.</p>'); return; }
    const ordered = [...mine, ...rows.filter(r => !mine.includes(r))];
    const cell = (r, k) => { const v = (a.cells[r] || {})[k.key] || ''; return `<td><button type="button" class="arc${v === 'tacet' ? ' t' : ''}${/build|fort|tous|à fond/.test(v) ? ' b' : ''}" data-r="${esc(r)}" data-k="${k.key}"${ed ? '' : ' disabled'}>${esc(v)}</button></td>`; };
    html(host, (mine.length ? `<div class="arrmine">${myLineHTML(st, a, mine)}</div>` : '')
      + (lvlCurve(st, a.lvl) ? `<div class="arrcurve">${lvlCurve(st, a.lvl)}</div>` : '')
      + `<div class="arrscroll"><table class="arrt"><thead><tr><th></th>${ks.map(k => `<th><span class="pill" style="--c:${secColor(k.s.t)}">${esc(k.l)}</span></th>`).join('')}</tr></thead><tbody>`
      + `<tr class="lvlrow"><th>Intensité</th>${ks.map(k => { const v = a.lvl[k.key] || 0; return `<td><button type="button" class="arl" data-lk="${k.key}"${ed ? '' : ' disabled'} aria-label="Intensité ${v || 'non réglée'}">${v ? '<i>' + '●'.repeat(v) + '</i>' : '·'}</button></td>`; }).join('')}</tr>`
      + ordered.map(r => `<tr class="${mine.includes(r) ? 'me' : ''}${VOICE_ROWS.includes(r) ? ' voice' : ''}"><th><button type="button" class="arrow" data-row="${esc(r)}"${ed ? '' : ' disabled'}>${esc(r)}</button></th>${ks.map(k => cell(r, k)).join('')}</tr>`).join('')
      + `</tbody></table></div>` + (ed ? '<button type="button" class="link small arradd">+ Ajouter une ligne (instrument, voix…)</button>' : ''));
  };
  host.addEventListener('click', e => {
    const { song, ver, st, ed } = ctx(); if (!song || !ed) return;
    const a = arrOf(song, ver), rows = arrRows(song, a);
    const { save } = ctx();
    const commit = na => { if (save) save(na); else saveArr(song, ver, na); draw(); };
    const lb = e.target.closest('.arl');
    if (lb) { const lvl = { ...a.lvl }, v = ((lvl[lb.dataset.lk] || 0) + 1) % 6; if (v) lvl[lb.dataset.lk] = v; else delete lvl[lb.dataset.lk]; haptic(); commit({ rows, cells: a.cells, lvl }); toast('Intensité ' + lb.dataset.lk.split('.')[0] + ' : ' + (v ? v + ' / 5 · ' + LVL_NAMES[v] : 'effacée')); return; }
    const c = e.target.closest('.arc');
    if (c) { arrCellSheet(c.dataset.r, c.dataset.k, (a.cells[c.dataset.r] || {})[c.dataset.k] || '', v => { const cells = { ...a.cells, [c.dataset.r]: { ...(a.cells[c.dataset.r] || {}) } }; if (v) cells[c.dataset.r][c.dataset.k] = v; else delete cells[c.dataset.r][c.dataset.k]; commit({ rows, cells, lvl: a.lvl }); }, (v) => {
      // même consigne pour toutes les parties du même type (tous les refrains…)
      const lab = c.dataset.k.split('.')[0], cells = { ...a.cells, [c.dataset.r]: { ...(a.cells[c.dataset.r] || {}) } };
      for (const k of secKeys(st)) if (k.l === lab) { if (v) cells[c.dataset.r][k.key] = v; else delete cells[c.dataset.r][k.key]; }
      commit({ rows, cells, lvl: a.lvl });
    }, song.team); return; }
    const rb = e.target.closest('.arrow');
    if (rb) { arrRowSheet(rb.dataset.row, rows, nr => commit({ rows: nr.rows, cells: nr.cells || a.cells, lvl: a.lvl }), a.cells); return; }
    if (e.target.closest('.arradd')) arrAddRow(rows, r => commit({ rows: [...rows, r], cells: a.cells, lvl: a.lvl }));
  });
  draw();
  return { draw };
}
function arrCellSheet(row, key, cur, onSet, onSetAll, team) {
  const voice = VOICE_ROWS.includes(row);
  const names = row === 'Lead' && team ? members.filter(m => m.team_id === team && m.name).map(m => m.name) : [];
  const chips = row === 'Lead' ? [...names, 'tous', 'tacet'] : voice ? VOICE_CHIPS : ARR_CHIPS;
  const sh = sheet(`<p></p><small>Consigne pour cette partie</small><div class="chips">${[...new Set(chips)].map(c => `<button type="button" class="chip${c === cur ? ' on' : ''}">${esc(c)}</button>`).join('')}</div><input class="fld arv" maxlength="40" placeholder="Ou écris : ex. slap, solo 8 mesures…" autocomplete="off" enterkeyhint="done"><button class="ok arok">OK</button><button class="alt arall">Appliquer à toutes les parties ${esc(key.split('.')[0])}</button><button class="danger arclr">Effacer</button><button class="cancel">Annuler</button>`);
  sh.querySelector('p').textContent = row + ' · ' + key.replace('.', ' (') + ')';
  const inp = sh.querySelector('.arv'); inp.value = cur;
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('cancel')) return;
    if (b.classList.contains('chip')) { sh.remove(); onSet(b.textContent); }
    else if (b.classList.contains('arok')) { sh.remove(); onSet(clean(inp.value)); }
    else if (b.classList.contains('arall')) { sh.remove(); onSetAll(clean(inp.value)); }
    else if (b.classList.contains('arclr')) { sh.remove(); onSet(''); }
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sh.remove(); onSet(clean(inp.value)); } });
}
function arrRowSheet(row, rows, onChange, cells) {
  const i = rows.indexOf(row);
  const sh = sheet('<p></p><small>Nom de la ligne</small><input class="fld arn" maxlength="30" autocomplete="off"><div class="row2"><button class="alt up">↑ Monter</button><button class="alt dn">↓ Descendre</button></div><button class="ok okr">OK</button><button class="danger rmr">Retirer la ligne</button><button class="cancel">Annuler</button>');
  sh.querySelector('p').textContent = row; const inp = sh.querySelector('.arn'); inp.value = row;
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('cancel')) return;
    const r = [...rows]; let c = { ...cells };
    if (b.classList.contains('up') && i > 0) [r[i - 1], r[i]] = [r[i], r[i - 1]];
    else if (b.classList.contains('dn') && i < r.length - 1) [r[i + 1], r[i]] = [r[i], r[i + 1]];
    else if (b.classList.contains('rmr')) { r.splice(i, 1); delete c[row]; }
    else if (b.classList.contains('okr')) { const nn = clean(inp.value); if (nn && nn !== row && !r.includes(nn)) { r[i] = nn; c[nn] = c[row]; delete c[row]; } }
    else return;
    sh.remove(); onChange({ rows: r, cells: c });
  });
}
function arrAddRow(rows, onAdd) {
  const sugg = [...new Set([...ARR_DEFAULT, 'Clavier', 'Guitare électrique', 'Percussions', 'Violon', 'Saxophone', 'Trompette', 'Soprano', 'Alto', 'Ténor', 'Pads / séquences'])].filter(r => !rows.includes(r));
  const sh = sheet(`<p>Ajouter une ligne</p><div class="chips">${sugg.map(r => `<button type="button" class="chip">${esc(r)}</button>`).join('')}</div><input class="fld arn" maxlength="30" placeholder="Autre : ex. Orgue, Flûte…" autocomplete="off" enterkeyhint="done"><button class="ok okr">Ajouter</button><button class="cancel">Annuler</button>`);
  const add = v => { v = clean(v); if (!v || rows.includes(v)) return; sh.remove(); onAdd(v); };
  sh.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('chip')) add(b.textContent); else if (b.classList.contains('okr')) add(sh.querySelector('.arn').value); });
  sh.querySelector('.arn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(e.target.value); } });
}
// ---------- Versions (fiche du chant) ----------
function drawVersions(s) {
  const vs = s.versions || [], ed = canEdit(s.team);
  html($('#s-vers'), `<div class="verlist"><span class="verc orig"><b>Originale</b><small>${esc([s.key && keyLabel(s.key), (s.struct || []).length && (s.struct || []).length + ' parties'].filter(Boolean).join(' · ') || '—')}</small></span>`
    + vs.map(v => `<button type="button" class="verc" data-ver="${esc(v.id)}"><b>${esc(v.name || 'Version')}</b><small>${esc([v.key && keyLabel(v.key), (v.struct || []).length && v.struct.length + ' parties', v.note].filter(Boolean).join(' · ') || 'à compléter')}</small></button>`).join('')
    + (ed ? '<button type="button" class="verc add" data-vadd="1">＋ Version</button>' : '') + '</div>');
}
function versionSheet(s, id) {
  let v = verOf(s, id);
  if (!v) { v = { id: uid(), name: '', key: s.key || '', struct: (s.struct || []).map(x => ({ ...x })), note: '', arr: s.arr ? JSON.parse(JSON.stringify(s.arr)) : undefined }; }
  const isNew = !verOf(s, id), ed = canEdit(s.team);
  const sh = sheet(`<p></p><small>Nom de la version</small><input class="fld vn" maxlength="30" placeholder="Ex. Acoustique, Noël, Version courte" autocomplete="off"><div class="chips vsug">${['Complète', 'Acoustique', 'Version courte', 'Noël', 'Piano-voix', 'Live'].map(x => `<button type="button" class="chip">${x}</button>`).join('')}</div>
    <small>Tonalité</small><button type="button" class="fld vk"></button><small>Note</small><input class="fld vnote" maxlength="80" placeholder="Ex. piano + voix, sans batterie" autocomplete="off">
    <small>Structure de cette version</small><div class="vst"></div><small>Arrangement de cette version</small><div class="varr"></div>
    <button class="ok vok">${isNew ? 'Créer la version' : 'OK'}</button>${isNew ? '' : '<button class="danger vrm">Supprimer la version</button>'}<button class="cancel">Annuler</button>`);
  const cur = { ...v };
  sh.querySelector('p').textContent = isNew ? 'Nouvelle version' : (v.name || 'Version');
  sh.querySelector('.vn').value = cur.name; sh.querySelector('.vnote').value = cur.note || '';
  const drawK = () => { sh.querySelector('.vk').textContent = cur.key ? keyLabel(cur.key) : 'Comme l\'originale'; };
  drawK();
  const tmp = { ...s, versions: [...(s.versions || []).filter(x => x.id !== cur.id), cur] }; // aperçu local pour l'éditeur
  structEditor(sh.querySelector('.vst'), () => cur.struct || [], st => { cur.struct = st; arrE.draw(); });
  // l'arrangement se modifie sur la copie locale ; tout est enregistré avec « OK »
  const arrE = arrEditor(sh.querySelector('.varr'), () => ({ song: tmp, ver: cur, st: cur.struct && cur.struct.length ? cur.struct : s.struct || [], ed, save: a => { cur.arr = a; } }));
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.parentElement && b.parentElement.classList.contains('vsug')) { sh.querySelector('.vn').value = b.textContent; return; }
    if (b.classList.contains('vk')) { keySheet(cur.key, k => { cur.key = k || ''; drawK(); }, 'Comme l\'originale'); return; }
    if (b.classList.contains('vrm')) { ask('Supprimer la version « ' + (v.name || 'Version') + ' » ?', () => { sh.remove(); edit('song', s, { versions: (s.versions || []).filter(x => x.id !== v.id) }); for (const it of items.values()) if (it.vid === v.id && canEdit(it.team)) edit('item', it, { vid: null }); drawVersions(s); }); return; }
    if (b.classList.contains('vok')) {
      cur.name = clean(sh.querySelector('.vn').value) || 'Version ' + ((s.versions || []).length + (isNew ? 1 : 0));
      cur.note = clean(sh.querySelector('.vnote').value);
      const nv = (s.versions || []).filter(x => x.id !== cur.id); const idx = (s.versions || []).findIndex(x => x.id === cur.id);
      if (idx >= 0) nv.splice(idx, 0, cur); else nv.push(cur);
      edit('song', s, { versions: nv }); sh.remove(); drawVersions(s); toast(isNew ? 'Version « ' + cur.name + ' » créée' : 'Version enregistrée');
    }
  });
}


// =====================================================================
// =================  Sections repliables (fiche épurée)  ==============
// =====================================================================
// Sur la fiche d'un chant et d'un chant du set, chaque titre de section (h3) devient un en-tête
// qu'on touche pour replier/déplier. Repliée, la section affiche un court résumé. L'état est
// retenu sur l'appareil. Les sections du quotidien sont ouvertes par défaut.
const FOLD_OPEN = { 's-struct': 1, 's-cp': 1, 's-recs': 1, 's-notes': 1, 'it-struct': 1, 'it-note': 1, 'it-recs': 1 };
const foldKeyOf = body => { const el = body.querySelector('[id]'); return el ? el.id.replace(/^(s-cpinfo)$/, 's-cp') : ''; };
function foldsInit(viewId) {
  const root = $('#' + viewId + ' .scroller'); if (!root || root.__fold) return; root.__fold = true;
  const kids = [...root.children];
  for (let i = 0; i < kids.length; i++) {
    const h = kids[i]; if (h.tagName !== 'H3') continue;
    const body = document.createElement('div'); body.className = 'fbody';
    let j = i + 1;
    while (j < kids.length && kids[j].tagName !== 'H3' && !kids[j].classList.contains('mine') && !kids[j].classList.contains('nofold')) { body.append(kids[j]); j++; }
    h.after(body);
    const key = foldKeyOf(body); if (!key) continue;
    h.classList.add('fh'); h.dataset.fold = key; body.dataset.fold = key;
    h.insertAdjacentHTML('beforeend', '<span class="fs"></span><i class="fchev" aria-hidden="true"></i>');
    h.setAttribute('role', 'button'); h.tabIndex = 0;
    const open = pref('fold:' + key, FOLD_OPEN[key] ? '1' : '0') === '1';
    h.classList.toggle('closed', !open); body.classList.toggle('hidden', !open);
    const toggle = e => {
      if (e.target.closest('button,a,input,select')) return; // un bouton dans le titre garde son action
      const now = !body.classList.contains('hidden');
      body.classList.toggle('hidden', now); h.classList.toggle('closed', now);
      setPref('fold:' + key, now ? '0' : '1'); haptic();
    };
    h.addEventListener('click', toggle);
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
  }
}
// Résumés affichés à côté des titres repliés
function foldSummaries(viewId, map) {
  for (const h of document.querySelectorAll('#' + viewId + ' .fh')) { const f = map[h.dataset.fold]; const sp = h.querySelector('.fs'); if (sp) sp.textContent = f == null ? '' : f; }
}
function arrSummary(song, ver) {
  if (!song) return '';
  const a = arrOf(song, ver), rows = Object.keys(a.cells).filter(r => Object.values(a.cells[r] || {}).some(Boolean));
  const mine = myRows(song.team, rows), lv = Object.keys(a.lvl).length;
  return [rows.length ? (mine.length ? mine.join(', ') + ' · ' : '') + rows.length + ' ligne' + (rows.length > 1 ? 's' : '') + ' remplie' + (rows.length > 1 ? 's' : '') : 'à remplir', lv && 'intensité réglée'].filter(Boolean).join(' · ');
}
function songFolds(s) {
  const x = songStats(s), vids = songVideos(s).length, links = String(s.links || '').split('\n').filter(l => clean(l)).length, used = [...sets.values()].filter(t => !t.template && itemsOf(t.id).some(i => i.songId === s.id)).length;
  foldSummaries('song', {
    's-tags': (s.tags || []).join(' · ') || 'aucun',
    's-vers': ['Originale', ...(s.versions || []).map(v => v.name || 'Version')].join(' · '),
    's-arr': arrSummary(s, null),
    's-vids': vids ? vids + ' vidéo' + (vids > 1 ? 's' : '') : 'aucune',
    's-links': links ? links + ' lien' + (links > 1 ? 's' : '') : 'aucun',
    's-stats': x.past.length ? 'joué ' + x.past.length + '×' + (x.past[0] ? ' · dernier ' + dShort(x.past[0].st.date) : '') : 'jamais joué',
    's-used': used ? used + ' set' + (used > 1 ? 's' : '') : 'aucun set',
    's-struct': stText(s.struct) || 'à faire', 's-cp': clean(s.chordpro || '') ? 'oui' : 'à ajouter',
    's-recs': (() => { const n = recsOf(s.id).length; return n ? n + ' enregistrement' + (n > 1 ? 's' : '') : 'aucun'; })(),
    's-notes': clean(s.notes || '').slice(0, 40) || 'vide'
  });
}
function itemFolds({ it, song }) {
  const dg = it.degs || {}, nd = Object.values(dg).filter(v => clean(v || '')).length, vs = song ? songVideos(song) : [], n = recsOf(it.id).length;
  foldSummaries('item', {
    'it-video': [it.video && vs.find(v => v.id === it.video) ? vidName(vs.find(v => v.id === it.video), 1) : vs.length ? 'vidéo par défaut' : '', ({ '': 'officiel en priorité', rep: 'répétition', yt: 'YouTube' })[it.listen || '']].filter(Boolean).join(' · '),
    'it-arr': song ? arrSummary(song, itemVer(it)) : '',
    'it-degs': nd ? nd + ' partie' + (nd > 1 ? 's' : '') : 'aucun',
    'it-struct': stText(itemSt(it)) || 'à faire', 'it-note': clean(it.note || '').slice(0, 40) || 'vide',
    'it-recs': n ? n + ' enregistrement' + (n > 1 ? 's' : '') : 'aucun'
  });
}
setTimeout(() => { foldsInit('song'); foldsInit('item'); });

// Rôles proposés (pastilles) ; on peut aussi en écrire un autre
const ROLES = ['Lead', 'Chant', 'Choriste', 'Direction musicale', 'Piano', 'Clavier', 'Guitare', 'Guitare électrique', 'Basse', 'Batterie', 'Percussions', 'Violon', 'Saxophone', 'Trompette', 'Son', 'Projection'];
const ROLE_C = { lead: '#a8742f', chant: '#a33b5c', choriste: '#c0577a', 'direction musicale': '#4a3b2e', piano: '#3b5f9a', clavier: '#4f6fb0', guitare: '#2f7d78', 'guitare électrique': '#23656f', basse: '#7a4a86', batterie: '#7d7266', percussions: '#8a6a3a', violon: '#6f7d2e', saxophone: '#b0852a', trompette: '#c08a1e', son: '#4f7a3a', projection: '#5a6470' };
function roleColor(r) { const k = clean(r || '').toLowerCase(); return ROLE_C[k] || AVC[[...k].reduce((n, c) => n + c.charCodeAt(0), 0) % AVC.length]; }
// Fiche d'un membre : ses pastilles de rôle (modifiables par lui-même ou un responsable)
function memberSheet(teamId, uid) {
  const t = teamOf(teamId), m = members.find(x => x.team_id === teamId && x.user_id === uid); if (!t || !m) return;
  const me = user && uid === user.id, can = me || t.role === 'admin';
  let tags = [...(m.tags || [])];
  const sh = sheet('<p></p><small class="mrole"></small><small>Rôles dans l\'équipe</small><div class="rtags big"></div>'
    + (can ? '<small>Touche un rôle pour l\'ajouter ou le retirer</small><div class="chips rolechips"></div><div class="row2 radd"><input class="fld rnew" maxlength="24" placeholder="Autre rôle…" autocomplete="off" enterkeyhint="done"><button type="button" class="alt raddb">Ajouter</button></div><button class="ok rsave">Enregistrer</button>' : '')
    + (t.role === 'admin' && m.role !== 'admin' ? '<label class="rhauto mlead"><input type="checkbox" class="mleadc"> Peut diriger le mode scène <small>(fait défiler les chants pour tous et envoie les repères ; utile pour la personne qui lance les séquences)</small></label>' : '')
    + (t.role === 'admin' ? '<button class="alt rmanage">Gérer l\'équipe (rôle, retirer…)</button>' : '') + '<button class="cancel">' + (can ? 'Annuler' : 'Fermer') + '</button>');
  sh.querySelector('p').textContent = (m.name || 'Sans nom') + (me ? ' (toi)' : '');
  sh.querySelector('.mrole').textContent = (m.role === 'admin' ? 'Responsable' : 'Musicien') + ' · ' + t.name;
  const draw = () => {
    html(sh.querySelector('.rtags'), tags.length ? tags.map(x => `<em style="--c:${roleColor(x)}">${esc(x)}${can ? ' <b data-rm="' + esc(x) + '">×</b>' : ''}</em>`).join('') : '<span class="empty-st">' + (can ? 'Aucun rôle pour l\'instant.' : 'Aucun rôle indiqué.') + '</span>');
    if (can) html(sh.querySelector('.rolechips'), [...ROLES, ...tags.filter(x => !ROLES.some(r => r.toLowerCase() === x.toLowerCase()))].map(r => `<button type="button" class="chip${tags.some(x => x.toLowerCase() === r.toLowerCase()) ? ' on' : ''}" style="--c:${roleColor(r)}" data-role="${esc(r)}">${esc(r)}</button>`).join(''));
  };
  const toggle = r => { const i = tags.findIndex(x => x.toLowerCase() === r.toLowerCase()); if (i >= 0) tags.splice(i, 1); else if (tags.length < 12) tags.push(r); else toast('12 rôles maximum.'); haptic(); draw(); };
  const addNew = () => { const inp = sh.querySelector('.rnew'), v = clean(inp.value).slice(0, 24); if (!v) return; if (!tags.some(x => x.toLowerCase() === v.toLowerCase())) toggle(v); inp.value = ''; };
  draw();
  const lc = sh.querySelector('.mleadc');
  if (lc) { lc.checked = !!m.can_lead; lc.onchange = async () => {
    lc.disabled = true;
    const { error } = await sb.rpc('set_member_lead', { p_team: teamId, p_user: uid, p_on: lc.checked });
    lc.disabled = false;
    if (error) { lc.checked = !lc.checked; toast('Erreur : ' + errText(error)); return; }
    m.can_lead = lc.checked; setPref('teams', JSON.stringify({ teams, members })); renderTab(); haptic();
    toast(lc.checked ? '🎛 ' + (m.name || 'Ce membre') + ' peut diriger le mode scène' : (m.name || 'Ce membre') + ' ne dirige plus');
  }; }
  if (can) sh.querySelector('.rnew').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addNew(); } });
  sh.addEventListener('click', async e => {
    const rm = e.target.closest('[data-rm]'); if (rm) { toggle(rm.dataset.rm); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.role) toggle(b.dataset.role);
    else if (b.classList.contains('raddb')) addNew();
    else if (b.classList.contains('rmanage')) { sh.remove(); manageTeam(teamId); }
    else if (b.classList.contains('rsave')) {
      addNew(); b.disabled = true;
      const { error } = await sb.rpc('set_member_tags', { p_team: teamId, p_user: uid, p_tags: tags });
      if (error) { b.disabled = false; toast('Erreur : ' + errText(error)); return; }
      m.tags = tags; setPref('teams', JSON.stringify({ teams, members })); sh.remove(); renderTab(); toast('Rôles enregistrés');
      loadTeams();
    }
  });
}
const haptic = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
$('.tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  if (b.dataset.tab !== tab) haptic();
  setTheme(b.dataset.tab === 'notes' ? null : space || null);
  $('#list').classList.remove('compact');
  tab = b.dataset.tab; setPref('tab', tab); $('#q').value = ''; renderTab(); $('#grid').scrollTop = 0;
});
$('#space').onclick = spaceSheet;
$('#l-sort').onclick = () => sortSheet();
$('#l-filt').onclick = () => pickSheet('Notes à afficher', NOTE_FILTERS.map(([k, l], i) => [k, l, noteFilterCounts[i]]), pref('noteFilter', ''), k => { setPref('noteFilter', k); renderTab(); $('#grid').scrollTop = 0; });
$('#l-more').onclick = () => menuSheet('Chants', [
  { i: ICO.sel, t: 'Sélectionner plusieurs chants', s: 'Pour les ajouter à un set, aux favoris, leur donner un thème…', no: songListIds.length < 2, f: () => selMode(true) },
  { i: ICO.imp, t: 'Importer des fichiers', s: 'ChordPro, NWC, ou une archive .zip', no: !canEdit(space || null), f: () => $('#cp-batch').click() }]);
$('#tagbar').addEventListener('click', e => { if (e.target.closest('[data-sort]')) { sortSheet(); return; } const nfb = e.target.closest('[data-nf]'); if (nfb) { setPref('noteFilter', nfb.dataset.nf); haptic(); renderTab(); $('#grid').scrollTop = 0; return; } const b = e.target.closest('[data-tf]'); if (!b) return; setPref('tagFilter', b.dataset.tf); haptic(); renderTab(); $('#grid').scrollTop = 0; });
// Import en lot de fichiers ChordPro : une fiche par chant (ou complète un chant du même nom sans accords)
$('#cp-batch').onclick = () => $('#cp-batchfile').click();
// Partitions NoteWorthy Composer (.nwc, .nwctxt) : le convertisseur (nwc.js) n'est chargé qu'au besoin
const isNwc = name => /\.nwc(txt)?$/i.test(name || '');
let nwcLib = null;
function loadNwc() {
  if (window.NWC) return Promise.resolve(window.NWC);
  if (!nwcLib) nwcLib = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'nwc.js?v=1'; sc.onload = () => res(window.NWC); sc.onerror = () => { nwcLib = null; rej(new Error('convertisseur NWC injoignable')); }; document.head.append(sc); });
  return nwcLib;
}
async function nwcToCp(f) {
  const lib = await loadNwc();
  const bytes = f.raw || new Uint8Array(await f.arrayBuffer());
  return lib.toChordPro(bytes, f.name);
}
// Lecture d'une archive .zip (fichiers stockés ou compressés « deflate ») sans bibliothèque :
// on lit le répertoire central puis on décompresse avec le décompresseur intégré du navigateur.
async function unzipTexts(file) {
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer);
  let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('archive illisible');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = [];
  const dec = new TextDecoder('utf-8');
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + xlen + clen;
    if (name.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
    const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), raw = buf.subarray(start, start + csize);
    let data;
    if (method === 0) data = raw;
    else if (method === 8 && window.DecompressionStream) data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else continue;
    out.push({ name: name.split('/').pop(), size: data.length, text: () => Promise.resolve(dec.decode(data)), raw: data });
  }
  return out;
}
$('#cp-batchfile').addEventListener('change', async () => {
  const picked = [...($('#cp-batchfile').files || [])]; $('#cp-batchfile').value = '';
  if (!picked.length) return;
  const team = space || null, rep = [];
  const norm = t => clean(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // les .zip sont ouverts ; leurs chants reçoivent le nom du recueil comme thème (jem1.zip → « JEM »)
  const files = [];
  for (const f of picked) {
    if (/\.zip$/i.test(f.name) || f.type === 'application/zip') {
      try {
        // thème = nom du recueil : on ignore un préfixe technique et les mots génériques (chordpro, songs…)
        const words = f.name.replace(/\.zip$/i, '').replace(/^[0-9a-f]{6,}[-_]/i, '').split(/[^a-zA-ZÀ-ÿ]+/).filter(w => w.length > 1 && !/^(chordpro|chopro|cho|onsong|songs?|chants?|export|files?|fichiers?|zip|archive|lyrics|chords?|accords?)$/i.test(w));
        const tag = (words[0] || '').toUpperCase();
        for (const x of await unzipTexts(f)) if (/\.(cho|chopro|chordpro|crd|pro|txt|onsong|nwc|nwctxt)$/i.test(x.name)) files.push(Object.assign(x, { tag }));
      } catch (e) { rep.push(['ignoré', f.name, 'archive illisible']); }
    } else files.push(f);
  }
  if (!files.length) { toast('Aucun fichier ChordPro trouvé.'); return; }
  const prog = files.length > 30 ? sheet('<p>Import en cours…</p><div class="offbar"><span></span></div><small class="ipn"></small>') : null;
  const cps = new Set([...songs.values()].filter(x => (x.team || '') === (team || '') && clean(x.chordpro || '')).map(x => norm(x.chordpro)));
  const bare = new Map(); for (const x of songs.values()) if ((x.team || '') === (team || '') && !clean(x.chordpro || '')) bare.set(norm(x.title), x);
  let i = 0;
  for (const f of files) {
    if (prog && i++ % 20 === 0) { prog.querySelector('.offbar span').style.width = (i / files.length * 100) + '%'; prog.querySelector('.ipn').textContent = i + ' / ' + files.length; await new Promise(r => setTimeout(r, 0)); }
    const name = clean(f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' '));
    try {
      if (f.size > (isNwc(f.name) ? 4 : 1) * 1024 * 1024) { rep.push(['ignoré', name, 'fichier trop lourd']); continue; }
      let text;
      if (isNwc(f.name)) {
        let r; try { r = await nwcToCp(f); } catch (e) { rep.push(['ignoré', name, 'partition NWC illisible']); continue; }
        if (!r.lyrics && !r.chords) { rep.push(['ignoré', r.title || name, 'partition NWC sans paroles ni accords']); continue; }
        text = r.text;
      } else text = toChordPro((await f.text()).replace(/\r/g, ''));
      if (!clean(text)) { rep.push(['ignoré', name, 'fichier vide']); continue; }
      const title = clean(parseChordPro(text).meta.title || '') || name;
      // même grille déjà présente : on n'importe pas deux fois
      if (cps.has(norm(text))) { rep.push(['ignoré', title, 'déjà importé']); continue; }
      // même titre sans accords : on complète la fiche ; même titre avec d'autres accords : autre chant
      const same = bare.get(norm(title));
      if (same) { bare.delete(norm(title)); edit('song', same, cpFill(same, text)); cps.add(norm(text)); rep.push(['complété', title, '']); continue; }
      const s = create('song', { title: '', artist: '', key: '', bpm: '', sig: '', dur: 0, style: '', struct: [], links: '', notes: '', tags: f.tag ? [f.tag] : [] }, team);
      edit('song', s, { title, ...cpFill({ ...s, title }, text) });
      cps.add(norm(text));
      rep.push(['créé', title, [s.key && keyLabel(s.key), s.bpm && s.bpm + ' BPM'].filter(Boolean).join(' · ')]);
    } catch (e) { rep.push(['ignoré', name, 'illisible']); }
  }
  if (prog) prog.remove();
  refreshStyles(); renderTab();
  const n = k => rep.filter(r => r[0] === k).length;
  const sh = sheet('<p>Import terminé</p><small></small><ul class="report"></ul><button class="ok cancel">OK</button>');
  sh.querySelector('small').textContent = [n('créé') && n('créé') + ' chant' + (n('créé') > 1 ? 's' : '') + ' créé' + (n('créé') > 1 ? 's' : ''), n('complété') && n('complété') + ' complété' + (n('complété') > 1 ? 's' : ''), n('ignoré') && n('ignoré') + ' ignoré' + (n('ignoré') > 1 ? 's' : '')].filter(Boolean).join(' · ') + (n('créé') > 50 ? '. L\'envoi vers le cloud continue en arrière-plan.' : '');
  sh.querySelector('.report').innerHTML = rep.slice(0, 400).map(([k, t, d]) => `<li><b>${esc(t)}</b> — ${k}${d ? ` <em>(${esc(d)})</em>` : ''}</li>`).join('') + (rep.length > 400 ? `<li>… et ${rep.length - 400} autres</li>` : '');
});
$('#new').onclick = () => {
  if (tab === 'notes') return newNote();
  const team = space || null;
  if (tab === 'songs') { const s = create('song', { title: '', artist: '', key: '', bpm: '', sig: '', dur: 0, style: '', struct: [], links: '', notes: '' }, team); return go('song', { id: s.id, focus: true }); }
  const tpls = [...sets.values()].filter(x => x.template && (x.team || null) === team).sort((a, b) => clean(a.name || '').localeCompare(clean(b.name || ''), 'fr'));
  if (!tpls.length) { const s = create('set', { name: '', date: todayISO(), notes: '' }, team); return go('set', { id: s.id, focus: true }); }
  newSetSheet(team, tpls);
};

// =====================================================================
// =========  Chants : tri, favoris, sélection multiple, copie  ========
// =====================================================================
const SORTS = { az: 'A → Z', recent: 'Récemment modifiés', played: 'Plus joués', key: 'Par tonalité' };
function sortSheet() {
  pickSheet('Trier les chants', Object.entries(SORTS), pref('songSort', 'az'), k => { setPref('songSort', k); renderTab(); $('#grid').scrollTop = 0; });
}
// Favori (étoile) sur la fiche
function drawFav(s) { const b = $('#s-fav'); if (!b) return; b.classList.toggle('on', !!s.fav); b.setAttribute('aria-label', s.fav ? 'Retirer des favoris' : 'Ajouter aux favoris'); b.disabled = !canEdit(s.team); }
$('#s-fav').onclick = () => { const s = curSong(); if (!s || !canEdit(s.team)) return; edit('song', s, { fav: !s.fav }); drawFav(s); haptic(); toast(s.fav ? '★ Ajouté aux favoris' : 'Retiré des favoris'); };
// Dupliquer un chant (sans ses enregistrements)
$('#s-dup').onclick = () => {
  const s = curSong(); if (!s) return;
  const f = {}; for (const k of ['title', 'artist', 'key', 'bpm', 'sig', 'dur', 'style', 'struct', 'links', 'notes', 'chordpro', 'tags', 'arr', 'versions']) if (s[k] != null) f[k] = JSON.parse(JSON.stringify(s[k]));
  f.title = clean(s.title || 'Chant') + ' (copie)';
  const team = canEdit(s.team) ? s.team : null;
  const c = create('song', f, team);
  nav.pop(); go('song', { id: c.id }); toast('Copie créée' + (team !== s.team ? ' dans Mon espace' : '') + ' : renomme-la si besoin.');
};
// ---------- Sélection multiple (onglet Chants) ----------
const selSet = new Set(); let songListIds = [];
function selMode(on) {
  document.body.classList.toggle('selmode', on);
  if (!on) selSet.clear();
  selBar(); renderTab();
}
function selBar() {
  const on = document.body.classList.contains('selmode');
  $('#selbar').classList.toggle('hidden', !on);
  if (!on) return;
  const n = selSet.size;
  $('#selbar .seln').textContent = n ? n + ' chant' + (n > 1 ? 's' : '') + ' sélectionné' + (n > 1 ? 's' : '') : 'Touche les chants à sélectionner';
  $('#selbar').querySelectorAll('[data-sa]').forEach(b => { b.disabled = !n; });
  $('#selbar .selall').textContent = n && songListIds.length && songListIds.every(id => selSet.has(id)) ? 'Tout décocher' : 'Tout cocher';
}
// en mode sélection, toucher un chant le coche au lieu de l'ouvrir ; appui long = entrer dans ce mode
$('#grid').addEventListener('click', e => {
  if (!document.body.classList.contains('selmode') || tab !== 'songs') return;
  const c = e.target.closest('.songc'); if (!c) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const id = c.dataset.song; selSet.has(id) ? selSet.delete(id) : selSet.add(id);
  c.classList.toggle('sel', selSet.has(id)); haptic(); selBar();
}, true);
{
  let t = 0, long = false;
  $('#grid').addEventListener('pointerdown', e => { const c = e.target.closest('.songc'); if (!c || tab !== 'songs' || document.body.classList.contains('selmode')) return; long = false; clearTimeout(t); t = setTimeout(() => { long = true; selSet.add(c.dataset.song); selMode(true); try { navigator.vibrate && navigator.vibrate(20); } catch (er) {} }, 550); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'pointermove']) $('#grid').addEventListener(ev, e => { if (ev !== 'pointermove' || Math.abs(e.movementY) + Math.abs(e.movementX) > 4) clearTimeout(t); });
  $('#grid').addEventListener('click', e => { if (long) { long = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
const selSongs = () => [...selSet].map(id => songs.get(id)).filter(Boolean);
$('#selbar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('seldone')) { selMode(false); return; }
  if (b.classList.contains('selall')) { const all = songListIds.slice(); const every = all.every(id => selSet.has(id)); all.forEach(id => every ? selSet.delete(id) : selSet.add(id)); renderTab(); selBar(); return; }
  const list = selSongs(), ed = list.filter(s => canEdit(s.team)); if (!list.length) return;
  const skip = list.length - ed.length, note = skip ? ' (' + skip + ' non modifiable' + (skip > 1 ? 's' : '') + ')' : '';
  const a = b.dataset.sa;
  if (a === 'fav') { const on = !ed.every(s => s.fav); ed.forEach(s => edit('song', s, { fav: on })); toast((on ? '★ ' : '') + ed.length + ' chant' + (ed.length > 1 ? 's' : '') + (on ? ' en favoris' : ' retirés des favoris') + note); renderTab(); }
  else if (a === 'tag') {
    const known = [...new Set([...TAG_SUGG, ...[...songs.values()].flatMap(x => x.tags || [])])];
    const sh = sheet(`<p>Ajouter un thème</p><small>${ed.length} chant${ed.length > 1 ? 's' : ''}</small><div class="chips">${known.map(g => `<button type="button" class="chip" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div><input class="fld tg" placeholder="Autre thème…" maxlength="30" autocomplete="off"><button class="ok go">Ajouter</button><button class="alt rm">Retirer ce thème</button><button class="cancel">Annuler</button>`);
    let g0 = ''; const pickG = g => { g0 = g; sh.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x.dataset.g === g)); };
    sh.addEventListener('click', ev => { const c = ev.target.closest('[data-g]'); if (c) pickG(c.dataset.g); });
    const apply = add => { const g = clean(sh.querySelector('.tg').value) || g0; if (!g) { toast('Choisis un thème.'); return; } ed.forEach(s => { const t = new Set(s.tags || []); add ? t.add(g) : t.delete(g); edit('song', s, { tags: [...t] }); }); sh.remove(); toast('« ' + g + ' » ' + (add ? 'ajouté à ' : 'retiré de ') + ed.length + ' chant' + (ed.length > 1 ? 's' : '') + note); renderTab(); };
    sh.querySelector('.go').onclick = () => apply(true); sh.querySelector('.rm').onclick = () => apply(false);
  }
  else if (a === 'set') {
    const up = [...sets.values()].filter(x => !x.template && inSpace(x) && canEdit(x.team) && (x.date || '9999') >= todayISO()).sort((p, q) => (p.date || '9999').localeCompare(q.date || '9999'));
    const sh = sheet(`<p>Ajouter à un set</p><small>${list.length} chant${list.length > 1 ? 's' : ''}</small>${up.map(x => `<button class="alt" data-set="${esc(x.id)}">${esc((dShort(x.date) ? dShort(x.date) + ' · ' : '') + (clean(x.name || '') || 'Set'))}</button>`).join('')}<button class="ok newset">＋ Nouveau set avec ces chants</button><button class="cancel">Annuler</button>`);
    const addTo = set => { let pos = Math.max(-1, ...itemsOf(set.id).map(i => i.pos)) + 1; for (const s of list) create('item', { setId: set.id, songId: s.id, title: clean(s.title), key: null, struct: null, lead: '', note: '', pos: pos++ }, set.team); sh.remove(); selMode(false); toast(list.length + ' chant' + (list.length > 1 ? 's' : '') + ' ajouté' + (list.length > 1 ? 's' : '') + ' à « ' + (clean(set.name) || 'Set') + ' »'); };
    sh.addEventListener('click', ev => { const x = ev.target.closest('[data-set]'); if (x) addTo(sets.get(x.dataset.set)); });
    sh.querySelector('.newset').onclick = () => { const set = create('set', { name: 'Nouveau set', date: todayISO(), notes: '' }, space || null); addTo(set); go('set', { id: set.id, focus: true }); };
  }
  else if (a === 'move') {
    const perso = ed.filter(s => !s.team), dest = teams.filter(t => t.role === 'admin');
    if (!perso.length) { toast('Seuls les chants de « Mon espace » peuvent être déplacés vers une équipe.'); return; }
    if (!dest.length) { toast('Tu n\'es responsable d\'aucune équipe.'); return; }
    const sh = sheet(`<p>Déplacer vers une équipe</p><small>${perso.length} chant${perso.length > 1 ? 's' : ''} de Mon espace (avec leurs enregistrements). Toute l'équipe pourra les voir.</small>${dest.map(t => `<button class="alt" data-team="${esc(t.id)}">${esc(t.name)}</button>`).join('')}<button class="cancel">Annuler</button>`);
    sh.addEventListener('click', ev => { const x = ev.target.closest('[data-team]'); if (!x) return; const id = x.dataset.team; for (const s of perso) { s.team = id; edit('song', s, {}); for (const r of recsOf(s.id)) if (!r.team) { r.team = id; edit('rec', r, {}); } } sh.remove(); selMode(false); toast(perso.length + ' chant' + (perso.length > 1 ? 's' : '') + ' déplacé' + (perso.length > 1 ? 's' : '') + ' vers « ' + teamOf(id).name + ' »'); });
  }
  else if (a === 'del') {
    if (!ed.length) { toast('Tu ne peux pas supprimer ces chants.'); return; }
    ask('Supprimer ' + ed.length + ' chant' + (ed.length > 1 ? 's' : '') + ' ? Ils restent 20 jours dans la corbeille.', () => { for (const s of ed) { for (const r of recsOf(s.id)) remove('rec', r); remove('song', s); } selMode(false); toast(ed.length + ' chant' + (ed.length > 1 ? 's' : '') + ' dans la corbeille' + note); }, 'Supprimer');
  }
});
// quitter le mode sélection en changeant d'onglet
document.querySelector('.tabs').addEventListener('click', () => { if (document.body.classList.contains('selmode')) selMode(false); }, true);
// ---------- Recherche globale : résultats dans les autres onglets ----------
async function otherHits(q) {
  if (!q) return '';
  const f = fold(q), out = [];
  if (tab !== 'songs') { let n = 0; for (const s of songs.values()) if (inSpace(s) && songMatch(s, f) !== null) n++; if (n) out.push(['songs', '♪', n + ' chant' + (n > 1 ? 's' : '')]); }
  if (tab !== 'sets') { const n = [...sets.values()].filter(x => inSpace(x) && !x.template && foldOf(x, [x.name, ...itemsOf(x.id).map(itemTitle)].join(' ')).includes(f)).length; if (n) out.push(['sets', '📅', n + ' set' + (n > 1 ? 's' : '')]); }
  if (tab !== 'notes') { const n = (await allNotes()).filter(x => !x.deleted && foldOf(x, (x.title || '') + ' ' + (x.text || '')).includes(f)).length; if (n) out.push(['notes', '📝', n + ' note' + (n > 1 ? 's' : '')]); }
  return out.length ? `<div class="xsearch"><small>Aussi :</small>${out.map(([t, i, l]) => `<button type="button" data-xt="${t}">${i} ${l}</button>`).join('')}</div>` : '';
}
async function drawOtherHits() {
  const q = $('#q').value.trim(), box = $('#xsearch'); if (!box) return;
  const h = await otherHits(q); if ($('#q').value.trim() !== q) return;
  html(box, h); box.classList.toggle('hidden', !h);
}
$('#xsearch').addEventListener('click', e => {
  const b = e.target.closest('[data-xt]'); if (!b) return;
  const q = $('#q').value; document.querySelector(`.tabs [data-tab="${b.dataset.xt}"]`).click(); $('#q').value = q; renderTab(); drawOtherHits();
});

// ---------- Thèmes des chants ----------
const TAG_SUGG = ['Louange', 'Adoration', 'Célébration', 'Prière', 'Consécration', 'Sainte-Cène', 'Offrande', 'Bienvenue', 'Envoi', 'Noël', 'Pâques', 'Mariage', 'Baptême', 'Enfants', 'Créole', 'Anglais'];
function drawTags(s) {
  const ed = canEdit(s.team), mine = s.tags || [];
  const known = new Set(mine); for (const x of songs.values()) if ((x.team || null) === (s.team || null)) for (const g of x.tags || []) known.add(g);
  const all = [...new Set([...TAG_SUGG, ...[...known].sort((a, b) => a.localeCompare(b, 'fr'))])];
  html($('#s-tags'), ed ? all.map(g => `<button type="button" data-tag="${esc(g)}" class="${mine.includes(g) ? 'on' : ''}">${esc(g)}</button>`).join('') + '<button type="button" class="add" data-tagadd="1">+ Autre</button>'
    : mine.length ? mine.map(g => `<span class="on">${esc(g)}</span>`).join('') : '<span class="empty-st">Aucun thème.</span>');
}
$('#s-tags').addEventListener('click', e => {
  const s = curSong(), b = e.target.closest('button'); if (!s || !b || !canEdit(s.team)) return;
  const set = t => { edit('song', s, { tags: t }); drawTags(s); };
  if (b.dataset.tag) { const g = b.dataset.tag, t = s.tags || []; set(t.includes(g) ? t.filter(x => x !== g) : [...t, g]); haptic(); }
  else if (b.dataset.tagadd) {
    const sh = sheet('<p>Nouveau thème</p><input class="fld tg" placeholder="Ex. Saint-Esprit, Guérison…" autocomplete="off" maxlength="30"><button class="ok go">Ajouter</button><button class="cancel">Annuler</button>');
    const inp = sh.querySelector('.tg'); setTimeout(() => inp.focus(), 60);
    const go = () => { const g = clean(inp.value).replace(/^#/, ''); if (!g) return; const n = g[0].toUpperCase() + g.slice(1); const t = s.tags || []; if (!t.includes(n)) set([...t, n]); sh.remove(); };
    sh.querySelector('.go').onclick = go; inp.addEventListener('keydown', e2 => { if (e2.key === 'Enter') { e2.preventDefault(); go(); } });
  }
});
// ---------- Modèles de set ----------
// Un modèle est un set marqué « template » (sans date) : nom, heure, lieu, notes et chants
// (avec leurs réglages). On crée un nouveau set à partir de lui en un geste.
const DOW = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function nextDow(dow) { // prochaine date (aujourd'hui compris) pour ce jour de la semaine
  const d = dParse(todayISO()); if (dow == null || dow === '') return todayISO();
  d.setDate(d.getDate() + ((+dow - d.getDay() + 7) % 7));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
// Nom du nouveau set : nom du modèle + date (« Culte du 6 décembre »)
const tplName = t => { const d = dParse(nextDow(t.dow)); return clean(t.name || '') + (d ? ' du ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : ''); };
function copySet(src, fields, team) {
  const c = create('set', { name: '', date: '', notes: '', ...fields }, team);
  for (const it of itemsOf(src.id)) {
    const f = { setId: c.id, songId: it.songId, title: it.title, key: it.key || null, struct: it.struct || null, lead: it.lead || '', note: it.note || '', pos: it.pos };
    if (it.degs) f.degs = it.degs; if (it.chordpro) f.chordpro = it.chordpro; if (it.video) f.video = it.video;
    create('item', f, team);
  }
  return c;
}
function newSetSheet(team, tpls) {
  const sh = sheet('<p>Nouveau set</p><button class="ok blank">Set vide</button><small>Ou à partir d\'un modèle :</small><div class="tpls"></div><button class="cancel">Annuler</button>');
  html(sh.querySelector('.tpls'), tpls.map(t => { const n = itemsOf(t.id).length; return `<div class="tplrow"><button class="use" data-tpl="${esc(t.id)}"><b>${esc(clean(t.name || '') || 'Modèle')}</b><em>${[n + ' chant' + (n > 1 ? 's' : ''), t.dow !== '' && t.dow != null ? 'le ' + DOW[t.dow] : '', t.time && t.time.replace(':', 'h'), t.place].filter(Boolean).map(esc).join(' · ')}</em></button><button class="ed" data-edtpl="${esc(t.id)}" aria-label="Modifier le modèle">✎</button></div>`; }).join(''));
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('blank')) { sh.remove(); const s = create('set', { name: '', date: todayISO(), notes: '' }, team); return go('set', { id: s.id, focus: true }); }
    if (b.dataset.edtpl) { sh.remove(); return go('set', { id: b.dataset.edtpl }); }
    if (b.dataset.tpl) {
      const t = sets.get(b.dataset.tpl); if (!t) return;
      sh.remove();
      const c = copySet(t, { name: tplName(t), date: nextDow(t.dow), notes: t.notes || '', time: t.time || '', place: t.place || '' }, team);
      go('set', { id: c.id });
      toast('Set créé à partir du modèle « ' + clean(t.name || '') + ' » : vérifie la date.');
    }
  });
}
function saveAsTemplate(s) {
  const sh = sheet('<p>Enregistrer comme modèle</p><small>Le modèle garde les chants (avec tonalités, structures, notes, degrés), l\'heure, le lieu et les notes. Pas la date ni les enregistrements.</small><input class="fld tn" placeholder="Nom du modèle (ex. Culte du dimanche)" autocomplete="off"><label class="chk"><input type="checkbox" class="dw"> <span></span></label><button class="ok go">Enregistrer le modèle</button><button class="cancel">Annuler</button>');
  const d = dParse(s.date), inp = sh.querySelector('.tn');
  inp.value = clean(s.name || '').replace(/\s*(du|le)?\s*\d{1,2}(er)?\s+[a-zéû]+(\s+\d{4})?\s*$/i, '').trim() || clean(s.name || '');
  sh.querySelector('.chk span').textContent = d ? 'Proposer automatiquement le prochain ' + DOW[d.getDay()] : '';
  sh.querySelector('.chk').classList.toggle('hidden', !d); sh.querySelector('.dw').checked = !!d;
  sh.querySelector('.go').onclick = () => {
    const name = clean(inp.value); if (!name) { inp.focus(); return; }
    copySet(s, { name, template: true, dow: d && sh.querySelector('.dw').checked ? d.getDay() : '', notes: s.notes || '', time: s.time || '', place: s.place || '' }, s.team);
    sh.remove(); toast('Modèle « ' + name + ' » enregistré : il sera proposé avec le bouton +.');
  };
  setTimeout(() => inp.focus(), 60);
}
$('#grid').addEventListener('click', async e => {
  const rl = e.target.closest('[data-rl]'); if (rl) { const st = sets.get(rl.dataset.of); if (st) { haptic(); roleLineTap(st, rl.dataset.rl); } return; }
  if (e.target.closest('[data-demo]')) { demoCreate(); return; }
  if (e.target.closest('[data-demox]')) { ask('Retirer le set d\'exemple et ses chants ?', () => { demoRemove(); }, 'Retirer'); return; }
  if (e.target.closest('[data-roleask]')) { roleSheet(); return; }
  if (e.target.closest('[data-rolex]')) { setPref('roleAsk', 'non'); renderTab(); return; }
  const pp = e.target.closest('[data-prep]'); if (pp) { const st = sets.get(pp.dataset.prep); if (st) { haptic(); prepSheet(st); } return; }
  const pl = e.target.closest('[data-play]');
  if (pl) { const st = sets.get(pl.dataset.play); if (st) { await go('set', { id: st.id }); openStage(st, 0); } return; }
  const so = e.target.closest('[data-song]'); if (so) return go('song', { id: so.dataset.song });
  const se = e.target.closest('[data-set]'); if (se) return go('set', { id: se.dataset.set });
});
// comparateur préparé une seule fois (bien plus rapide que localeCompare à chaque comparaison)
const titleColl = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
const cmpTitle = (a, b) => titleColl.compare(a.title || '', b.title || '');
// ---------- Recherche dans les titres et les paroles ----------
// Sans tenir compte des accents ni des majuscules (« seche tout rivie » trouve « Séché tout riviè »).
const fold = v => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ');
const foldMemo = new WeakMap(); // texte replié d'un objet, refait seulement si le texte a changé
const foldOf = (o, t) => { const e = foldMemo.get(o); if (e && e.t === t) return e.f; const f = fold(t); foldMemo.set(o, { t, f }); return f; };
// Tous les chants dans l'ordre des titres : triés une seule fois tant que rien ne change
let azList = [], azGen = -1;
function songsAZ() {
  if (azGen === dataGen) return azList;
  const had = new Set(azList.map(s => s.id)), l = azList.map(s => songs.get(s.id)).filter(Boolean);
  for (const s of songs.values()) if (!had.has(s.id)) l.push(s);
  azList = l.sort(cmpTitle); azGen = dataGen; return azList;
}
// Index par chant : titre, infos (artiste, style, thèmes) et paroles « repliés ». Les lignes de paroles ne sont
// recalculées que pour les résultats affichés.
const srchIdx = new Map();
function songIdx(s) {
  let e = srchIdx.get(s.id); if (e && e.gen === dataGen) return e;
  const raw = [s.title, s.artist, s.style, ...(s.tags || [])].join(' ');
  if (!e || e.raw !== raw) { e = { gen: 0, raw, meta: fold(raw), title: fold(s.title || ''), src: e ? e.src : null, lyr: e ? e.lyr : '' }; srchIdx.set(s.id, e); }
  e.gen = dataGen; return e;
}
const foldTitle = s => songIdx(s).title;
const lyrLines = src => src.split('\n').filter(l => !/^\s*\{/.test(l)).map(l => l.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()).filter(l => l && !/^[|.\s%x×\d:()]+$/i.test(l));
function songLyr(s, e = songIdx(s)) { const src = s.chordpro || ''; if (e.src !== src) { e.lyr = src ? fold(lyrLines(src).join(' ')) : ''; e.src = src; } return e.lyr; }
// Prépare les paroles en arrière-plan (petits morceaux quand l'app est au repos), seulement quand on peut en avoir
// besoin : onglet Chants ouvert, ou champ de recherche touché. La première recherche est ainsi immédiate.
let warmOn = false, warmGen = -1;
function warmLyrics(ms = 0) {
  if (warmOn || warmGen === dataGen) return; warmOn = true;
  let all = null, i = 0, g = 0;
  const idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 50));
  const step = dl => {
    if (!all) { all = songsAZ(); g = dataGen; }
    const end = performance.now() + Math.min(10, Math.max(4, dl.timeRemaining()));
    while (i < all.length && performance.now() < end) songLyr(all[i++]);
    if (i < all.length) idle(step); else { warmOn = false; warmGen = g; }
  };
  setTimeout(() => idle(step), ms);
}
$('#q').addEventListener('focus', () => warmLyrics());
let qWords = { q: null, w: [] };
const wordsOf = q => { if (qWords.q !== q) qWords = { q, w: q.split(' ').filter(Boolean) }; return qWords.w; };
// Résultat : null (pas trouvé), true (titre, artiste, thème…) ou 'lyr' (trouvé dans les paroles, voir hitLine)
function songMatch(s, q) {
  if (!q) return true;
  const w = wordsOf(q), e = songIdx(s);
  if (w.every(x => e.meta.includes(x))) return true;
  const l = songLyr(s, e);
  return l && (l.includes(q) || w.every(x => l.includes(x))) ? 'lyr' : null;
}
// La ligne de paroles qui contient le texte cherché
function hitLine(s, q) {
  const l = lyrLines(s.chordpro || ''), n = l.map(fold);
  let i = n.findIndex(x => x.includes(q)); if (i < 0) i = n.findIndex(x => x.includes(wordsOf(q)[0]));
  return l[Math.max(0, i)] || '';
}
// Ordre des résultats d'une recherche : titre qui commence par le texte cherché, puis titre qui
// le contient, puis artiste/style/étiquettes, puis les paroles seulement.
function searchRank(s, q, m) {
  if (!q || m === null) return 9;
  if (m !== true) return 3;
  const t = foldTitle(s);
  if (t.startsWith(q)) return 0;
  if (t.includes(q) || wordsOf(q).every(w => t.includes(w))) return 1;
  return 2;
}
// Met en évidence le texte cherché dans la ligne (en ignorant les accents)
function markHit(line, q) {
  const f = fold(line); let k = f.indexOf(q), len = q.length;
  if (k < 0) { const w = q.split(' ').find(x => f.includes(x)); if (w) { k = f.indexOf(w); len = w.length; } }
  if (k < 0 || fold(line).length !== line.length) return esc(line); // positions sûres seulement si même longueur
  return esc(line.slice(0, k)) + '<mark>' + esc(line.slice(k, k + len)) + '</mark>' + esc(line.slice(k + len));
}
// Chants de cet espace, triés, avec les thèmes et le nombre de fois joués : refait seulement si quelque chose a changé
let songsB = { k: '' }, songsLast = null;
function songsBase() {
  const sort = pref('songSort', 'az'), k = [dataGen, space, sort, todayISO()].join('|');
  if (songsB.k === k) return songsB;
  const mine = songsAZ().filter(inSpace), plays = playCounts(space || null), used = new Map(); let nfav = 0;
  for (const x of mine) { if (x.fav) nfav++; for (const g of x.tags || []) used.set(g, (used.get(g) || 0) + 1); }
  // déjà dans l'ordre des titres : les autres tris partent de là (à égalité, l'ordre des titres reste)
  const tsOf = x => { let m = 0; for (const t of Object.values(x._ts || {})) if (typeof t === 'number' && t > m) m = t; return m; };
  const keyIdx = k => { const r = /m$/.test(k || '') ? k.slice(0, -1) : k; const i = ROOTS.indexOf(r); return i < 0 ? 99 : i * 2 + (/m$/.test(k || '') ? 1 : 0); };
  const val = sort === 'recent' ? x => -tsOf(x) : sort === 'played' ? x => -(plays.get(x.id) || 0) : sort === 'key' ? x => keyIdx(x.key) : null;
  if (val) { const v = new Map(mine.map(x => [x, val(x)])); mine.sort((a, b) => v.get(a) - v.get(b)); }
  return songsB = { k, mine, plays, used, nfav, sort };
}
function renderSongs() {
  const q = fold($('#q').value.trim()), B = songsBase(), { mine, plays, used, nfav, sort } = B; warmLyrics(1500);
  let tf = pref('tagFilter', ''); if (tf && tf !== '★' && !used.has(tf)) tf = ''; if (tf === '★' && !nfav) tf = '';
  // barre : favoris et thèmes (le tri, la sélection et l'import sont à côté de la recherche)
  const tri = mine.length > 1 && sort !== 'az' && SORTS[sort];
  $('#l-sort').classList.toggle('hidden', mine.length < 2); $('#l-sort').classList.toggle('on', !!tri);
  $('#l-more').classList.toggle('hidden', mine.length < 2 && !canEdit(space || null));
  html($('#tagbar'), (tri ? `<button data-sort="1" class="sortb">↕ ${tri}</button>` : '')
    + (used.size || nfav ? `<button data-tf="" class="${tf ? '' : 'on'}">Tous</button>` : '') + (nfav ? `<button data-tf="★" class="${tf === '★' ? 'on' : ''}">★ Favoris <i>${nfav}</i></button>` : '')
    + [...used].sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(([g, n]) => `<button data-tf="${esc(g)}" class="${g === tf ? 'on' : ''}">${esc(g)} <i>${n}</i></button>`).join(''));
  $('#tagbar').classList.toggle('hidden', !tri && !used.size && !nfav);
  // Chaque lettre de plus part des résultats précédents (ils ne peuvent que diminuer)
  const L = songsLast, from = L && L.B === B && L.tf === tf && L.q && q.startsWith(L.q) ? L.list : mine, found = [], by = [[], [], [], []], lyr = new Set();
  for (const s of from) {
    if (tf === '★' ? !s.fav : tf && !(s.tags || []).includes(tf)) continue;
    const m = songMatch(s, q); if (m === null) continue;
    found.push(s); if (q) by[searchRank(s, q, m)].push(s); if (m === 'lyr') lyr.add(s.id);
  }
  songsLast = { B, tf, q, list: found };
  const list = q ? by.flat() : found;
  $('#count').textContent = mine.length + (mine.length > 1 ? ' chants' : ' chant');
  songListIds = list.map(s => s.id);
  const sig = 'songs|' + dataGen + '|' + space + '|' + q + '|' + tf + '|' + sort + '|' + notation + '|' + document.body.classList.contains('selmode') + '|' + [...selSet].join(',') + '|' + list.length;
  htmlRowsLazy($('#grid'), list.length, k => { const s = list[k]; return `<button class="songc${selSet.has(s.id) ? ' sel' : ''}" data-song="${esc(s.id)}"><span class="art${s.key ? keyTone(s.key) : ' none'}">${s.key ? esc(keyLabel(s.key)) : '♪'}</span><span class="tx"><span class="l1"><b>${s.fav ? '<em class="favs">★</em>' : ''}${esc(clean(s.title || '') || 'Sans titre')}</b>${clean(s.chordpro || '') ? '<i class="cpb" title="Paroles et accords dans la fiche">Paroles</i>' : ''}</span><span class="meta">${plays.get(s.id) ? `<em class="plays">▶ ${plays.get(s.id)}×</em>` : ''}${esc([s.artist, s.bpm && s.bpm + ' BPM', s.sig, s.style].filter(Boolean).join(' · '))}</span>${pillsHTML(s.struct, true)}${(s.tags || []).length ? `<span class="tagl">${s.tags.map(g => `<i>${esc(g)}</i>`).join('')}</span>` : ''}${lyr.has(s.id) ? `<span class="lyhit">« ${markHit(hitLine(s, q), q)} »</span>` : ''}</span></button>`; },
    !q && !tf && nowSyncing() ? nsyncHTML(space ? 'des chants de l\'équipe' : 'de tes chants') : emptyHTML(q || tf ? 'search' : 'songs', q ? 'Aucun résultat' : tf ? 'Aucun chant ici' : canEdit(space || null) ? 'Aucun chant.<br>Touche + pour créer la première fiche.' : 'Aucun chant dans l\'équipe pour l\'instant.'), sig, 'songs|' + space + '|' + q + '|' + tf + '|' + sort);
}
// ---------- Temps de l'année chrétienne : couleurs de saison et verset du jour ----------
// Thème de Noël : automatiquement du 1er décembre au 6 janvier (Épiphanie), sauf s'il est désactivé
const xmasTime = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
function applySeason() {
  const on = pref('xmas', 'auto') !== 'off' && xmasTime();
  if (document.body.classList.contains('xmas') !== on) { document.body.classList.toggle('xmas', on); if (typeof syncBarColor === 'function') { barColor = ''; syncBarColor(); } }
}
// ---------- Mon rôle : l'accueil s'adapte ----------
// Un ou plusieurs rôles, gardés sur l'appareil et dans un petit document perso (« role-<moi> »)
// pour les retrouver partout. Dans les équipes, ils s'ajoutent à mes pastilles (onglet Membres).
const MYROLES = [['musicien', '🎸', 'Musicien', 'Tonalités, structures, ta partie, audios à travailler'], ['dm', '🎼', 'Directeur musical', 'Ce qui manque au set, ordre, répétitions, mode scène'], ['choriste', '🎶', 'Choriste', 'Voix guides, qui dirige chaque chant, paroles'], ['lead', '🎤', 'Lead', 'Les chants que tu diriges, tes tonalités, mode scène']];
const ROLE_TAG = { dm: 'Direction musicale', choriste: 'Choriste', lead: 'Lead' };
const INSTRS = ['Piano', 'Clavier', 'Guitare', 'Guitare électrique', 'Basse', 'Batterie', 'Percussions', 'Violon', 'Saxophone', 'Trompette'];
const roleDoc = () => user ? pnotes.get('role-' + user.id) : null;
const myRoles = () => { const d = roleDoc(), v = d && d.roles != null ? d.roles : pref('roles', ''); return String(v).split(',').filter(x => MYROLES.some(r => r[0] === x)); };
function setMyRoles(list) {
  const v = list.join(','); setPref('roles', v); setPref('roleAsk', 'non');
  if (!user) return;
  const id = 'role-' + user.id; let o = pnotes.get(id);
  if (!o) { o = { id, type: 'role', parentId: null, team: null, _ts: {}, ver: 0, seq: 0 }; pnotes.set(id, o); }
  if (o.roles !== v) { sysEdit('pnote', o, { roles: v }); pushSoon(200); }
}
// Rôle choisi avant de se connecter : on le range dans le compte à la première occasion
function roleLink() { if (user && !roleDoc() && pref('roles', '')) setMyRoles(pref('roles', '').split(',')); }
// Mes pastilles dans mes équipes : on ajoute les rôles choisis et on retire ceux enlevés ; le reste est gardé
async function roleTags(list, instr, before = []) {
  setPref('instr', (instr || []).join(',')); // repris en rejoignant une équipe
  if (!user || !sb) return;
  for (const m of members.filter(x => x.user_id === user.id)) {
    const old = m.tags || [], low = new Set(old.map(x => x.toLowerCase()));
    const drop = before.filter(r => !list.includes(r) && ROLE_TAG[r]).map(r => ROLE_TAG[r].toLowerCase());
    const add = [...list.map(r => ROLE_TAG[r]).filter(Boolean), ...(instr || [])].filter(x => !low.has(x.toLowerCase()));
    const tags = [...old.filter(x => !drop.includes(x.toLowerCase())), ...add].slice(0, 12);
    if (tags.join('|') === old.join('|')) continue;
    const { error } = await sb.rpc('set_member_tags', { p_team: m.team_id, p_user: user.id, p_tags: tags });
    if (!error) m.tags = tags;
  }
  setPref('teams', JSON.stringify({ teams, members }));
}
const roleChips = (sel, ins) => MYROLES.map(([k, i, n, t]) => `<button type="button" class="rolec${sel.has(k) ? ' on' : ''}" data-myrole="${k}" aria-pressed="${sel.has(k)}"><i>${i}</i><span><b>${n}</b><small>${t}</small></span></button>`).join('')
  + (sel.has('musicien') ? `<small>Ton instrument (facultatif)</small><div class="chips">${INSTRS.map(x => `<button type="button" class="chip${ins.has(x) ? ' on' : ''}" data-instr="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '');
function rolePick(box, sel, ins, onChange) {
  const draw = () => html(box, roleChips(sel, ins)); draw();
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-myrole],[data-instr]'); if (!b) return;
    const [s, k] = b.dataset.myrole ? [sel, b.dataset.myrole] : [ins, b.dataset.instr]; s.has(k) ? s.delete(k) : s.add(k); haptic(); draw(); if (onChange) onChange();
  });
}
const myInstr = () => new Set([...pref('instr', '').split(','), ...members.filter(x => user && x.user_id === user.id).flatMap(m => m.tags || [])].filter(t => INSTRS.includes(t)));
function roleSheet() {
  const before = myRoles(), sel = new Set(before), ins = myInstr();
  const sh = sheet('<p>Ton rôle</p><small class="calsum">Choisis un ou plusieurs rôles : l\'accueil et « Me préparer » s\'adaptent. Tu peux en changer quand tu veux.</small><div class="rolebox"></div><button class="ok rolego">Enregistrer</button><button class="cancel">Annuler</button>');
  rolePick(sh.querySelector('.rolebox'), sel, ins);
  sh.querySelector('.rolego').onclick = () => { const l = MYROLES.map(r => r[0]).filter(k => sel.has(k)); setMyRoles(l); roleTags(l, [...ins], before).then(() => { if (tab === 'members') renderTab(); }).catch(() => {}); sh.remove(); renderTab(); toast(l.length ? 'Accueil adapté à ton rôle' : 'Accueil standard'); };
}
const roleAskCard = () => myRoles().length || pref('roleAsk', '') === 'non' || !(songs.size || sets.size || space) ? '' : '<div class="roleask"><span><b>Quel est ton rôle ?</b><small>Musicien, directeur musical, choriste, lead : l\'accueil s\'adapte.</small></span><button type="button" class="ok" data-roleask>Choisir</button><button type="button" class="rax" data-rolex aria-label="Ne plus demander">✕</button></div>';
const myNames = () => [...new Set([pref('myname', ''), ...members.filter(m => user && m.user_id === user.id).map(m => m.name || '')].map(x => fold(clean(x))).filter(Boolean))];
const myLeadItems = s => { const n = myNames(); return itemsOf(s.id).filter(it => leadsOf(it).some(x => n.includes(fold(x)))); };
const voiceAudios = it => itemAudios(it).filter(r => r.voice);
// Lignes ajoutées sur le prochain set, selon le rôle
function roleLines(s) {
  const R = myRoles(), its = itemsOf(s.id), out = []; if (!R.length || !its.length) return '';
  const row = (k, i, t, ok) => out.push(`<button type="button" class="hrole${ok ? ' ok' : ''}" data-rl="${k}" data-of="${esc(s.id)}"><i>${i}</i><span>${t}</span><em>›</em></button>`), pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
  if (R.includes('dm')) {
    const k = its.filter(it => !itemKey(it)).length, l = its.filter(it => !clean(it.lead || '')).length, st = its.filter(it => !(itemSt(it) || []).length).length;
    const m = [k && k + ' sans tonalité', l && l + ' sans lead', st && st + ' sans structure'].filter(Boolean);
    row('dm', '🎼', m.length ? 'À compléter : ' + m.join(' · ') : 'Tonalités, leads et structures : tout est rempli', !m.length);
  }
  if (R.includes('lead')) { const m = myLeadItems(s); row('lead', '🎤', m.length ? 'Tu diriges ' + pl(m.length, 'chant') + ' : ' + esc(m.map(itemTitle).join(', ')) : 'Aucun chant à ton nom pour l\'instant'); }
  if (R.includes('choriste')) { const n = its.reduce((x, it) => x + voiceAudios(it).length, 0); row('choriste', '🎶', n ? 'Écouter ' + (n > 1 ? 'les ' + n + ' voix guides' : 'la voix guide') : 'Aucune voix guide pour ce set'); }
  if (R.includes('musicien')) { const n = its.filter(it => !isReady(it)).length; row('musicien', '🎸', n ? pl(n, 'chant') + ' à travailler' : 'Tu connais tous les chants', !n); }
  return '<div class="hroles">' + out.join('') + '</div>';
}
// Ce qui manque au set, chant par chant (directeur musical)
function missSheet(s) {
  const l = itemsOf(s.id).map((it, i) => ({ it, i, m: [!itemKey(it) && 'tonalité', !clean(it.lead || '') && 'lead', !(itemSt(it) || []).length && 'structure', !itemAudios(it).length && 'audio'].filter(Boolean) })).filter(x => x.m.length);
  const sh = sheet(`<p>À compléter</p><small class="calsum">${l.length ? esc(clean(s.name || '') || 'Set sans nom') + ' · touche un chant pour l\'ouvrir' : 'Rien ne manque 👍'}</small><div class="prepsh">${l.map(x => `<div class="ppit" data-ms="${esc(x.it.id)}"><button type="button" class="ppgo"><b>${x.i + 1}. ${esc(itemTitle(x.it))}</b><small>Manque : ${x.m.join(', ')}</small></button></div>`).join('')}</div><button class="cancel">Fermer</button>`);
  sh.addEventListener('click', async e => { const b = e.target.closest('[data-ms]'); if (!b) return; sh.remove(); await go('set', { id: s.id }); go('item', { id: s.id, item: b.dataset.ms }); });
}
function roleLineTap(s, k) {
  if (k === 'dm') return missSheet(s);
  if (k === 'lead') { const n = myLeadItems(s).flatMap(leadsOf).find(x => myNames().includes(fold(x))); setPref('prepWho', n || ''); return prepSheet(s); }
  if (k === 'choriste') { const seen = new Set(), l = itemsOf(s.id).flatMap(it => voiceAudios(it).map(r => ({ id: r.id, t: itemTitle(it) + ' – ' + r.voice, d: r.d || 0, o: r.owner || r.uid || (user && user.id) }))).filter(x => !seen.has(x.id) && seen.add(x.id)); if (l.length) return playAll(0, l); toast('Une voix guide s\'enregistre depuis un chant : choisis Soprano, Alto, Ténor… avant d\'enregistrer.'); return; }
  setPref('prepWho', ''); prepSheet(s);
}
// ---------- Set d'exemple (chants du domaine public), pour découvrir l'app ----------
function demoCreate() {
  if ([...sets.values()].some(x => x.demo && !x.deleted)) return;
  const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  const L = [['Amazing Grace', 'John Newton', 'G', '72', '3/4', 'I C1 C2 C3 Fin', 'Lead 1', '{c: Couplet 1}\nA[G]mazing grace, how [C]sweet the [G]sound\nThat saved a wretch like [D]me\nI [G]once was lost, but [C]now am [G]found\nWas blind but [D]now I [G]see'],
    ['À toi la gloire', 'Edmond Budry', 'D', '100', '4/4', 'I C1 R C2 R', 'Lead 2', ''], ['Douce nuit', 'Franz Gruber', 'C', '66', '3/4', 'I C1 C2 C3', 'Lead 1', '']];
  const set = create('set', { name: 'Set d\'exemple', date: d.toISOString().slice(0, 10), time: '10:00', place: 'Église', notes: 'Un exemple pour découvrir : modifie-le ou retire-le quand tu veux.', demo: 1 });
  L.forEach(([title, artist, key, bpm, sig, st, lead, cp], pos) => { const s = create('song', { title, artist, key, bpm, sig, dur: 0, style: '', struct: parseSt(st), links: '', notes: '', demo: 1, ...(cp ? { chordpro: cp } : {}) }); create('item', { setId: set.id, songId: s.id, title, key: null, struct: null, lead, note: pos ? '' : 'Commencer doucement', pos }); });
  space = ''; setPref('space', ''); tab = 'sets'; setPref('tab', tab); nav = []; render(); toast('Set d\'exemple créé');
}
function demoRemove() {
  const used = id => [...items.values()].some(i => i.songId === id && !(sets.get(i.setId) || {}).demo);
  for (const x of [...sets.values()].filter(x => x.demo)) { for (const it of itemsOf(x.id)) remove('item', it); remove('set', x); }
  for (const g of [...songs.values()].filter(x => x.demo && !used(x.id) && !recsOf(x.id).length)) remove('song', g); // gardé s'il sert ailleurs
  render(); toast('Exemple retiré');
}
// ---------- « Me préparer » : ma page pour le prochain set ----------
// Chants, tonalités, qui dirige, ma partie, audios à travailler et répétitions, sur une seule page.
// « Je le connais » est rangé dans mes notes perso du chant du set (visible par moi seul, synchronisé).
const isReady = it => !!((pnoteOf(it.id) || {}).ready);
const prepTxt = s => { const l = itemsOf(s.id), n = l.filter(isReady).length; return n ? ` <i>${n}/${l.length}</i>` : ''; };
const itemAudios = it => { const seen = new Set(); return [...recsOf(it.id), ...(it.songId ? recsOf(it.songId) : []), officialOf(it.songId)].filter(r => r && !r.deleted && !seen.has(r.id) && seen.add(r.id)); };
const leadsOf = it => clean(it.lead || '').split(/\s*(?:,|;|\/|&|\+| et )\s*/i).filter(Boolean);
async function prepSheet(set) {
  await rehLoadNotes();
  const sh = sheet('<div class="prep"></div><button class="cancel">Fermer</button>'); sh.classList.add('prepsh');
  const box = sh.querySelector('.prep'); let who = pref('prepWho', ''), todo = false;
  const shown = () => itemsOf(set.id).filter(it => (!who || leadsOf(it).some(n => fold(n) === fold(who))) && (!todo || !isReady(it)));
  const draw = () => {
    const today = todayISO(), its = itemsOf(set.id), ok = its.filter(isReady).length, d = dParse(set.date);
    const names = [...new Map(its.flatMap(leadsOf).map(n => [fold(n), n])).values()];
    if (who && !names.some(n => fold(n) === fold(who))) who = '';
    const days = d ? Math.round((d - dParse(today)) / 864e5) : null, when = days == null ? 'Date à fixer' : days < 0 ? 'Passé' : days === 0 ? 'Aujourd\'hui' : days === 1 ? 'Demain' : 'Dans ' + days + ' jours';
    const ups = [...sets.values()].filter(x => inSpace(x) && !x.template && !x.deleted && (x.date || '9999') >= today && itemsOf(x.id).length).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    const reh = rehUpcoming().filter(r => !set.date || !r.date || r.date <= set.date), list = shown(), aud = list.flatMap(itemAudios);
    html(box, `<p>${esc(clean(set.name || '') || 'Set sans nom')}</p><small class="ppw"><b>${when}</b>${evLine(set) ? ' · ' + esc(evLine(set)) : ''}</small>`
      + (ups.length > 1 ? `<select class="fld ppset" aria-label="Choisir le set">${(ups.includes(set) ? ups : [set, ...ups]).map(x => `<option value="${esc(x.id)}"${x === set ? ' selected' : ''}>${esc([dShort(x.date), clean(x.name || '') || 'Set sans nom'].filter(Boolean).join(' · '))}</option>`).join('')}</select>` : '')
      + `<div class="ppbar"><span><i style="width:${its.length ? ok / its.length * 100 : 0}%"></i></span><b>${ok} / ${its.length} prêt${ok > 1 ? 's' : ''}</b></div>`
      + `<div class="row2"><button type="button" class="ok pplay"${aud.length ? '' : ' disabled'}>▶ Tout écouter${aud.length ? ' (' + aud.length + ')' : ''}</button><button type="button" class="alt pprep">Répéter</button></div>`
      + (reh.length ? `<h4>Répétitions avant</h4>${reh.slice(0, 3).map(r => { const me = r.team && myRsvp(r); return `<div class="pprh" data-rh="${esc(r.id)}"><span><b>${esc(rehDateTxt(r))}</b><small>${esc([/^https?:/.test(r.place || '') ? '' : r.place, rehLink(r)].filter(Boolean).join(' · '))}</small></span>${r.team && user ? `<span class="pprv">${Object.entries(RSVP).map(([k, [i, t]]) => `<button type="button" data-ans="${k}" class="${me && me.ans === k ? 'on' : ''}" aria-label="${t}" title="${t}">${i}</button>`).join('')}</span>` : ''}</div>`; }).join('')}` : '')
      + `<h4>Chants</h4><div class="chips ppf"><button type="button" data-todo class="${todo ? 'on' : ''}">À travailler</button>${names.map(n => `<button type="button" data-who="${esc(n)}" class="${who && fold(who) === fold(n) ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>`
      + (list.map(it => {
        const a = itemAudios(it), song = songs.get(it.songId), pn = [pnoteOf(it.id), song && pnoteOf(song.id)].map(x => x && clean(x.text || '')).filter(Boolean), mine = [...pn, myPartsText(it) || (song ? myPartsText(song) : '')].filter(Boolean).join(' · ');
        return `<div class="ppit${isReady(it) ? ' ok' : ''}" data-pit="${esc(it.id)}"><button type="button" class="ppok" aria-pressed="${isReady(it)}" aria-label="Je le connais" title="Je le connais">✓</button><button type="button" class="ppgo"><b>${its.indexOf(it) + 1}. ${esc(itemTitle(it))}</b><small>${esc([it.lead && 'Lead : ' + clean(it.lead), clean(it.note || '')].filter(Boolean).join(' · '))}</small>${mine ? `<small class="ppm">Ma partie : ${esc(mine)}</small>` : ''}</button>${itemKey(it) ? `<em>${esc(keyLabel(itemKey(it)))}</em>` : ''}${a.length ? `<button type="button" class="ppa" aria-label="Écouter">▶${a.length > 1 ? '<i>' + a.length + '</i>' : ''}</button>` : ''}</div>`;
      }).join('') || `<small class="ppe">${todo ? 'Tout est prêt 🎉' : 'Aucun chant.'}</small>`));
  };
  const listen = l => { const r = l.flatMap(it => itemAudios(it).map(x => ({ id: x.id, t: itemTitle(it) + (clean(x.title || '') ? ' – ' + clean(x.title) : ''), d: x.d || 0, o: x.owner || x.uid || (user && user.id) }))); const seen = new Set(); const u = r.filter(x => !seen.has(x.id) && seen.add(x.id)); if (u.length) playAll(0, u); };
  sh.addEventListener('change', e => { if (e.target.classList.contains('ppset')) { const s = sets.get(e.target.value); if (s) { set = s; draw(); } } });
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('cancel')) return;
    const row = b.closest('[data-pit]'), it = row && items.get(row.dataset.pit);
    if (b.dataset.ans) { const r = pnotes.get(b.closest('[data-rh]').dataset.rh); if (r) { setRsvp(r, b.dataset.ans); draw(); } }
    else if (b.dataset.who) { who = who && fold(who) === fold(b.dataset.who) ? '' : b.dataset.who; setPref('prepWho', who); draw(); }
    else if ('todo' in b.dataset) { todo = !todo; draw(); }
    else if (b.classList.contains('pplay')) listen(shown());
    else if (b.classList.contains('pprep')) { sh.remove(); await go('set', { id: set.id }); rehearsal(set); }
    else if (it && b.classList.contains('ppok')) { if (!user) { toast('Connecte-toi (☁️) pour garder ta progression.'); return; } setMyPnote(it, { ready: !isReady(it) }); haptic(); draw(); if (curView() === 'list') renderTab(); }
    else if (it && b.classList.contains('ppa')) listen([it]);
    else if (it && b.classList.contains('ppgo')) { sh.remove(); await go('set', { id: set.id }); go('item', { id: set.id, item: it.id }); }
  });
  sh.__rh = () => { if (sets.get(set.id) && !set.deleted) draw(); };
  draw();
}
function verseCard(q) {
  if (q || !window.SEASONS || pref('verse', '1') !== '1' || pref('verseHide', '') === todayISO()) return '';
  const k = SEASONS.seasonOf(new Date()), [txt, ref] = SEASONS.verseOf(new Date(), k), [nm, ic] = SEASONS.NAMES[k];
  return `<div class="vday"><div class="vh"><span>${ic} ${esc(nm)} · Verset du jour</span><button type="button" data-vx aria-label="Masquer pour aujourd'hui">✕</button></div><p>« ${esc(txt)} »</p><div class="vf"><em>${esc(ref)}</em><button type="button" data-vshare>Partager</button></div></div>`;
}
$('#grid').addEventListener('click', async e => {
  if (e.target.closest('[data-vx]')) { setPref('verseHide', todayISO()); renderTab(); toast('Verset masqué pour aujourd\'hui'); return; }
  if (e.target.closest('[data-vshare]')) {
    const k = SEASONS.seasonOf(new Date()), [txt, ref] = SEASONS.verseOf(new Date(), k), t = '« ' + txt + ' » — ' + ref + ' (Segond 1910)';
    try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copié'); } } catch (x) {}
  }
});
function renderSets() {
  const q = $('#q').value.trim().toLowerCase(), today = todayISO();
  const mine = [...sets.values()].filter(x => inSpace(x) && !x.template);
  const list = mine.filter(s => !q || [s.name, ...itemsOf(s.id).map(itemTitle)].join(' ').toLowerCase().includes(q));
  const up = list.filter(s => (s.date || '9999') >= today).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const past = list.filter(s => (s.date || '9999') < today).sort((a, b) => b.date.localeCompare(a.date));
  $('#count').textContent = mine.length + (mine.length > 1 ? ' sets' : ' set');
  const card = (s, p) => {
    const d = dParse(s.date);
    return `<button class="setc${p ? ' past' : ''}" data-set="${esc(s.id)}"><span class="dt">${d ? `<small>${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b>` : '<small>&nbsp;</small><b>—</b>'}</span><span class="bd"><b>${esc(clean(s.name || '') || 'Set sans nom')}</b><span>${esc(setSummary(s))}</span><span>${esc(itemsOf(s.id).map(itemTitle).join(' · ') || 'Aucun chant')}</span></span></button>`;
  };
  const hero = s => {
    const d = dParse(s.date), its = itemsOf(s.id);
    const days = d ? Math.round((dParse(s.date) - dParse(today)) / 864e5) : null;
    const when = days == null ? 'Prochain set' : days === 0 ? 'Aujourd\'hui' : days === 1 ? 'Demain' : 'Dans ' + days + ' jours';
    const R = myRoles(), mine = R.includes('lead') ? myLeadItems(s) : [], prep1 = R.length && !R.includes('dm') && !R.includes('lead');
    return `<div class="hero${prep1 ? ' prep1' : ''}" data-set="${esc(s.id)}" role="button" tabindex="0"><div class="hl"><span>${when}</span>${d ? `<em>${esc([d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), s.time && s.time.replace(':', 'h'), s.place].filter(Boolean).join(' · '))}</em>` : ''}</div>`
      + `<h2>${esc(clean(s.name || '') || 'Set sans nom')}</h2>`
      + `<ol>${its.slice(0, 4).map(it => `<li${mine.includes(it) ? ' class="mine"' : ''}><span>${esc(itemTitle(it))}${(R.includes('choriste') || R.includes('dm')) && clean(it.lead || '') ? ` <small>${esc(clean(it.lead))}</small>` : ''}</span>${itemKey(it) ? `<b>${esc(keyLabel(itemKey(it)))}</b>` : ''}</li>`).join('')}${its.length > 4 ? `<li class="more">+ ${its.length - 4} autre${its.length > 5 ? 's' : ''}</li>` : ''}${its.length ? '' : '<li class="more">Aucun chant pour l\'instant</li>'}</ol>` + roleLines(s)
      + (its.length ? `<button class="hplay" data-play="${esc(s.id)}" type="button"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>Mode scène</button>` : '') + (its.length ? `<button class="hprep" data-prep="${esc(s.id)}" type="button">Me préparer${prepTxt(s)}</button>` : '') + (s.demo ? '<button type="button" class="hdemo" data-demox>Retirer l\'exemple</button>' : '') + '</div>';
  };
  const first = !q && up[0];
  const top = first ? hero(first) : '', rest = (up.length > (first ? 1 : 0) ? '<h4>À venir</h4>' + up.slice(first ? 1 : 0).map(s => card(s)).join('') : '') + (past.length ? '<h4>Passés</h4>' + past.map(s => card(s, true)).join('') : '');
  const none = () => (!q && nowSyncing() ? nsyncHTML(space ? 'des sets de l\'équipe' : 'de tes sets') : '') || emptyHTML(q ? 'search' : 'sets', q ? 'Aucun résultat' : canEdit(space || null) ? 'Aucun set.<br>Touche + pour préparer le premier.' : 'Aucun set dans l\'équipe pour l\'instant.') + (!q && !space ? '<button type="button" class="alt demobtn" data-demo>Créer un set d\'exemple</button>' : '');
  // le prochain set d'abord, puis le verset du jour et la question du rôle
  html($('#grid'), top + verseCard(q) + (q ? '' : roleAskCard()) + (rest || (top ? '' : none())));
}

// ---------- Enregistrements d'une fiche (chant ou chant d'un set) ----------
// Chaque enregistrement est un document à part : chacun peut ajouter les siens.
function renderRecs(host, parentId, suggest, extra = [], opts = {}) {
  // extra : enregistrements montrés en plus (ex. l'officiel d'un chant, fait pendant une répétition)
  // opts.st : structure (pour ranger les parties) ; opts.pick : chant du set (choix 🎧 de l'enregistrement écouté)
  const all = [...extra.filter(r => r && r.parentId !== parentId), ...recsOf(parentId)];
  const order = partsOf(opts.st);
  const rank = r => { if (!r.part) return -1; const f = partList(r.part)[0]; return (order.includes(f) ? order.indexOf(f) : 999) + partList(r.part).length / 100; };
  const list = all.map((r, i) => [r, i]).sort((a, b) => (rank(a[0]) - rank(b[0])) || (a[1] - b[1])).map(x => x[0]);
  const picked = opts.pick ? listenRecOf(opts.pick) : null;
  const ro = r => !(user && (r.owner === user.id || (!r.owner && !r.team))) && !canEdit(r.team) && r.team;
  const sig = list.map(r => [r.id, r.title, r.d, ro(r) ? 1 : 0, r.official ? 1 : 0, canEdit(r.team) ? 1 : 0, r.part || '', picked === r ? 1 : 0].join('|')).join('/') + '#' + order.join();
  host.recSuggest = suggest;
  if (host.__sig === sig) return;
  host.__sig = sig;
  const keep = {}; host.querySelectorAll('.rec').forEach(c => { keep[c.dataset.id] = c; });
  host.innerHTML = '';
  const hasParts = list.some(r => r.part);
  let group = null;
  for (const r of list) {
    // Titres de groupe : « Chant complet », puis « Par partie »
    const g = r.part ? 'parts' : 'full';
    if (hasParts && g !== group) { group = g; const h = document.createElement('div'); h.className = 'rgh'; h.textContent = g === 'full' ? 'Chant complet' : 'Par partie'; host.append(h); }
    let c = keep[r.id];
    if (!c) { c = chip(r.id, r.d || 0, r.title); loadAudio(r.id); }
    else setTitle(c, r.title);
    c.classList.toggle('ro', !!ro(r));
    const by = r.team && r.owner && r.owner !== (user && user.id) ? memberName(r.team, r.owner) : '';
    c.title = by ? 'Enregistré par ' + by : '';
    // Partie (pastille) : touchée → changer la partie
    let pb = c.querySelector('.pbadge');
    if (!pb) { pb = document.createElement('button'); pb.type = 'button'; pb.className = 'pbadge'; c.querySelector('.row').prepend(pb); }
    pb.innerHTML = r.part ? partList(r.part).map(x => `<i style="--c:${partColor(x)}">${esc(x)}</i>`).join('') : 'Complet';
    pb.classList.toggle('full', !r.part);
    // 🎧 : enregistrement complet écouté pour ce set
    let pk = c.querySelector('.pick');
    if (opts.pick && !r.part) {
      if (!pk) { pk = document.createElement('button'); pk.type = 'button'; pk.className = 'pick'; pk.textContent = '🎧'; c.querySelector('.sh').before(pk); }
      pk.classList.toggle('on', picked === r);
      pk.classList.toggle('hidden', picked !== r && !canEdit(opts.pick.team));
      pk.setAttribute('aria-label', picked === r ? 'Écouté dans ce set' : 'Écouter celui-ci dans ce set');
    } else if (pk) pk.remove();
    // Étoile : enregistrement officiel du chant (modifiable par les responsables, chant complet seulement)
    let st = c.querySelector('.star');
    if (!st) { st = document.createElement('button'); st.type = 'button'; st.className = 'star'; c.querySelector('.sh').before(st); }
    st.textContent = r.official ? '★' : '☆';
    st.classList.toggle('on', !!r.official);
    st.classList.toggle('hidden', !!r.part || (!r.official && !canEdit(r.team)));
    st.setAttribute('aria-label', r.official ? 'Enregistrement officiel' : 'Marquer comme officiel');
    c.classList.toggle('off', !!r.official);
    const from = r.parentId !== parentId && items.get(r.parentId);
    let fr = c.querySelector('.from');
    if (from) { const set = sets.get(from.setId); if (!fr) { fr = document.createElement('span'); fr.className = 'from'; c.querySelector('.mid').append(fr); } fr.textContent = 'Enregistré en répétition' + (set ? ' · ' + (clean(set.name || '') || 'set') + (set.date ? ' du ' + dShort(set.date) : '') : ''); }
    else if (fr) fr.remove();
    host.append(c);
  }
}
async function loadAudio(id) {
  if (urls[id]) return;
  const a = await getAudio(id);
  if (a) { const bl = await playableBlob(a); if (!urls[id]) { urls[id] = URL.createObjectURL(bl); memBlob(id, bl); } }
}
// Audio en MP4 « en flux » (fragmenté, ex. enregistré sur iPad/iPhone) : réécrit une fois en MP4
// classique sur l'appareil (même son, sans réencodage). Le lecteur de Chrome sur Android lit parfois
// mal le format fragmenté (volume qui baisse, durée fausse) ; le format classique est lu partout.
async function playableBlob(a) {
  if (!a || !a.blob || a.norm || a.backup || !/mp4|m4a|aac|^$/.test(baseType(a.blob.type) || '')) return a && a.blob;
  try {
    const fixed = remuxFmp4(await a.blob.arrayBuffer());
    const blob = fixed ? new Blob([fixed], { type: 'audio/mp4' }) : a.blob;
    await putAudio({ ...a, blob, norm: 1 });
    return blob;
  } catch (e) { return a.blob; }
}
// Renommer / supprimer depuis un lecteur d'une fiche
function recOp(c, op, title) {
  const r = recDocs.get(c.dataset.id); if (!r) return;
  if (op === 'rename') edit('rec', r, { title: clean(title) });
  else remove('rec', r);
  refreshUI(true);
}
function newRec(parentId, team, title, part, voice) {
  return (id, d, t) => {
    const r = { id, parentId, title: t, d, owner: user ? user.id : null, at: now(), dev: myDev };
    if (mixOn() && pref('audDevOnly', '0') === '1') r.keep = 'dev';
    if (part) r.part = part; // partie de la structure (I, C1, R…) ; absente = chant complet
    if (voice) r.voice = voice; // voix guide (Soprano, Alto…)
    const o = { ...r, team: team || null, _ts: {}, ver: 0, dirty: true, seq: 1 };
    const ts = now(); for (const k in r) if (k !== 'id') o._ts[k] = ts;
    if (o.team && user) { o._by = user.id; o._ts._by = ts; }
    recDocs.set(id, o); storeLocal('rec', o);
    undoRecord('create', 'rec', o); // annulable (avec confirmation : le son serait effacé)
    refreshUI(true);
  };
}
// ---------- Enregistrements par partie ----------
// Parties proposées : les sections de la structure (I, C1, R, C2, P…), sans doublon, dans l'ordre.
const partsOf = st => [...new Set((st || []).map(secLabel))];
const partColor = p => secColor(String(p || '').replace(/\d+$/, ''));
const partName = p => { const t = String(p || '').replace(/\d+$/, ''), n = String(p || '').match(/\d+$/); return SEC[t] ? SEC[t][0] + (n ? ' ' + n[0] : '') : p; };
// Une ou plusieurs parties : enregistrées sous la forme « I+C1+C2 », affichées « I + C1 + C2 »
const partList = p => String(p || '').split('+').filter(Boolean);
const partLabel = p => partList(p).join(' + ');
// Fenêtre « Que vas-tu enregistrer ? » : chant complet, ou une ou plusieurs parties (dans l'ordre de la structure)
function partSheet(st, title, onPick, current) {
  const parts = partsOf(st);
  const sel = new Set(current && current !== 'full' ? partList(current) : []);
  for (const p of sel) if (!parts.includes(p)) parts.push(p);
  const sh = sheet('<p></p><small>Voix guide (facultatif)</small><div class="chips vguide">' + VOICES.map(v => `<button type="button" class="chip" data-voice="${v}">${v}</button>`).join('') + '</div><button class="ok full">Chant complet</button><small>' + (parts.length ? 'Ou choisis une ou plusieurs parties, puis valide :' : 'Ajoute une structure au chant pour enregistrer par partie.') + '</small><div class="partgrid"></div><button class="ok okp">Valider</button><button class="cancel">Annuler</button>');
  let voice = arguments[4] || '';
  const drawV = () => sh.querySelectorAll('[data-voice]').forEach(x => x.classList.toggle('on', x.dataset.voice === voice));
  drawV();
  sh.querySelector('p').textContent = title;
  sh.querySelector('.full').classList.toggle('cur', current === 'full');
  sh.querySelector('.partgrid').innerHTML = parts.map(p => `<button data-part="${esc(p)}" style="--c:${partColor(p)}"><b>${esc(p)}</b><em>${esc(partName(p))}</em></button>`).join('');
  const upd = () => {
    sh.querySelectorAll('[data-part]').forEach(x => x.classList.toggle('cur', sel.has(x.dataset.part)));
    const chosen = parts.filter(p => sel.has(p));
    const ok = sh.querySelector('.okp');
    ok.classList.toggle('hidden', !parts.length);
    ok.disabled = !chosen.length;
    ok.textContent = chosen.length ? 'Valider : ' + chosen.join(' + ') : 'Choisis au moins une partie';
  };
  upd();
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.voice) { voice = voice === b.dataset.voice ? '' : b.dataset.voice; drawV(); return; }
    if (b.classList.contains('full')) { sh.remove(); onPick('', voice); }
    else if (b.dataset.part) { sel.has(b.dataset.part) ? sel.delete(b.dataset.part) : sel.add(b.dataset.part); upd(); }
    else if (b.classList.contains('okp') && sel.size) { sh.remove(); onPick(parts.filter(p => sel.has(p)).join('+'), voice); }
  });
}
// Voix guides : un enregistrement peut être la ligne d'une voix (Soprano, Alto…)
const VOICES = ['Lead', 'Soprano', 'Alto', 'Ténor', 'Basse (voix)'];
const withVoice = (title, voice) => voice ? title.replace(/^([^–]+?)\s*( – |$)/, (m, a, sep) => a + ' – ' + voice + (sep ? ' – ' : '')) : title;
const withPart = (title, part) => part ? title.replace(/^([^–]+)( – |$)/, (m, a, sep) => a.trim() + ' – ' + partLabel(part) + (sep ? ' – ' : '')) : title;
// Le bon enregistrement « complet » de répétition pour un chant d'un set : celui choisi (🎧),
// sinon le dernier enregistré.
const fullRecs = parentId => recsOf(parentId).filter(r => !r.part);
const listenRecOf = it => { const list = fullRecs(it.id); return list.find(r => r.id === it.listenRec) || list.filter(r => !r.official).slice(-1)[0] || list.slice(-1)[0] || null; };

// Notes perso (visibles par moi seul) sur un chant ou un chant d'un set d'équipe
function bindPnote(sel, parentOf) {
  $(sel).addEventListener('input', () => setMyPnote(parentOf(), { text: $(sel).value }));
  const wrap = $(sel).closest('.mine');
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-mypart]'), p = parentOf(); if (!b || !p) return;
    myPartSheet(p, b.dataset.mypart, () => { const mp = wrap.querySelector('.mymp'); if (mp) html(mp, myPartsHTML(p.setId ? itemSt(p) : p.struct || [], p)); });
  });
}
// Écrit dans ma note perso d'un chant / chant du set (la crée au besoin)
function setMyPnote(parent, fields) {
  if (!parent || !user) return;
  const id = 'pn-' + user.id + '-' + parent.id;
  let o = pnotes.get(id);
  if (!o) { o = { id, parentId: parent.id, text: '', team: null, _ts: {}, ver: 0, seq: 0 }; pnotes.set(id, o); }
  edit('pnote', o, fields);
}
// Mes commentaires perso par partie de la structure : { C1: 'slap', R: 'capo 2' }
const myParts = parent => ((parent && pnoteOf(parent.id)) || {}).parts || {};
function myPartsHTML(st, parent) {
  const mp = myParts(parent), ps = partsOf(st);
  if (!ps.length) return '<span class="empty-st">Ajoute une structure au chant pour noter partie par partie.</span>';
  return '<span class="pills mypills">' + ps.map(p => `<button type="button" class="pill wc${mp[p] ? ' has' : ''}" data-mypart="${esc(p)}" style="--c:${partColor(p)}"><span class="pk">${esc(p)}</span>${mp[p] ? '<em>' + esc(mp[p]) + '</em>' : '<i>+</i>'}</button>`).join('') + '</span>';
}
// Fenêtre « mon commentaire » sur une partie (visible par moi seul)
function myPartSheet(parent, p, done) {
  const sh = sheet('<p></p><small>Visible par toi seul</small><input class="fld mpi" placeholder="Ex. slap, capo 2, attention au break…" autocomplete="off" enterkeyhint="done"><div class="chips">'
    + ['attention', 'doux', 'fort', 'break', 'capo 2', 'slap', 'arpèges', 'tacet', 'harmonie', 'compter 4'].map(c => `<button class="chip">${c}</button>`).join('')
    + '</div><button class="ok okm">OK</button><button class="danger clm">Effacer</button><button class="cancel">Annuler</button>');
  sh.querySelector('p').textContent = p + ' – mon commentaire';
  const inp = sh.querySelector('.mpi'); inp.value = myParts(parent)[p] || '';
  const save = v => { const parts = { ...myParts(parent) }; if (clean(v)) parts[p] = clean(v); else delete parts[p]; setMyPnote(parent, { parts }); sh.remove(); done && done(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(inp.value); } });
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('chip')) { inp.value = clean(inp.value) ? clean(inp.value) + ', ' + b.textContent : b.textContent; inp.focus(); }
    else if (b.classList.contains('okm')) save(inp.value);
    else if (b.classList.contains('clm')) save('');
  });
}
const myPartsText = parent => Object.entries(myParts(parent)).filter(([, v]) => clean(v)).map(([k, v]) => k + ' : ' + v).join(' · ');
function drawPnote(wrap, sel, parent) {
  const show = !!(user && parent && parent.team);
  $(wrap).classList.toggle('hidden', !show);
  if (show) setV(sel, (pnoteOf(parent.id) || {}).text || '');
  const mp = $(wrap).querySelector('.mymp');
  if (show && mp) html(mp, myPartsHTML(parent.kind === 'song' || !parent.setId ? parent.struct || [] : itemSt(parent), parent));
}

// Fiche du chant : versions et arrangement (de la version d'origine)
let songArr = { draw() {} };
setTimeout(() => {
  songArr = arrEditor($('#s-arr'), () => { const s = curSong(); return { song: s, ver: null, st: s ? s.struct || [] : [], ed: !!s && canEdit(s.team) }; });
  $('#s-vers').addEventListener('click', e => { const s = curSong(); if (!s) return; const b = e.target.closest('[data-ver],[data-vadd]'); if (!b) return; if (b.dataset.vadd) { if (canEdit(s.team)) versionSheet(s, null); } else versionSheet(s, b.dataset.ver); });
});
// ---------- Statistiques d'un chant ----------
// Nombre de passages (sets passés), dernière et prochaine fois, tonalités et leads, place dans le
// set, rythme sur 12 mois et rang parmi les chants de l'espace.
function playCounts(team) {
  const today = todayISO(), m = new Map();
  for (const st of sets.values()) {
    if (st.template || st.deleted || (st.team || null) !== (team || null) || !st.date || st.date > today) continue;
    for (const it of itemsOf(st.id)) m.set(it.songId, (m.get(it.songId) || 0) + 1);
  }
  return m;
}
function songStats(s) {
  const today = todayISO(), uses = [];
  for (const st of sets.values()) {
    if (st.template || st.deleted) continue;
    const its = itemsOf(st.id);
    its.forEach((it, i) => { if (it.songId === s.id) uses.push({ st, it, pos: i, n: its.length }); });
  }
  const past = uses.filter(u => u.st.date && u.st.date <= today).sort((a, b) => b.st.date.localeCompare(a.st.date));
  const next = uses.filter(u => u.st.date && u.st.date > today).sort((a, b) => a.st.date.localeCompare(b.st.date));
  const count = (arr, f) => { const m = new Map(); for (const x of arr) { const k = f(x); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
  const keys = count(past.length ? past : uses, u => itemKey(u.it));
  const leads = count(past.length ? past : uses, u => clean(u.it.lead || ''));
  // rythme : passages par mois sur les 12 derniers mois
  const months = []; const d0 = new Date(); d0.setDate(1);
  for (let k = 11; k >= 0; k--) { const d = new Date(d0.getFullYear(), d0.getMonth() - k, 1); months.push({ ym: d.toISOString().slice(0, 7), lbl: d.toLocaleDateString('fr-FR', { month: 'narrow' }), n: 0 }); }
  for (const u of past) { const mo = months.find(x => x.ym === u.st.date.slice(0, 7)); if (mo) mo.n++; }
  // place dans le set
  const opens = past.filter(u => u.pos === 0).length, closes = past.filter(u => u.pos === u.n - 1 && u.n > 1).length;
  const avgPos = past.length ? past.reduce((a, u) => a + u.pos + 1, 0) / past.length : 0;
  // rang dans l'espace
  const pc = playCounts(s.team), mine = pc.get(s.id) || 0;
  const rank = mine ? 1 + [...pc.values()].filter(v => v > mine).length : 0, tie = mine ? [...pc.values()].filter(v => v === mine).length > 1 : false;
  const recs = recsOf(s.id).length + uses.reduce((a, u) => a + recsOf(u.it.id).length, 0);
  return { past, next, keys, leads, months, opens, closes, avgPos, rank, tie, ranked: pc.size, recs };
}
function drawSongStats(s) {
  const x = songStats(s), last = x.past[0], nx = x.next[0];
  const ago = iso => { const d = Math.round((dParse(todayISO()) - dParse(iso)) / 864e5); return d <= 0 ? 'aujourd\'hui' : d === 1 ? 'hier' : d < 31 ? 'il y a ' + d + ' j' : d < 365 ? 'il y a ' + Math.round(d / 30) + ' mois' : 'il y a ' + (d / 365).toFixed(1).replace('.0', '').replace('.', ',') + ' an' + (d >= 730 ? 's' : ''); };
  const inn = iso => { const d = Math.round((dParse(iso) - dParse(todayISO())) / 864e5); return d === 1 ? 'demain' : 'dans ' + d + ' j'; };
  const maxM = Math.max(1, ...x.months.map(m => m.n));
  const kv = (arr, f = a => a) => arr.slice(0, 4).map(([k, n]) => `<span>${esc(f(k))}${n > 1 ? ' <i>×' + n + '</i>' : ''}</span>`).join('');
  const lines = [];
  if (x.keys.length) lines.push(['Tonalités jouées', kv(x.keys, keyLabel)]);
  if (x.leads.length) lines.push(['Leads', kv(x.leads)]);
  if (x.past.length) lines.push(['Place dans le set', `<span>${x.avgPos.toFixed(1).replace('.0', '').replace('.', ',')}e en moyenne</span>${x.opens ? `<span>ouverture <i>×${x.opens}</i></span>` : ''}${x.closes ? `<span>fin <i>×${x.closes}</i></span>` : ''}`]);
  if (x.rank) lines.push(['Classement', `<span>${x.rank === 1 ? '🥇 le plus joué' : x.rank + 'e le plus joué'} de l\'espace${x.tie ? ' (à égalité)' : ''}</span>`]);
  html($('#s-stats'), `<div class="sst-k"><div><b>${x.past.length}</b><small>fois joué</small></div><div><b>${last ? esc(dShort(last.st.date)) : '—'}</b><small>${last ? ago(last.st.date) : 'jamais joué'}</small></div><div><b>${nx ? esc(dShort(nx.st.date)) : '—'}</b><small>${nx ? 'prochain · ' + inn(nx.st.date) : 'pas prévu'}</small></div><div><b>${x.recs}</b><small>enregistrement${x.recs > 1 ? 's' : ''}</small></div></div>`
    + (x.past.length ? `<div class="sst-m" title="Passages par mois (12 derniers mois)">${x.months.map(m => `<span><i style="height:${m.n ? 18 + m.n / maxM * 82 : 4}%"${m.n ? ` data-n="${m.n}"` : ''}></i><small>${m.lbl}</small></span>`).join('')}</div>` : '')
    + lines.map(([k, v]) => `<div class="sst-r"><small>${k}</small><div>${v}</div></div>`).join(''));
}

// ---------- Fiche d'un chant ----------
const curSong = () => { const t = topNav(); return t && t.v === 'song' ? songs.get(t.id) : null; };
const songSuggest = s => () => [clean(s.title || ''), clean(s.title || '') + (s.key ? ' – ' + keyLabel(s.key) : ''), clean(s.title || '') + ' – répétition', clean(s.title || '') + ' – voix guide'];
function renderSong(t) {
  const s = songs.get(t.id);
  setV('#s-title', s.title || ''); setV('#s-artist', s.artist || '');
  $('#s-key').textContent = s.key ? keyLabel(s.key) : '—';
  setV('#s-bpm', s.bpm || ''); setV('#s-sig', s.sig || ''); setV('#s-dur', s.dur ? fmt(s.dur) : '');
  setV('#s-style', s.style || ''); setV('#s-links', s.links || ''); setV('#s-notes', s.notes || '');
  $('#s-mod').textContent = modLine(s);
  stReadMode($('#s-struct'), s.id); drawFav(s); drawLinks(s); songSt.draw(); drawMetroBtns(); drawTags(s);
  renderRecs($('#s-recs'), s.id, songSuggest(s), [officialOf(s.id)], { st: s.struct });
  $('#s-bulk').classList.toggle('hidden', $('#s-recs').querySelectorAll('.rec').length < 2);
  renderVids($('#s-vcam'), s.id);
  drawCpInfo(s);
  $('#s-seq').textContent = seqSummary(s) ? '🎛 Séquence : ' + seqSummary(s) : '🎛 + Fiche séquence (Ableton)';
  $('#s-seq').classList.toggle('has', !!s.abseq);
  $('#s-seq').classList.toggle('hidden', !s.abseq && !ablMe()); // fiche séquence : pour qui gère Ableton (ou déjà remplie)
  drawVideos(s);
  drawPnote('#s-mine', '#s-pnote', s);
  drawSongStats(s); drawVersions(s); songArr.draw(); songFolds(s);
  const used = [...sets.values()].filter(x => !x.template && itemsOf(x.id).some(i => i.songId === s.id)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  html($('#s-used'), used.length ? used.map(x => `<button data-goset="${esc(x.id)}">${esc((dShort(x.date) ? dShort(x.date) + ' · ' : '') + (clean(x.name || '') || 'Set sans nom'))} ›</button>`).join('') : '<span>Dans aucun set pour l\'instant.</span>');
  if (t.focus) { t.focus = false; focusSoon('#s-title'); }
}
function drawLinks(s) {
  html($('#s-linkview'), (s.links || '').split(/\s+/).filter(u => /^https?:\/\/\S+$/i.test(u))
    .map(u => `<a href="${esc(viewUrl(u))}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/i, ''))}</a>`).join(''));
}
function bindSong(sel, f, ev = 'input') {
  $(sel).addEventListener(ev, () => { const s = curSong(); if (!s) return; edit('song', s, f(s, $(sel).value)); });
}
bindSong('#s-title', (s, v) => ({ title: v }));
bindSong('#s-artist', (s, v) => ({ artist: v }));
bindSong('#s-bpm', (s, v) => ({ bpm: v.replace(/\D/g, '').slice(0, 3) }));
bindSong('#s-sig', (s, v) => ({ sig: v }), 'change');
bindSong('#s-dur', (s, v) => { const d = parseDur(v); $('#s-dur').value = d ? fmt(d) : ''; return { dur: d }; }, 'change');
bindSong('#s-style', (s, v) => ({ style: v }));
$('#s-style').addEventListener('change', refreshStyles);
bindSong('#s-links', (s, v) => { setTimeout(() => drawLinks(s)); return { links: v }; });
bindSong('#s-notes', (s, v) => ({ notes: v }));
bindPnote('#s-pnote', curSong);
$('#s-key').onclick = () => {
  const s = curSong(); if (!s || !canEdit(s.team)) return;
  keySheet(s.key, k => { edit('song', s, { key: k || '' }); $('#s-key').textContent = k ? keyLabel(k) : '—'; });
};
const songSt = structEditor($('#s-struct'), () => (curSong() || {}).struct || [], st => { const s = curSong(); if (s) { edit('song', s, { struct: st }); songArr.draw(); drawVersions(s); } }, { compact: true });
$('#s-rec').onclick = () => {
  if (rec) return stopRec();
  const s = curSong(); if (!s) return;
  const base = clean(s.title || '') ? clean(s.title) + (s.key ? ' – ' + keyLabel(s.key) : '') : 'Enregistrement';
  partSheet(s.struct, 'Que vas-tu enregistrer ?', (part, v) => recToggle(withVoice(withPart(base, part), v), newRec(s.id, s.team, '', part, v)));
};
$('#s-used').addEventListener('click', e => { const b = e.target.closest('[data-goset]'); if (b) go('set', { id: b.dataset.goset }); });
$('#s-del').onclick = () => {
  const s = curSong(); if (!s) return;
  const n = [...sets.values()].filter(x => !x.template && itemsOf(x.id).some(i => i.songId === s.id)).length;
  ask('Supprimer ce chant de la bibliothèque ?' + (n ? ` Il est utilisé dans ${n} set${n > 1 ? 's' : ''} (son titre y restera).` : ''), async () => {
    if (rec) await stopRec();
    for (const r of recsOf(s.id)) remove('rec', r);
    remove('song', s); nav.pop(); render();
  });
};

// ---------- Un set ----------
const curSet = () => { const t = topNav(); return t && (t.v === 'set' || t.v === 'item') ? sets.get(t.id) : null; };
// Suggestions de saisie : lieux déjà utilisés (sets, répétitions) et personnes (équipe, leads déjà notés)
function fillDatalist(id, values) {
  const el = document.getElementById(id); if (!el) return;
  html(el, [...new Set(values.map(v => clean(v || '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')).slice(0, 40).map(v => `<option value="${esc(v)}">`).join(''));
}
const placeSugg = () => [...[...sets.values()].map(s => s.place), ...[...pnotes.values()].filter(o => o.type === 'reh').map(o => o.place)];
const leadSugg = team => [...(members || []).filter(m => m.team_id === team && m.name).map(m => m.name), ...[...items.values()].filter(x => (x.team || null) === (team || null)).map(x => x.lead)];
let whenFor = null, whenOpen = true;
$('#set-whenline').onclick = () => { whenOpen = true; $('#set-when').classList.remove('hidden'); $('#set-whenline').classList.add('hidden'); };
function renderSet(t) {
  fillDatalist('dl-places', placeSugg());
  const s = sets.get(t.id);
  setV('#set-name', s.name || ''); setV('#set-date', s.date || ''); setV('#set-notes', s.notes || '');
  setV('#set-time', s.time || ''); setV('#set-place', s.place || '');
  // Date, heure et lieu : repliés en une ligne pour voir tout de suite les chants (ouverts pour un set qui commence)
  const edW = canEdit(s.team);
  if (whenFor !== t.id) { whenFor = t.id; whenOpen = !!s.template || !s.date || (edW && !(s.time && s.place) && !itemsOf(s.id).length); setOrder(false); }
  $('#set-when').classList.toggle('hidden', !whenOpen);
  $('#set-whenline').classList.toggle('hidden', whenOpen);
  $('#set-whenline em').textContent = edW ? 'Modifier' : 'Détails';
  if (!whenOpen) html($('#set-whenline span'), `<b>${esc([dLong(s.date).replace(/^./, c => c.toUpperCase()), s.time && s.time.replace(':', 'h')].filter(Boolean).join(' · '))}</b>${s.place ? `<small>${esc(s.place)}</small>` : ''}${edW && !(s.time && s.place) ? `<small class="todo">+ ${[!s.time && 'heure', !s.place && 'lieu'].filter(Boolean).join(' et ')}</small>` : ''}`);
  // Un modèle de set s'ouvre comme un set, sans date ni mode scène
  $('#set').classList.toggle('tpl', !!s.template);
  $('#set-tplbar').classList.toggle('hidden', !s.template);
  $('#set [data-back] span').textContent = s.template ? 'Modèles' : $('#set [data-back] span').textContent;
  $('#set-mod').textContent = modLine(s);
  drawItems(s); drawRecapCard(s);
  if (t.focus) { t.focus = false; focusSoon('#set-name'); }
  drawOfflineBtn(sets.get(t.id)); drawProgRow(s); drawTakesRow(s);
}
const ARROW = d => `<svg viewBox="0 0 24 24"><path d="${d ? 'm6 9 6 6 6-6' : 'm6 15 6-6 6 6'}"/></svg>`;
// « Ordre » : les flèches (et des lignes plus courtes) n'apparaissent que pendant qu'on range les chants
function setOrder(on) {
  $('#set-items').classList.toggle('ord', on); const b = $('#set-ord'); b.parentNode.classList.toggle('ordm', on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Terminé' : 'Ordre';
}
$('#set-ord').onclick = () => { const on = !$('#set-items').classList.contains('ord'); setOrder(on); haptic(); };
function drawItems(s) {
  $('#set-sum').textContent = setSummary(s); $('#set-sum').disabled = !itemsOf(s.id).length; $('#set-sum').title = 'Durées du set';
  $('#set-ord').classList.toggle('hidden', itemsOf(s.id).length < 2); if (itemsOf(s.id).length < 2) setOrder(false);
  { const l = itemsOf(s.id); let n = 0, m = 0; l.forEach((x, i) => { const t = i && trans(itemKey(l[i - 1]), itemKey(x)); if (t) { m++; if (t.lvl === 2) n++; } });
    const b = $('#set-trn'); b.classList.toggle('hidden', !m || !!s.template); b.classList.toggle('warn', !!n);
    b.textContent = n ? '⚠ ' + n + (n > 1 ? ' passages' : ' passage') : '✓ Fluide'; b.title = n ? n + ' passage' + (n > 1 ? 's' : '') + ' délicat' + (n > 1 ? 's' : '') + ' entre deux chants' : 'Enchaînements de tonalités fluides'; b.setAttribute('aria-label', b.title); }
  const ed = canEdit(s.team), gd = new Map(setGroups(s).filter(x => x.name).map(x => [x.its[0].id, x])), slots = s.slots || {};
  const secDur = it => { const x = gd.get(it.id); if (!x) return ''; const sl = slots[x.name], over = sl && x.d > sl * 60 + 59; return `<em class="secd${over ? ' over' : ''}">${x.est ? '≈ ' : ''}${minTxt(x.d)}${sl ? ' / ' + sl : ''}${over ? ' ⚠' : ''}</em>`; };
  html($('#set-items'), itemsOf(s.id).map((it, i) => {
    const song = songs.get(it.songId), k = itemKey(it), changed = it.key && song && song.key && it.key !== song.key;
    const n = recsOf(it.id).length;
    const meta = [song && song.bpm && song.bpm + ' BPM', song && song.style, it.lead && 'Lead : ' + it.lead, n && '🎙 ' + n].filter(Boolean).join(' · ');
    const prev = i && !clean(it.sec || '') && pref('trnShow', '1') === '1' ? itemsOf(s.id)[i - 1] : null, tr = prev && trans(itemKey(prev), k);
    return (tr && tr.lvl === 2 ? `<button type="button" class="trn" title="Passage délicat : touche pour les conseils"><span>↪ ${esc(keyLabel(itemKey(prev)))} → ${esc(keyLabel(k))}</span><em>${esc(tr.pivot)} avant</em></button>` : '') + (clean(it.sec || '') ? `<div class="itsec" data-sec="${esc(it.id)}"><span>${esc(it.sec)}</span>${secDur(it)}${ed ? '<i>Modifier</i>' : ''}</div>` : '') + `<div class="itc" data-it="${esc(it.id)}"><span class="num">${i + 1}</span><button class="main" type="button"><span class="l1"><b>${esc(itemTitle(it))}</b>${it.songId ? '' : '<em class="tmpb" title="Titre provisoire : pas de fiche dans la bibliothèque">provisoire</em>'}${k ? `<span class="key${keyTone(k)}${ed ? ' ikey' : ''}" data-ikey="1">${esc(keyLabel(k))}${changed ? `<s>orig. ${esc(keyLabel(song.key))}</s>` : ''}</span>` : ed ? '<span class="key ikey addk" data-ikey="1">+ Ton</span>' : ''}</span>${meta ? `<span class="meta">${esc(meta)}</span>` : ''}${pillsHTML(itemSt(it), true)}${it.note ? `<span class="note">↳ ${esc(it.note)}</span>` : ''}</button>${ed ? `<span class="mv"><button type="button" data-mv="-1" aria-label="Monter">${ARROW(0)}</button><button type="button" data-mv="1" aria-label="Descendre">${ARROW(1)}</button></span>` : ''}</div>`;
  }).join('') || '<p class="empty-st">Aucun chant pour l\'instant.</p>');
}
// ---------- Enchaînements entre chants ----------
// Deux chants qui se suivent : tonalités proches (même, relative, voisine sur le cercle des quintes)
// = fluide ; montée d'½ ton ou d'1 ton = modulation classique ; sinon passage délicat, avec un accord de
// passage (la dominante de la nouvelle tonalité) et, si ça aide, un ordre plus fluide dans chaque partie.
const krt = k => { if (!k) return null; const m = /m$/.test(k), r = ROOTS.indexOf(m ? k.slice(0, -1) : k); return r < 0 ? null : { r, m }; };
const fifthPos = x => ((x.m ? (x.r + 3) % 12 : x.r) * 7) % 12; // mineur → place de son relatif majeur
function trans(a, b) {
  const A = krt(a), B = krt(b); if (!A || !B) return null;
  const up = (B.r - A.r + 12) % 12; let d = Math.abs(fifthPos(A) - fifthPos(B)); d = Math.min(d, 12 - d);
  const pivot = keyLabel(ROOTS[(B.r + 7) % 12]) + '7';
  if (a === b) return { lvl: 0, why: 'même tonalité', pivot };
  if (d === 0) return { lvl: 0, why: 'tonalité relative', pivot };
  if (d === 1) return { lvl: 0, why: 'tonalités voisines', pivot };
  if (!up) return { lvl: 1, why: 'même note de base (majeur ↔ mineur) : ça s\'enchaîne bien', pivot };
  if (A.m === B.m && (up === 1 || up === 2)) return { lvl: 1, why: 'on monte ' + (up === 1 ? 'd\'un ½ ton' : 'd\'un ton') + ' : effet « modulation », ça passe bien', pivot };
  if (d === 2) return { lvl: 1, why: 'enchaînement possible', pivot };
  return { lvl: 2, why: 'tonalités éloignées', pivot };
}
const trnCost = t => !t ? 0 : t.lvl === 2 ? 3 : t.lvl;
// Ordre plus fluide (tonalités seulement) dans chaque partie : le 1er chant de la partie reste à sa place
function trnBetter(s) {
  const its = itemsOf(s.id), groups = []; its.forEach((it, i) => { if (!i || clean(it.sec || '')) groups.push([]); groups[groups.length - 1].push(it); });
  const cost = l => l.reduce((n, x, i) => i ? n + trnCost(trans(itemKey(l[i - 1]), itemKey(x))) : n, 0);
  let gain = 0; const out = [];
  for (const g of groups) {
    let best = g, bc = cost(g);
    if (g.length >= 3 && g.length <= 7) {
      const perm = (head, rest) => { if (!rest.length) { const c = cost(head); if (c < bc) { bc = c; best = head; } return; } rest.forEach((x, k) => perm([...head, x], rest.filter((_, j) => j !== k))); };
      perm([g[0]], g.slice(1));
    }
    gain += cost(g) - bc; out.push([g, best]);
  }
  return gain >= 3 ? out : null;
}
function trnApply(s, plan) {
  for (const [g, best] of plan) {
    if (best === g) continue;
    const ps = g.map(x => x.pos).sort((a, b) => a - b), sec = g[0].sec;
    best.forEach((x, k) => edit('item', x, { pos: ps[k] + (k && ps[k] === ps[k - 1] ? k * 1e-6 : 0), ...(k === 0 ? { sec: sec || null } : clean(x.sec || '') ? { sec: null } : {}) }));
  }
}
function trnSheet(s) {
  const its = itemsOf(s.id), ed = canEdit(s.team), plan = ed ? trnBetter(s) : null;
  const rows = its.map((it, i) => {
    if (!i) return '';
    const a = itemKey(its[i - 1]), b = itemKey(it), t = trans(a, b), sec = clean(it.sec || '');
    return (sec ? `<div class="trsec">${esc(sec)}</div>` : '') + `<div class="trrow lvl${t ? t.lvl : 'x'}"><b>${i}. ${esc(itemTitle(its[i - 1]))} → ${i + 1}. ${esc(itemTitle(it))}</b><small>${t ? (t.lvl === 2 ? '⚠ ' : t.lvl ? '〜 ' : '✓ ') + esc(keyLabel(a)) + ' → ' + esc(keyLabel(b)) + ' · ' + esc(t.why) + (t.lvl ? ' · accord de passage : <em>' + esc(t.pivot) + '</em> avant d\'attaquer' : '') : 'tonalité à préciser'}</small></div>`;
  }).join('');
  const sh = sheet(`<p>Enchaînements</p><small class="calsum">Tonalités des chants qui se suivent. Pour un passage délicat : finir le chant, jouer l'accord de passage (1 ou 2 mesures), puis attaquer le suivant. Une prière ou une annonce entre les deux marche aussi.</small><div class="trlist">${rows || '<small>Ajoute au moins deux chants.</small>'}</div>
    ${plan ? `<div class="trbet"><b>Ordre plus fluide possible</b><small class="trnb">D'après les tonalités seulement : vérifie que le rythme et le fil du set te conviennent toujours.</small><small>${plan.filter(([g, b]) => b !== g).map(([g, b]) => b.map(x => esc(itemTitle(x)) + ' (' + esc(keyLabel(itemKey(x))) + ')').join(' → ')).join('<br>')}</small><button type="button" class="ok trgo">Appliquer cet ordre</button></div>` : ''}
    <label class="rhauto"><input type="checkbox" class="trshow"${pref('trnShow', '1') === '1' ? ' checked' : ''}> Signaler les passages délicats dans la liste du set</label><button class="cancel">Fermer</button>`);
  sh.classList.add('trnsh');
  sh.querySelector('.trshow').onchange = e => { setPref('trnShow', e.target.checked ? '1' : '0'); $('#set-items').__h = null; drawItems(s); };
  const go = sh.querySelector('.trgo'); if (go) go.onclick = () => { trnApply(s, plan); sh.remove(); haptic(); toast('Ordre changé (tu peux toujours déplacer les chants à la main).'); $('#set-items').__h = null; drawItems(s); };
}
// ---------- Parties d'un set (Réception, Cérémonie…) ----------
// Une partie commence à un chant (it.sec = nom). Quand on déplace les chants, l'intitulé reste à sa
// place dans la liste (il passe au chant qui prend la place).
const SEC_SUGG = ['Réception', 'Cérémonie', 'Louange', 'Adoration', 'Offrande', 'Sainte-Cène', 'Après le message', 'Envoi', 'Sortie', 'Cocktail', 'Repas'];
const secOf = (its, i) => { for (let k = i; k >= 0; k--) if (clean(its[k].sec || '')) return clean(its[k].sec); return ''; };
function secStay(list, it, to) {
  const from = list.indexOf(it); if (from < 0 || from === to) return;
  const order = list.filter(x => x !== it); order.splice(to, 0, it);
  // intitulés aux mêmes rangs qu'avant
  const at = list.map(x => clean(x.sec || '')), want = order.map((x, k) => at[k] || '');
  order.forEach((x, k) => { if ((clean(x.sec || '')) !== want[k]) edit('item', x, { sec: want[k] || null }); });
}
function secSheet(s, it) {
  const its = itemsOf(s.id); if (!its.length) { toast('Ajoute d\'abord des chants au set.'); return; }
  const cur = it ? clean(it.sec || '') : '';
  const sh = sheet(`<p>${it ? 'Partie « ' + esc(cur) + ' »' : 'Nouvelle partie du set'}</p><small>Ex. Réception, Cérémonie : un intitulé dans la liste, le mode scène, les partages et le PDF.</small>
    <input class="fld scn" placeholder="Nom de la partie" autocomplete="off" enterkeyhint="next"><div class="chips vssug">${SEC_SUGG.map(v => `<button type="button" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>
    <small>Commence au chant :</small><div class="scl">${its.map((x, k) => `<button type="button" class="scit${x === it || (!it && k === 0) ? ' on' : ''}${clean(x.sec || '') && x !== it ? ' has' : ''}" data-it="${esc(x.id)}"><b>${k + 1}.</b> ${esc(itemTitle(x))}${clean(x.sec || '') && x !== it ? ` <i>${esc(x.sec)}</i>` : ''}</button>`).join('')}</div>
    <button type="button" class="ok scok">Enregistrer</button>${it ? '<button type="button" class="alt scdel">Retirer cette partie</button>' : ''}<button class="cancel">Annuler</button>`);
  sh.classList.add('secsh');
  const inp = sh.querySelector('.scn'); inp.value = cur; setTimeout(() => { try { inp.focus(); } catch (e) {} }, 60);
  let target = it || its[0];
  sh.addEventListener('click', e => {
    const v = e.target.closest('[data-v]'); if (v) { inp.value = v.dataset.v; return; }
    const b = e.target.closest('.scit'); if (b) { target = items.get(b.dataset.it); sh.querySelectorAll('.scit').forEach(x => x.classList.toggle('on', x === b)); }
  });
  sh.querySelector('.scok').onclick = () => {
    const name = clean(inp.value).slice(0, 40); if (!name) { inp.focus(); return; }
    if (it && it !== target) edit('item', it, { sec: null });
    edit('item', target, { sec: name }); sh.remove(); haptic(); $('#set-items').__h = null; drawItems(s);
  };
  if (sh.querySelector('.scdel')) sh.querySelector('.scdel').onclick = () => { edit('item', it, { sec: null }); sh.remove(); $('#set-items').__h = null; drawItems(s); };
}
$('#set-sum').onclick = () => { const s = curSet(); if (s && itemsOf(s.id).length) durSheet(s); };
$('#set-sec').onclick = () => { const s = curSet(); if (s && canEdit(s.team)) secSheet(s); };
// Déplacer un chant : on change seulement SA position (entre ses nouveaux voisins), ce qui
// n'entre pas en conflit avec les modifications faites par d'autres sur le même set.
function moveItem(s, id, dir) {
  let list = itemsOf(s.id);
  if (list.some((x, i) => i && x.pos === list[i - 1].pos)) { list.forEach((x, i) => edit('item', x, { pos: i })); list = itemsOf(s.id); }
  const i = list.findIndex(x => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  secStay(list, list[i], j);
  const a = list[j], b = list[j + dir];
  edit('item', list[i], { pos: b ? (a.pos + b.pos) / 2 : a.pos + dir });
  drawItems(s);
}
// Déplacer un chant à une position précise (glisser-déposer)
function moveItemTo(s, id, to) {
  let list = itemsOf(s.id);
  if (list.some((x, i) => i && x.pos === list[i - 1].pos)) { list.forEach((x, i) => edit('item', x, { pos: i })); list = itemsOf(s.id); }
  const it = list.find(x => x.id === id); if (!it) return;
  secStay(list, it, to);
  const rest = list.filter(x => x !== it), a = rest[to - 1], b = rest[to];
  const pos = a && b ? (a.pos + b.pos) / 2 : a ? a.pos + 1 : b ? b.pos - 1 : 0;
  if (pos !== it.pos) edit('item', it, { pos });
  $('#set-items').__h = null; drawItems(s);
}
sortable($('#set-items'), '.itc', (from, to, el) => { const s = curSet(); if (s) moveItemTo(s, el.dataset.it, to); }, { axis: 'y', enabled: () => { const s = curSet(); return !!s && canEdit(s.team); } });
$('#set-items').addEventListener('click', e => {
  const sc = e.target.closest('.itsec'), s0 = curSet();
  if (e.target.closest('.trn') && s0) { trnSheet(s0); return; }
  if (sc && s0) { if (canEdit(s0.team)) secSheet(s0, items.get(sc.dataset.sec)); return; }
  const card = e.target.closest('.itc'), s = curSet(); if (!card || !s) return;
  if (e.target.closest('[data-ikey]') && canEdit(s.team)) { itemKeyPick(items.get(card.dataset.it), () => drawItems(s)); return; }
  const mv = e.target.closest('[data-mv]');
  if (mv) { if (canEdit(s.team)) moveItem(s, card.dataset.it, +mv.dataset.mv); return; }
  go('item', { id: s.id, item: card.dataset.it });
});
function bindSet(sel, f, ev = 'input') {
  $(sel).addEventListener(ev, () => { const s = curSet(); if (!s) return; edit('set', s, f($(sel).value)); });
}
bindSet('#set-name', v => ({ name: v }));
bindSet('#set-date', v => ({ date: v }), 'change');
bindSet('#set-notes', v => ({ notes: v }));
bindSet('#set-time', v => ({ time: v }), 'change');
bindSet('#set-place', v => ({ place: v }));
$('#set-add').onclick = () => { const s = curSet(); if (s && canEdit(s.team)) songPicker(s); };
function songPicker(set) {
  const sh = sheet('<p>Ajouter un chant</p><input class="fld pq" placeholder="Rechercher ou taper un nouveau titre…" autocomplete="off"><div class="pick"></div><button class="cancel">Fermer</button>');
  const q = sh.querySelector('.pq'), box = sh.querySelector('.pick'); warmLyrics();
  const draw = () => {
    const v = clean(q.value).toLowerCase(), inSet = new Set(itemsOf(set.id).map(i => i.songId));
    const fv = fold(v), rk = new Map(), list = songsAZ().filter(s => { if ((s.team || '') !== (set.team || '') || !clean(s.title || '')) return false; const m = songMatch(s, fv); if (m === null) return false; if (v) rk.set(s.id, searchRank(s, fv, m)); return true; });
    if (v) list.sort((a, b) => rk.get(a.id) - rk.get(b.id));
    box.innerHTML = (v && !list.some(s => clean(s.title).toLowerCase() === v) ? `<button class="create">+ Créer le chant « ${esc(clean(q.value))} »</button>` : '')
      + (v ? `<button class="tmpadd">＋ Ajouter « ${esc(clean(q.value))} » sans fiche<small>Titre provisoire : rien n'est ajouté à ta bibliothèque. Tu pourras le relier plus tard.</small></button>` : '')
      // au plus 80 lignes : une grande bibliothèque (2 000 chants) reste fluide à chaque lettre tapée
      + list.slice(0, 80).map(s => `<button data-pick="${esc(s.id)}"><b>${esc(clean(s.title))}</b>${inSet.has(s.id) ? '<em class="in">déjà dans le set</em>' : ''}${s.key ? `<span class="key${keyTone(s.key)}">${esc(keyLabel(s.key))}</span>` : ''}</button>`).join('')
      + (list.length > 80 ? `<p class="empty-st pmore">+ ${list.length - 80} autres chants : tape quelques lettres du titre pour les trouver.</p>` : '')
      || `<p class="empty-st">${v ? '' : 'Ta bibliothèque est vide : tape un titre pour créer un chant.'}</p>`;
  };
  q.addEventListener('input', draw); draw();
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = box.querySelector('button'); if (b) b.click(); } });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    let song;
    if (b.classList.contains('tmpadd')) { const t = clean(q.value); if (!t) return; const list = itemsOf(set.id);
      create('item', { setId: set.id, songId: null, title: t, key: null, struct: null, lead: '', note: '', pos: list.length ? list[list.length - 1].pos + 1 : 0 }, set.team);
      drawItems(set); toast('« ' + t + ' » ajouté (titre provisoire)'); q.value = ''; draw(); return; }
    if (b.classList.contains('create')) song = create('song', { title: clean(q.value), artist: '', key: '', bpm: '', sig: '', dur: 0, style: '', struct: [], links: '', notes: '' }, set.team);
    else song = songs.get(b.dataset.pick);
    if (!song) return;
    const list = itemsOf(set.id);
    create('item', { setId: set.id, songId: song.id, title: clean(song.title), key: null, struct: null, lead: '', note: '', pos: list.length ? list[list.length - 1].pos + 1 : 0 }, set.team);
    drawItems(set);
    toast('« ' + clean(song.title) + ' » ajouté au set');
    q.value = ''; draw();
  });
}
$('#set-tpl').onclick = () => { const s = curSet(); if (s && canEdit(s.team)) saveAsTemplate(s); };
$('#set-tpluse').onclick = () => {
  const t = curSet(); if (!t || !t.template) return;
  const c = copySet(t, { name: tplName(t), date: nextDow(t.dow), notes: t.notes || '', time: t.time || '', place: t.place || '' }, t.team);
  nav.pop(); nav.push({ v: 'set', id: c.id }); render(true);
  toast('Set créé à partir du modèle : vérifie la date.');
};
// ---------- Ajouter au calendrier ----------
function icsDate(date, time, addMin = 0) {
  const d = new Date(date + 'T' + (time || '00:00') + ':00'); d.setMinutes(d.getMinutes() + addMin);
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + (time ? 'T' + p(d.getHours()) + p(d.getMinutes()) + '00' : '');
}
function calText(set) {
  return itemsOf(set.id).map((it, i) => (i + 1) + '. ' + itemTitle(it) + (itemKey(it) ? ' (' + keyLabel(itemKey(it)) + ')' : '')).join('\n') + (clean(set.notes || '') ? '\n\n' + set.notes : '');
}
// Un ou plusieurs évènements → Google Agenda (lien direct), ou message à partager avec ce lien.
// ev = { uid, title, date, time, dur (min), place, desc }
const isoDay = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const nextDay = iso => { const d = dParse(iso); d.setDate(d.getDate() + 1); return isoDay(d); };
const gcalUrl = e => { const t = e.time || ''; return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title)
  + '&dates=' + (t ? icsDate(e.date, t) + '/' + icsDate(e.date, t, e.dur || 120) : icsDate(e.date, '') + '/' + icsDate(nextDay(e.date), ''))
  + (e.desc ? '&details=' + encodeURIComponent(e.desc) : '') + (e.place ? '&location=' + encodeURIComponent(e.place) : ''); };
const evLine = e => [dLong(e.date), e.time ? e.time.replace(':', 'h') : '', e.place].filter(Boolean).join(' · ');
const evText = evs => evs.map(e => '• ' + e.title + '\n  ' + evLine(e) + (e.desc ? '\n  ' + e.desc.replace(/\n/g, '\n  ') : '')).join('\n\n');
// Message à partager : infos de chaque évènement + lien Google Agenda pour l'ajouter
const evShort = e => ({ ...e, desc: [(e.with || []).length ? 'Avec : ' + e.with.join(', ') : '', e.note || ''].filter(Boolean).join('\n') });
function evShareText(evs) {
  return evs.map(e => {
    const L = ['📅 ' + e.title, evLine(e).replace(/^./, c => c.toUpperCase())];
    if ((e.with || []).length) L.push('👥 Avec : ' + e.with.join(', '));
    if (e.note) L.push('📝 ' + e.note);
    if ((e.songs || []).length) L.push('🎵 ' + e.songs.map((t, i) => (i + 1) + '. ' + t).join('\n    '));
    L.push('➕ Ajouter à Google Agenda :\n' + gcalUrl(evShort(e)));
    return L.join('\n');
  }).join('\n\n');
}
function calendarEvents(evs, heading) {
  evs = evs.filter(e => e.date);
  if (!evs.length) { toast('Choisis d\'abord une date.'); return; }
  const many = evs.length > 1;
  const google = many ? `<details class="calmany" open><summary>Google Agenda<small>un à la fois</small></summary>${evs.map((e, i) => `<button type="button" class="alt cgoogle" data-i="${i}">${esc(e.title)}<small>${esc(evLine(e))}</small></button>`).join('')}</details>`
    : '<button type="button" class="alt cgoogle" data-i="0">Google Agenda<small>Android, iPhone, ordinateur</small></button>';
  const sh = sheet(`<p>${esc(heading || (many ? evs.length + ' répétitions' : 'Ajouter à l\'agenda'))}</p><small class="calsum"></small>
    <button type="button" class="ok cshare">Partager (WhatsApp, SMS…)<small>message avec le lien Google Agenda</small></button>
    <small class="calsub">Ou l'ajouter à mon agenda :</small>
    <div class="calbtns">${google}</div>
    <button class="cancel">Fermer</button>`);
  sh.classList.add('calsheet');
  sh.querySelector('.calsum').textContent = many ? evs.map(e => (dParse(e.date) || new Date()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })).join(' · ')
    : evLine(evs[0]) + (evs[0].time ? ' (durée prévue ' + Math.round((evs[0].dur || 120) / 60 * 10) / 10 + ' h)' : ' (journée entière)');
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('cgoogle')) { window.open(gcalUrl(evShort(evs[+b.dataset.i || 0])), '_blank', 'noopener'); if (many) b.classList.add('done'); else sh.remove(); return; }
    if (b.classList.contains('cshare')) {
      const text = evShareText(evs);
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); toast('Copié : colle-le dans WhatsApp ou un message'); }
      } catch (x) {}
    }
  });
}
function calendarSheet(set) {
  if (!set.date) { toast('Choisis d\'abord une date pour ce set.'); return; }
  calendarEvents([{ uid: set.id, title: clean(set.name || '') || 'Set', date: set.date, time: set.time || '', dur: 120, place: set.place || '', desc: calText(set),
    songs: itemsOf(set.id).map(it => itemTitle(it) + (itemKey(it) ? ' (' + keyLabel(itemKey(it)) + ')' : '')) }], 'Ajouter le set à l\'agenda');
}
$('#set-cal').onclick = () => { const s = curSet(); if (s) calendarSheet(s); };
// ---------- Set disponible hors ligne ----------
// Tous les enregistrements utiles au set (chants du set, fiches des chants, versions de référence)
// sont gardés sur l'appareil ; paroles, accords et structure le sont déjà. Le navigateur est prié
// de ne pas effacer ces données pour faire de la place.
function setAudioList(set) {
  const out = new Map();
  for (const it of itemsOf(set.id)) for (const r of [...recsOf(it.id), ...recsOf(it.songId)]) if (!out.has(r.id)) out.set(r.id, r);
  return [...out.values()];
}
// « Prêt pour dimanche » : à chaque synchro, les enregistrements des sets des 3 prochains jours sont
// téléchargés sur l'appareil tout seuls (même ceux effacés pour la place), pour jouer sans Internet.
let autoOffBusy = false, offSeen = '';
const soonSets = () => {
  const iso = k => { const d = new Date(); d.setDate(d.getDate() + k); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const a = iso(0), b = iso(3);
  return [...sets.values()].filter(x => !x.deleted && !x.template && x.date && x.date >= a && x.date <= b);
};
async function autoOffline() {
  if (!sb || !linked() || !navigator.onLine || autoOffBusy || pref('autoOff', '1') !== '1') return 0;
  const sig = () => [todayISO(), dataGen, audGen].join();
  if (offSeen === sig()) return 0; // déjà vérifié, et rien n'a bougé depuis
  autoOffBusy = true; let n = 0, left = 0;
  try {
    for (const set of soonSets()) await progPrefetch(set);
    for (const set of soonSets()) for (const r of setAudioList(set)) {
      if (r.deleted || await getAudio(r.id)) continue;
      const fl = audioFail.get(r.id); if (fl && Date.now() - fl.t < 10 * 60000) { left++; continue; }
      try { if (await fetchAudioFile(r.id, r.owner || r.uid || user.id)) n++; else left++; } catch (e) { left++; audioFail.set(r.id, { t: Date.now(), n: Math.min(6, ((fl && fl.n) || 0) + 1) }); }
    }
    offSeen = left ? '' : sig();
    if (n) { try { navigator.storage && navigator.storage.persist && await navigator.storage.persist(); } catch (e) {} const cs = curSet(); if (cs) drawOfflineBtn(cs); }
  } finally { autoOffBusy = false; }
  return n;
}
async function setOfflineState(set) {
  const recs = setAudioList(set); let have = 0, bytes = 0;
  for (const r of recs) { const a = await getAudio(r.id); if (a) { have++; bytes += (a.blob && a.blob.size) || 0; } }
  return { total: recs.length, have, bytes, recs };
}
async function drawOfflineBtn(set) {
  const b = $('#set-off'); if (!b || !set) return;
  const st = await setOfflineState(set); if (curSet() !== set) return;
  b.classList.toggle('ready', st.have === st.total);
  b.title = st.have === st.total ? 'Prêt : ce set marche sans Internet' : 'Télécharger les enregistrements de ce set'; b.setAttribute('aria-label', st.have === st.total ? 'Hors ligne : prêt' : 'Hors ligne');
}
async function offlineSheet(set) {
  const sh = sheet('<p>Disponible hors ligne</p><small class="offi"></small><div class="offbar"><span></span></div><small class="offst"></small><button class="ok offgo">Télécharger</button><label class="rhauto"><input type="checkbox" class="offauto"> Préparer tout seul les sets des 3 prochains jours (dès que l\'app est ouverte avec Internet)</label><button class="cancel">Fermer</button>');
  sh.querySelector('.offauto').checked = pref('autoOff', '1') === '1';
  sh.querySelector('.offauto').onchange = e => { setPref('autoOff', e.target.checked ? '1' : '0'); if (e.target.checked) autoOffline().then(async () => show(await setOfflineState(set))).catch(() => {}); };
  const bar = sh.querySelector('.offbar span'), stx = sh.querySelector('.offst'), go = sh.querySelector('.offgo');
  const mo = b => (b / 1048576).toFixed(1).replace('.', ',') + ' Mo';
  const its = itemsOf(set.id);
  const show = st => {
    bar.style.width = (st.total ? st.have / st.total * 100 : 100) + '%';
    sh.querySelector('.offi').textContent = its.length + ' chant' + (its.length > 1 ? 's' : '') + ' · paroles, accords et structures : déjà sur l\'appareil · ' + st.total + ' enregistrement' + (st.total > 1 ? 's' : '');
    const ok = st.have === st.total;
    stx.textContent = ok ? '✓ Ce set marche sans Internet (' + mo(st.bytes) + ' sur l\'appareil). Les vidéos YouTube, elles, demandent Internet.' : st.have + ' / ' + st.total + ' enregistrements sur l\'appareil.';
    go.classList.toggle('hidden', ok); sh.querySelector('.offbar').classList.toggle('done', ok);
  };
  show(await setOfflineState(set));
  go.onclick = async () => {
    if (!navigator.onLine) { toast('Pas de connexion : réessaie quand tu auras Internet.'); return; }
    if (!user) { toast('Connecte-toi pour télécharger les enregistrements de l\'équipe.'); return; }
    go.disabled = true; go.textContent = 'Téléchargement…';
    if (!(await linkWait())) { go.disabled = false; go.textContent = 'Réessayer'; toast('Pas de connexion : réessaie quand tu auras Internet.'); return; }
    try { navigator.storage && navigator.storage.persist && await navigator.storage.persist(); } catch (e) {}
    let st = await setOfflineState(set), fail = 0;
    for (const r of st.recs) {
      if (!sh.isConnected) return;
      if (await getAudio(r.id)) continue;
      try { if (!(await fetchAudioFile(r.id, r.owner || r.uid || user.id))) fail++; } catch (e) { fail++; }
      show(await setOfflineState(set));
    }
    st = await setOfflineState(set); show(st);
    go.disabled = false; go.textContent = 'Réessayer';
    if (fail) stx.textContent += ' ' + fail + ' n\'a pas pu être téléchargé (fichier pas encore envoyé par son auteur ?).';
    else haptic();
    drawOfflineBtn(set);
  };
  if (!(await setOfflineState(set)).total) go.classList.add('hidden');
}
$('#set-trn').onclick = () => { const s = curSet(); if (s) trnSheet(s); };
$('#set-off').onclick = () => { const s = curSet(); if (s) offlineSheet(s); };
$('#set-dup').onclick = async () => {
  const s = curSet(); if (!s || !canEdit(s.team)) return;
  const c = create('set', { name: (clean(s.name || '') || 'Set') + ' (copie)', date: todayISO(), notes: s.notes || '' }, s.team);
  for (const it of itemsOf(s.id)) create('item', { setId: c.id, songId: it.songId, title: it.title, key: it.key || null, struct: it.struct || null, lead: it.lead || '', note: it.note || '', pos: it.pos }, s.team);
  nav.pop(); nav.push({ v: 'set', id: c.id }); render(true);
  toast('Set dupliqué (sans les enregistrements)');
};
$('#set-del').onclick = () => {
  const s = curSet(); if (!s) return;
  ask('Supprimer ce set ? Ses enregistrements seront supprimés aussi.', () => {
    for (const it of itemsOf(s.id)) { for (const r of recsOf(it.id)) remove('rec', r); remove('item', it); }
    remove('set', s); nav.pop(); render();
  });
};

// ---------- Un chant dans un set (réglages du jour) ----------
const curItem = () => {
  const t = topNav(); if (!t || t.v !== 'item') return null;
  const set = sets.get(t.id), it = items.get(t.item);
  return set && it && !it.deleted ? { set, it, song: songs.get(it.songId) } : null;
};
function renderItem() {
  { const c0 = curItem(); if (c0) fillDatalist('dl-leads', leadSugg(c0.it.team)); }
  const c = curItem(); if (!c) { nav.pop(); return render(); }
  const { set, it, song } = c;
  { const its = itemsOf(set.id), i = its.indexOf(it); $('#it-num').textContent = (i + 1) + ' / ' + its.length; $('#it-nav').classList.toggle('hidden', its.length < 2);
    for (const b of $('#it-nav').querySelectorAll('[data-itgo]')) { const nx = its[i + +b.dataset.itgo]; b.classList.toggle('off', !nx); b.disabled = !nx; b.querySelector('span').textContent = nx ? itemTitle(nx) : ''; } }
  $('#it-title').textContent = itemTitle(it);
  $('#it-open').classList.toggle('hidden', !song);
  $('#it-info').textContent = song ? [song.key && 'Tonalité d\'origine : ' + keyLabel(song.key), song.bpm && song.bpm + ' BPM', song.sig, song.style].filter(Boolean).join(' · ') : it.songId ? 'Ce chant a été supprimé de la bibliothèque.' : '';
  drawTmp(c);
  $('#it-mod').textContent = modLine(it);
  drawItemKey(c); drawMetroBtns();
  $('#it-cp').classList.toggle('hidden', !(song && clean(cpText(song, it))));
  if (song && clean(cpText(song, it))) html($('#it-cp'), `<b>Paroles et accords</b>${ownCp(it) ? '<small>harmonie propre à ce set</small>' : ''}`);
  setV('#it-lead', it.lead || ''); setV('#it-note', it.note || '');
  $('#it-reset').classList.toggle('hidden', !it.struct);
  stReadMode($('#it-struct'), it.id); itSt.draw(); drawDegs(c);
  // version du chant (si le chant en a plusieurs) et arrangement de cette version
  const vs = (song && song.versions) || [];
  $('#it-verrow').classList.toggle('hidden', !vs.length);
  if (vs.length) { html($('#it-ver'), '<option value="">Originale</option>' + vs.map(v => `<option value="${esc(v.id)}">${esc(v.name || 'Version')}${v.key ? ' · ' + esc(keyLabel(v.key)) : ''}</option>`).join('')); setV('#it-ver', itemVer(it) ? it.vid : ''); $('#it-ver').disabled = !canEdit(it.team); }
  $('#it-arrn').textContent = song ? 'commun à tous les sets' + (itemVer(it) ? ' · version ' + (itemVer(it).name || '') : '') : '';
  itArr.draw(); itemFolds(c);
  renderRecs($('#it-recs'), it.id, () => itemRecTitles(c), [], { st: itemSt(it), pick: it });
  $('#it-bulk').classList.toggle('hidden', $('#it-recs').querySelectorAll('.rec').length < 2);
  renderVids($('#it-vcam'), it.id);
  drawItemListen(c);
  drawPnote('#it-mine', '#it-pnote', it);
}
$('#it-nav').addEventListener('click', e => { const b = e.target.closest('[data-itgo]'), run = b && siblingItem(+b.dataset.itgo); if (run) { haptic(); run(); } });
// ---------- Titre provisoire : un chant du set sans fiche dans la bibliothèque ----------
// (titre pas sûr, chant entendu pendant le culte…) : on le corrige, on le relie à une fiche
// existante, ou on crée la fiche quand on est sûr.
function drawTmp({ it }) {
  const box = $('#it-tmp'), on = !it.songId, ed = canEdit(it.team);
  box.classList.toggle('hidden', !on); if (!on) return;
  html(box, `<p><b>Titre provisoire</b> : ce chant n'a pas de fiche dans la bibliothèque.</p>${ed ? '<div class="tmpbtns"><button type="button" class="alt" data-tmp="name">✎ Corriger le titre</button><button type="button" class="alt" data-tmp="link">🔗 Relier à un chant</button><button type="button" class="alt" data-tmp="make">＋ Créer la fiche</button></div>' : ''}`);
}
// Chercher un chant de la bibliothèque à partir d'un titre approximatif ; team === undefined : tous les espaces (le sien d'abord)
function findSongSheet(head, q0, team, onPick) {
  const sh = sheet(`<p></p><input class="fld pq" placeholder="Rechercher un chant…" autocomplete="off"><div class="pick"></div><button class="cancel">Fermer</button>`);
  sh.querySelector('p').textContent = head;
  const q = sh.querySelector('.pq'), box = sh.querySelector('.pick'); q.value = q0 || ''; warmLyrics();
  const mine = s => (s.team || null) === (team === undefined ? (space || null) : (team || null)) ? 0 : 1;
  const draw = () => {
    const fv = fold(clean(q.value)), all = songsAZ().filter(s => !s.deleted && clean(s.title || '') && (team === undefined || (s.team || null) === (team || null)));
    // d'abord titre / paroles, puis mot par mot : un titre approximatif retrouve quand même le chant
    const rk = new Map(); let list = all.filter(s => { const m = songMatch(s, fv); if (m === null) return false; rk.set(s.id, searchRank(s, fv, m)); return true; });
    if (fv && !list.length) { const ws = fv.split(' ').filter(w => w.length > 2); list = all.filter(s => ws.some(w => foldTitle(s).includes(w))); }
    list.sort((a, b) => mine(a) - mine(b) || (rk.get(a.id) ?? 9) - (rk.get(b.id) ?? 9)); // à égalité : ordre des titres
    box.innerHTML = list.slice(0, 60).map(s => `<button data-pick="${esc(s.id)}"><b>${esc(clean(s.title))}</b>${s.artist ? `<small>${esc(s.artist)}</small>` : ''}${team === undefined && s.team ? `<small>${esc(spaceName(s.team))}</small>` : ''}${s.key ? `<span class="key${keyTone(s.key)}">${esc(keyLabel(s.key))}</span>` : ''}</button>`).join('') || '<p class="empty-st">Aucun chant trouvé : essaie un autre mot du titre ou des paroles.</p>';
  };
  q.addEventListener('input', draw); draw();
  box.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; const song = songs.get(b.dataset.pick); if (!song) return; sh.remove(); haptic(); onPick(song); });
}
function tmpLink(it, after) {
  findSongSheet('Relier « ' + itemTitle(it) + ' » à un chant de la bibliothèque', itemTitle(it), it.team || null, song => {
    edit('item', it, { songId: song.id, title: clean(song.title) }); toast('Relié à « ' + clean(song.title) + ' »'); if (after) after();
  });
}
$('#it-tmp').addEventListener('click', e => {
  const b = e.target.closest('[data-tmp]'), c = curItem(); if (!b || !c || !canEdit(c.it.team)) return;
  const { it } = c, a = b.dataset.tmp;
  if (a === 'name') { const sh = sheet(`<p>Titre du chant</p><input class="fld tn" value="${esc(itemTitle(it))}"><button class="ok">Enregistrer</button><button class="cancel">Annuler</button>`);
    const f = sh.querySelector('.tn'); f.focus(); f.select();
    const ok = () => { const t = clean(f.value); if (!t) return; edit('item', it, { title: t }); sh.remove(); renderItem(); };
    sh.querySelector('.ok').onclick = ok; f.addEventListener('keydown', ev => { if (ev.key === 'Enter') ok(); }); return; }
  if (a === 'link') { tmpLink(it, renderItem); return; }
  if (a === 'make') {
    const t = itemTitle(it), same = [...songs.values()].find(s => (s.team || '') === (it.team || '') && fold(clean(s.title || '')) === fold(t));
    const mk = () => { const song = create('song', { title: t, artist: '', key: it.key || '', bpm: '', sig: '', dur: 0, style: '', struct: it.struct || [], links: '', notes: '' }, it.team);
      edit('item', it, { songId: song.id, title: t, key: null, struct: null }); renderItem(); toast('Fiche « ' + t + ' » créée dans la bibliothèque'); };
    if (same) ask('« ' + clean(same.title) + ' » existe déjà dans la bibliothèque. Relier ce chant à cette fiche ?', () => { edit('item', it, { songId: same.id, title: clean(same.title) }); renderItem(); toast('Relié à « ' + clean(same.title) + ' »'); }, 'Relier');
    else mk();
  }
});
function drawItemKey({ it, song }) {
  const base = (itemVer(it) || {}).key || (song && song.key) || '';
  $('#it-key').textContent = it.key ? keyLabel(it.key) + (base && base !== it.key ? ' (orig. ' + keyLabel(base) + ')' : '') : base ? keyLabel(base) : '—';
}
let itArr = { draw() {} };
setTimeout(() => {
  itArr = arrEditor($('#it-arr'), () => { const c = curItem(); if (!c || !c.song) return {}; return { song: c.song, ver: itemVer(c.it), st: itemSt(c.it), ed: canEdit(c.song.team) }; });
  $('#it-ver').addEventListener('change', () => { const c = curItem(); if (!c) return; edit('item', c.it, { vid: $('#it-ver').value || null }); renderItem(); toast('Version : ' + ($('#it-ver').selectedOptions[0] || {}).textContent); });
});
function itemRecTitles({ set, it }) {
  const t = itemTitle(it), k = itemKey(it) ? keyLabel(itemKey(it)) : '', d = dShort(set.date);
  return [[t, k, d].filter(Boolean).join(' – '), t, [t, k].filter(Boolean).join(' – '), [t, d].filter(Boolean).join(' – '), clean(set.name || '') && t + ' – ' + clean(set.name)];
}
const itSt = structEditor($('#it-struct'), () => { const c = curItem(); return c ? itemSt(c.it) : []; },
  st => { const c = curItem(); if (!c) return; edit('item', c.it, { struct: st }); $('#it-reset').classList.remove('hidden'); drawDegs(c); itArr.draw(); }, { compact: true });
// en changeant de fiche, la structure revient en lecture
function stReadMode(host, id) { if (host.__for === id) return; host.__for = id; host.classList.remove('editing'); const b = host.querySelector('.stmod'); if (b) b.textContent = '✎ Modifier la structure'; }
// ---------- Degrés par partie (notes rapides : « I V VIm IV » pour l'intro, etc.) ----------
// Gardés sur le chant du set (champ degs = { I: 'I V VIm IV', C1: '…' }) ; traduits en accords
// dans la tonalité du jour.
function degsToNames(text, key) {
  if (!clean(text || '') || !degRefOf(key)) return '';
  degRef = degRefOf(key);
  try {
    return String(text).trim().split(/\s+/).map(tok => {
      const m = tok.match(/^([(]*)(.*?)([)]*)$/), core = m[2];
      return parseChord(core) ? m[1] + showChord(core, 0, useFlats(key), true) + m[3] : tok;
    }).join(' ');
  } finally { degRef = null; }
}
function drawDegs(c) {
  const { it } = c, parts = partsOf(itemSt(it)), d = it.degs || {}, key = itemKey(it);
  const ed = canEdit(it.team);
  html($('#it-degs'), parts.length ? parts.map(p => {
    const v = clean(d[p] || ''), nm = degsToNames(v, key);
    return `<button type="button" class="degrow${v ? '' : ' empty'}" data-dp="${esc(p)}"${ed ? '' : ' disabled'}><span class="pill" style="--c:${partColor(p)}">${esc(p)}</span><span class="dv"><b>${v ? esc(v) : ed ? 'Toucher pour noter les degrés' : '—'}</b>${nm ? `<small>${esc(nm)}</small>` : ''}</span></button>`;
  }).join('') : '<p class="info">Ajoute une structure au chant (au-dessus) pour noter les degrés partie par partie.</p>');
}
$('#it-degs').addEventListener('click', e => { const b = e.target.closest('[data-dp]'); const c = curItem(); if (b && c && canEdit(c.it.team)) degSheet(c, b.dataset.dp); });
function degSheet(c, part) {
  const it = c.it, key = itemKey(it), parts = partsOf(itemSt(it));
  const KEYS = [['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], ['m', '7', 'maj7', 'sus4', '2', 'dim', '/'], ['♭', '♯', '|', '(', ')', 'x2', '⌫']];
  const sh = sheet(`<p><span class="pill" style="--c:${partColor(part)}">${esc(part)}</span> ${esc(partName(part))} — degrés</p>`
    + '<input class="degin" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ex. I V VIm IV"><small class="degnm"></small>'
    + '<div class="degpad">' + KEYS.map(r => '<div>' + r.map(k => `<button type="button" data-k="${k}" class="${/^[IV]+$/.test(k) ? 'rn' : k === '⌫' ? 'bk' : ''}">${k}</button>`).join('') + '</div>').join('') + '</div>'
    + '<div class="degnav"><button type="button" class="alt prv">‹ Partie précédente</button><button type="button" class="alt nxt">Partie suivante ›</button></div>'
    + '<div class="degcopy"></div><button class="ok cancel">OK</button>');
  const inp = sh.querySelector('.degin');
  const show = () => {
    const nm = degsToNames(inp.value, key);
    sh.querySelector('.degnm').textContent = nm ? (key ? 'En ' + keyLabel(key) + ' : ' : '') + nm : key ? 'Les accords apparaîtront ici, dans la tonalité du jour.' : 'Choisis une tonalité du jour pour voir les accords.';
    const others = parts.filter(p => p !== part && clean((it.degs || {})[p] || ''));
    html(sh.querySelector('.degcopy'), others.length ? '<small>Copier depuis :</small>' + others.map(p => `<button type="button" data-cp="${esc(p)}" style="--c:${partColor(p)}">${esc(p)}</button>`).join('') : '');
  };
  const save = () => { const v = inp.value.replace(/\s+/g, ' ').trim(); edit('item', it, { degs: { ...(it.degs || {}), [part]: v } }); drawDegs(c); show(); };
  inp.value = (it.degs || {})[part] || '';
  show();
  inp.addEventListener('input', save);
  sh.querySelector('.degpad').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); }); // le clavier ne s'ouvre pas
  sh.querySelector('.degpad').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k; let v = inp.value;
    const sepNeeded = v && !/[\s♭♯/(]$/.test(v);
    if (k === '⌫') { const ch = [...v.replace(/\s+$/, '')]; ch.pop(); v = ch.join('').replace(/\s*\|\s*$/, ' |').replace(/\s+$/, ''); }
    else if (/^[IV]+$/.test(k)) v += (sepNeeded ? ' ' : '') + k;
    else if (k === '♭' || k === '♯' || k === '(') v += (sepNeeded ? ' ' : '') + k;
    else if (k === '|') v = v.replace(/\s+$/, '') + ' | ';
    else if (k === 'x2') v = v.replace(/\s+$/, '') + ' x2';
    else v += k; // qualité : m, 7, sus4… collée au degré ; « / » pour une basse
    inp.value = v; save();
    if (navigator.vibrate) try { navigator.vibrate(5); } catch (er) {}
  });
  sh.querySelector('.degcopy').addEventListener('click', e => { const b = e.target.closest('[data-cp]'); if (!b) return; inp.value = (it.degs || {})[b.dataset.cp] || ''; save(); });
  const i = parts.indexOf(part);
  sh.querySelector('.prv').disabled = i <= 0; sh.querySelector('.nxt').disabled = i < 0 || i >= parts.length - 1;
  sh.querySelector('.prv').onclick = () => { sh.remove(); degSheet(c, parts[i - 1]); };
  sh.querySelector('.nxt').onclick = () => { sh.remove(); degSheet(c, parts[i + 1]); };
}
$('#it-reset').onclick = () => { const c = curItem(); if (!c) return; edit('item', c.it, { struct: null }); itSt.draw(); $('#it-reset').classList.add('hidden'); };
// Changer la tonalité du jour d'un chant du set, directement depuis la liste du set ou le mode scène
function itemKeyPick(it, after) {
  if (!it) return;
  if (!canEdit(it.team)) { toast('Seul un responsable de l\'équipe peut changer la tonalité.'); return; }
  const song = songs.get(it.songId);
  keySheet(itemKey(it), k => { edit('item', it, { key: k && !(song && k === song.key) ? k : null }); haptic(); if (after) after(); },
    song && song.key ? 'Comme le chant (' + keyLabel(song.key) + ')' : 'Aucune');
}
$('#st-key').onclick = () => {
  const t = topNav(); if (!t || t.v !== 'stage') return;
  const set = sets.get(t.id); if (!set) return;
  const it = itemsOf(set.id)[t.i || 0];
  itemKeyPick(it, () => renderStage(t));
};
$('#it-key').onclick = () => {
  const c = curItem(); if (!c || !canEdit(c.it.team)) return;
  keySheet(itemKey(c.it), k => { edit('item', c.it, { key: k && !(c.song && k === c.song.key) ? k : null }); drawItemKey(c); render(); },
    c.song && c.song.key ? 'Comme le chant (' + keyLabel(c.song.key) + ')' : 'Aucune');
};
for (const [sel, f] of [['#it-lead', v => ({ lead: v })], ['#it-note', v => ({ note: v })]])
  $(sel).addEventListener('input', () => { const c = curItem(); if (c) edit('item', c.it, f($(sel).value)); });
bindPnote('#it-pnote', () => (curItem() || {}).it);
$('#it-open').onclick = () => { const c = curItem(); if (c && c.song) go('song', { id: c.song.id }); };
$('#it-del').onclick = () => {
  const c = curItem(); if (!c) return;
  ask('Retirer ce chant du set ?' + (recsOf(c.it.id).length ? ' Ses enregistrements seront supprimés.' : ''), async () => {
    if (rec) await stopRec();
    for (const r of recsOf(c.it.id)) remove('rec', r);
    remove('item', c.it);
    nav.pop(); render();
  }, 'Retirer du set');
};
// =====================================================================
// =====================  Vidéos (gardées sur l'appareil)  =============
// =====================================================================
// Une vidéo = une fiche « rec » (video: 1) synchronisée comme les autres (titre, durée, appareil), mais
// le fichier reste dans l'appareil qui l'a filmée (stockage « video ») : rien n'est envoyé dans le cloud.
// Les autres appareils voient « 🎬 … · sur l'iPad ». Partage direct (WhatsApp, AirDrop) ou copie dans Photos.
const vidsOf = parentId => [...recDocs.values()].filter(r => r.parentId === parentId && r.video && !r.deleted).sort((a, b) => (a.at || 0) - (b.at || 0));
function devWhere(r) {
  const dv = r.dev || 'autre appareil', mine = !r.owner || (user && r.owner === user.id), fem = /^tablette/.test(dv);
  const art = mine ? (fem ? 'ta ' : 'ton ') : /^[aeiouéiI]/i.test(dv) ? 'l\'' : fem ? 'la ' : 'le ';
  return art + esc(dv) + (mine || !r.team ? '' : ' de ' + esc(memberName(r.team, r.owner) || '?'));
}
const devName = () => /iPad|Macintosh.*Mobile/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? (/Mobile/.test(navigator.userAgent) ? 'téléphone Android' : 'tablette Android') : /Mac/.test(navigator.userAgent) ? 'Mac' : 'ordinateur';
const vidUrls = {};
// Identifiant de cet appareil (pour faire venir une vidéo d'un appareil à l'autre sur le même compte)
const myDev = (() => { let d = pref('devId', ''); if (!d) { d = uid(); setPref('devId', d); } return d; })();
// ---------- Prises ----------
// Chaque vidéo a un numéro de prise, compté sur tout le set (ou sur la note, ou sur le chant hors set).
// Les appareils qui filment en même temps ont le même numéro : au montage, « Prise 03 » = le même moment
// vu par plusieurs caméras. r.prise = numéro ; r.t0 = début du tournage (heure commune) ; r.cam = nom de la caméra.
const prScope = pid => { const it = items.get(pid); return it ? 'set:' + it.setId : pid || ''; };
const prStart = r => r.t0 != null ? r.t0 : (r.at || 0) - (r.d || 0) * 1000; // 0 = inconnu
const prDev = r => r.devId || r.dev || '';
const prVids = scope => [...recDocs.values()].filter(r => r.video && !r.deleted && prScope(r.parentId) === scope).sort((a, b) => (prStart(a) || a.at || 0) - (prStart(b) || b.at || 0));
// durée filmée en commun (ms) ; 0 si trop courte pour parler de la même prise
function prShared(a0, aD, b0, bD) {
  if (!a0 || !b0) return 0;
  const sh = Math.min(a0 + aD, b0 + bD) - Math.max(a0, b0);
  return sh > 0 && (sh >= 15000 || sh >= 0.4 * Math.min(aD, bD)) ? sh : 0;
}
// id de la vidéo → numéro. Vidéos d'avant les prises : numérotées dans l'ordre où elles ont été filmées.
function prMap(scope) {
  const m = new Map(), done = []; let last = 0;
  const l = prVids(scope);
  for (const r of l) {
    let n = r.prise;
    if (!n) { const o = (r.src && done.find(x => x.id === r.src)) || done.find(x => prDev(x) !== prDev(r) && prShared(prStart(x), (x.d || 0) * 1000, prStart(r), (r.d || 0) * 1000)); n = o ? m.get(o.id) : last + 1; }
    m.set(r.id, n); done.push(r); last = Math.max(last, n);
  }
  return m;
}
const prOf = r => prMap(prScope(r.parentId)).get(r.id) || r.prise || 1;
const prFly = new Set(); // prises en cours de tournage ou de rangement sur cet appareil : { sc, n }
const prNext = scope => { let n = 0; for (const x of prMap(scope).values()) n = Math.max(n, x); for (const x of prFly) if (x.sc === scope) n = Math.max(n, x.n); return n + 1; };
// Numéro définitif au moment de ranger : si un autre appareil filmait en même temps, on prend le sien
function prFinal(parentId, t0, d, hint) {
  const sc = prScope(parentId), m = prMap(sc); let best = null, sh = 0;
  for (const x of prVids(sc)) if (prDev(x) !== myDev) { const v = prShared(prStart(x), (x.d || 0) * 1000, t0, d * 1000); if (v > sh) { sh = v; best = x; } }
  if (best) return m.get(best.id);
  return Math.max(hint || 0, Math.max(0, ...m.values()) + 1);
}
// Fixe les numéros des anciennes vidéos (sinon supprimer la 2e décalerait la 3e)
function prFreeze(scope) {
  const m = prMap(scope);
  for (const [id, n] of m) { const r = recDocs.get(id); if (r && !r.prise && (!r.owner || (user && r.owner === user.id))) sysEdit('rec', r, { prise: n }); }
}
function vidRemove(r) { prFreeze(prScope(r.parentId)); remove('rec', r); }
const camClean = v => clean(String(v || '').replace(/[\[\]]/g, '')).slice(0, 30);
const camName = () => camClean(pref('camName', ''));
// Positions proposées (gauche et droite vues de la salle) ; on peut aussi écrire autre chose
const CAM_POS = ['Centre', 'Gauche', 'Droite', 'Fond de salle', 'Balcon', 'Scène', 'Plan large', 'Lead', 'Chorale', 'Batterie', 'Clavier'];
const camPosSheet = (v, fn) => valueSheet('Position de la caméra', v, { placeholder: 'Ex. Centre, Fond de salle…', sugg: CAM_POS, clear: 'Aucune position' }, x => fn(camClean(x)));
// Nom de la caméra : celui qu'on lui a donné, sinon l'appareil (« iPhone 2 » si plusieurs portent le même nom)
function prCam(r) {
  const nm = x => x.cam || x.dev || 'caméra', base = nm(r), devs = [];
  for (const x of prVids(prScope(r.parentId))) if (nm(x) === base && !devs.includes(prDev(x))) devs.push(prDev(x));
  const i = devs.indexOf(prDev(r)); return i > 0 ? base + ' ' + (i + 1) : base;
}
// Nom de fichier : « Prise 03 - Centre - Chant - 27 dec », pour que les vidéos d'une même prise se suivent
function vidFName(r) {
  const sc = prScope(r.parentId), m = prMap(sc), n = m.get(r.id) || r.prise || 1;
  const same = prVids(sc).filter(x => m.get(x.id) === n && prDev(x) === prDev(r) && !x.src === !r.src), i = same.findIndex(x => x.id === r.id);
  return 'Prise ' + String(n).padStart(2, '0') + ' - ' + prCam(r) + ' - ' + (clean(r.title || '') || 'Vidéo').replace(/ [–—] /g, ' - ').replace(/\.$/, '') + (i > 0 ? ' (' + (i + 1) + ')' : '');
}
const prTag = (n, best, pos) => `<em class="prn">${best ? '⭐ ' : ''}Prise ${n}${pos ? ' · ' + esc(pos) : ''}</em> `;
const prSecs = ms => { const x = ms / 1000; return x < 60 ? x.toFixed(1).replace('.', ',') + ' s' : fmt(x); };
const prHour = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function prName(scope) {
  if (scope.startsWith('set:')) { const st = sets.get(scope.slice(4)); return st ? clean(st.name || '') || 'Set' : 'Set'; }
  const sg = songs.get(scope); if (sg) return clean(sg.title || '') || 'Chant';
  return cur && cur.id === scope ? clean(cur.title || '') || 'Note' : '';
}
// Les prises, avec pour chacune ses caméras (copie reçue sur cet appareil : l'original n'est pas répété)
async function prTakes(scope) {
  const l = prVids(scope), m = prMap(scope), loc = new Map(), by = new Map();
  for (const r of l) { const v = await get('video', r.id).catch(() => null); if (v && v.blob) loc.set(r.id, v); }
  const copied = new Set(l.filter(r => r.src && loc.has(r.id)).map(r => r.src));
  for (const r of l) {
    if (copied.has(r.id) && !loc.has(r.id)) continue;
    const n = m.get(r.id); if (!by.has(n)) by.set(n, { n, v: [], best: false, memo: '' });
    const t = by.get(n); t.v.push({ r, loc: loc.get(r.id) || null, cam: prCam(r), t0: prStart(r) }); if (r.best) t.best = true; if (r.memo) t.memo = r.memo;
  }
  const out = [...by.values()].sort((a, b) => a.n - b.n);
  for (const t of out) {
    const st = t.v.map(x => x.t0).filter(Boolean); t.t0 = st.length ? Math.min(...st) : 0;
    for (const x of t.v) x.off = x.t0 && t.t0 ? x.t0 - t.t0 : null;
    t.songs = [...new Set(t.v.map(x => { const it = items.get(x.r.parentId); return it ? itemTitle(it) : ''; }).filter(Boolean))];
  }
  return out;
}
function prSheetText(scope, takes) {
  const nm = prName(scope), out = ['🎬 Feuille de montage' + (nm ? ' – ' + nm : ''), ''];
  for (const t of takes) {
    out.push((t.best ? '⭐ ' : '') + 'Prise ' + t.n + (t.t0 ? ' · ' + dShort(new Date(t.t0).toISOString().slice(0, 10)) + ' ' + prHour(t.t0) : '') + (t.songs.length ? ' · ' + t.songs.join(', ') : ''));
    for (const x of t.v) out.push('   ' + x.cam + ' : ' + fmt(x.r.d) + (t.v.length > 1 && x.off != null ? x.off < 50 ? ' · dès le début' : ' · démarre ≈ ' + prSecs(x.off) + ' après' : ''));
    for (const m of mkTakeList(t)) out.push('   ' + mkOf(m.k)[0] + ' ' + mkOf(m.k)[1] + ' : ' + m.at.map(a => (t.v.length > 1 ? a.cam + ' ' : '') + fmt(a.pos)).join(' · '));
    if (t.memo) out.push('   Note : ' + t.memo);
    out.push('');
  }
  return out.join('\n').trim();
}
async function prisesSheet(scope) {
  document.querySelectorAll('.sheet.prsh').forEach(x => x.remove());
  const sh = sheet(`<p>🎬 Prises${prName(scope) ? ' · ' + esc(prName(scope)) : ''}</p><small class="calsum prsum"></small><div class="prlist"></div><button class="alt prtxt">📋 Feuille de montage</button><button class="cancel">Fermer</button>`);
  sh.classList.add('prsh');
  let takes = [];
  const draw = async () => {
    takes = await prTakes(scope); if (!sh.isConnected) return;
    const nv = takes.reduce((n, t) => n + t.v.length, 0);
    sh.querySelector('.prsum').textContent = takes.length ? takes.length + ' prise' + (takes.length > 1 ? 's' : '') + ' · ' + nv + ' vidéo' + (nv > 1 ? 's' : '') + '. Même numéro = filmé en même temps.' : 'Aucune prise pour l\'instant.';
    sh.querySelector('.prtxt').classList.toggle('hidden', !takes.length);
    html(sh.querySelector('.prlist'), takes.map(t => {
      const here = t.v.filter(x => x.loc), far = t.v.filter(x => !x.loc && user && x.r.owner === user.id && !(x.r.want && x.r.want[myDev]));
      return `<div class="prk" data-pr="${t.n}"><div class="prh"><b>Prise ${t.n}</b><span>${esc([t.t0 ? prHour(t.t0) : '', ...t.songs].filter(Boolean).join(' · '))}</span><button type="button" class="prstar${t.best ? ' on' : ''}" aria-label="Bonne prise" aria-pressed="${t.best}">${t.best ? '★' : '☆'}</button></div>`
        + t.v.map(x => `<button type="button" class="prc" data-prv="${esc(x.r.id)}"><span class="vth">${x.loc && x.loc.thumb ? `<img src="${x.loc.thumb}" alt="">` : '🎬'}</span><span class="vtx"><b>${esc(x.cam)}</b><small>${fmt(x.r.d)}${t.v.length > 1 && x.off ? x.off < 50 ? '' : ' · démarre ≈ ' + prSecs(x.off) + ' après' : ''}${x.loc ? '' : ' · sur ' + devWhere(x.r) + (user && x.r.want && x.r.want[myDev] ? ' (demandée ⏳)' : '')}</small></span></button>`).join('')
        + (() => { const l = mkTakeList(t); return l.length ? `<div class="mkchips prmk">${l.map(m => { const x = t.v.find(y => y.loc && mkFor(y.r).length) || t.v[0], a = m.at.find(b => b.cam === x.cam) || m.at[0]; return `<span title="${esc(m.at.map(b => b.cam + ' ' + fmt(b.pos)).join(' · '))}">${mkOf(m.k)[0]} ${fmt(a.pos)}</span>`; }).join('')}</div>` : ''; })()
        + (t.memo ? `<p class="prmemo">${esc(t.memo)}</p>` : '')
        + `<div class="pra"><button type="button" class="prnote">${t.memo ? 'Modifier la note' : '+ Note'}</button>${far.length && sb ? `<button type="button" class="prwant">⬇︎ Faire venir (${far.length})</button>` : ''}${here.length ? `<button type="button" class="prsend">📤 Envoyer${here.length > 1 ? ' (' + here.length + ')' : ''}</button>` : ''}</div></div>`;
    }).join(''));
  };
  sh.__pr = () => draw().catch(() => {});
  // ⭐ et note : gardées sur les vidéos de la prise qu'on a le droit de modifier
  const mark = (t, f) => { const l = t.v.map(x => x.r).filter(r => !r.owner || (user && r.owner === user.id) || canEdit(r.team)); if (!l.length) { toast('Seul celui qui a filmé cette prise (ou un admin) peut la noter.'); return; } for (const r of l) sysEdit('rec', r, f); refreshUI(true); };
  sh.addEventListener('click', async e => {
    if (e.target.closest('.prtxt')) {
      const t = prSheetText(scope, takes);
      try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Feuille de montage copiée'); } } catch (x) { if (!x || x.name !== 'AbortError') toast('Impossible de partager ici.'); }
      return;
    }
    const k = e.target.closest('.prk'), t = k && takes.find(x => x.n === +k.dataset.pr); if (!t) return;
    const c = e.target.closest('.prc');
    if (c) vidSheet(c.dataset.prv);
    else if (e.target.closest('.prstar')) { haptic(); mark(t, { best: t.best ? 0 : 1 }); }
    else if (e.target.closest('.prnote')) valueSheet('Note de la prise ' + t.n, t.memo, { placeholder: 'Ex. bon chant, caméra floue au début' }, v => mark(t, { memo: clean(v || '') }));
    else if (e.target.closest('.prwant')) { for (const x of t.v) if (!x.loc && user && x.r.owner === user.id) sysEdit('rec', x.r, { want: { ...(x.r.want || {}), [myDev]: Date.now() } }); refreshUI(true); pushSoon(); toast('Demande enregistrée : les vidéos arriveront quand l\'app sera ouverte sur les appareils qui ont filmé.'); }
    else if (e.target.closest('.prsend')) await vidShareFiles(t.v.filter(x => x.loc).map(x => vidFile(vidFName(x.r), x.loc.blob)));
  });
  await draw();
}
// ---------- Repères posés pendant le tournage ----------
// r.marks = [{ i: id, t: moment (même horloge que r.t0), k: type, u: modifié le }]. Un repère vaut pour toutes les
// caméras de la prise : chacune le range si elle filme, et on réunit ceux de toutes les vidéos de la prise.
const MK = { m: ['🚩', 'Repère'], b: ['⭐', 'Bon moment'], d: ['🎵', 'Début du chant'], c: ['✂️', 'À couper'], p: ['⚠️', 'Problème'] };
const MK_LEAD = 3000; // on appuie toujours un peu après : le repère se place 3 s avant
const mkOf = k => MK[k] || MK.m;
let mkLast = null; // dernière prise de cet appareil (le type peut être choisi juste après l'arrêt)
function mkMerge(l, m) { const o = l.find(x => x.i === m.i); if (!o) { if (m.t && l.length < 300) l.push({ i: m.i, t: Math.round(m.t), k: MK[m.k] ? m.k : 'm', u: m.u || 0 }); } else if ((m.u || 0) >= (o.u || 0)) { o.k = MK[m.k] ? m.k : o.k; o.u = m.u || 0; } return l; }
function markPut(m) {
  if (!m || !m.i) return;
  const r = [...recDocs.values()].find(x => x.video && !x.deleted && prDev(x) === myDev && (x.marks || []).some(y => y.i === m.i));
  if (r) { sysEdit('rec', r, { marks: mkMerge(r.marks.map(x => ({ ...x })), m) }); refreshUI(true); return; }
  const v = vrec || (mkLast && !mkLast.saved ? mkLast : null); if (!v) return;
  mkMerge(v.marks, m);
  if (vrec) try { const p = JSON.parse(localStorage.getItem('vrecPending') || 'null'); if (p && p.key === v.key) setPref('vrecPending', JSON.stringify({ ...p, marks: v.marks })); } catch (e) {}
}
const mkTake = r => { const sc = prScope(r.parentId), m = prMap(sc), n = m.get(r.id); return prStart(r) ? prVids(sc).filter(x => m.get(x.id) === n && prStart(x)) : [r]; };
// Repères visibles dans cette vidéo : [{ i, k, pos (s) }]
function mkFor(r) {
  const t0 = prStart(r), by = new Map(), d = r.d || 0;
  for (const x of [r, ...mkTake(r).filter(x => x !== r)]) for (const m of x.marks || []) { const o = by.get(m.i); if (!o) by.set(m.i, { ...m }); else if ((m.u || 0) > (o.u || 0)) { o.k = m.k; o.u = m.u; } }
  return [...by.values()].filter(m => m.k !== 'x').map(m => { let pos = (m.t - t0) / 1000; if (pos < 0 && pos >= -MK_LEAD / 1000 - .5) pos = 0; return { i: m.i, k: m.k, pos }; }).filter(m => m.pos >= 0 && (!d || m.pos <= d + .5)).sort((a, b) => a.pos - b.pos);
}
// Change ou retire un repère sur toutes les vidéos de la prise qu'on a le droit de modifier
function mkEdit(r, i, k) {
  const l = mkTake(r).filter(x => (x.marks || []).some(m => m.i === i) && (!x.owner || (user && x.owner === user.id) || canEdit(x.team)));
  if (!l.length) { toast('Seul celui qui a filmé cette prise (ou un admin) peut modifier ce repère.'); return; }
  for (const x of l) sysEdit('rec', x, { marks: x.marks.map(m => m.i === i ? { ...m, k, u: now() } : m) }); // « x » = retiré
  refreshUI(true);
}
// Boutons pendant le tournage : 🚩 pose un repère, puis un type le précise ; un type seul pose un repère de ce type
function mkBar(host, put) {
  host.innerHTML = '<button type="button" class="mkgo" data-k="m"><b>🚩</b><small>Repère</small></button>' + ['b', 'd', 'c', 'p'].map(k => `<button type="button" data-k="${k}" aria-label="${MK[k][1]}"><b>${MK[k][0]}</b><small>${k === 'd' ? 'Début' : k === 'b' ? 'Bon' : MK[k][1]}</small></button>`).join('');
  let last = null, tm = 0;
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; e.stopPropagation();
    const k = b.dataset.k, old = k !== 'm' && last && Date.now() - last.at < 8000 ? last : null, m = old ? { ...old.m, k, u: now() } : { i: uid(), k, u: now() };
    const txt = put(m, old) || (old && old.txt); if (!txt) return;
    haptic(); last = k === 'm' ? { m, at: Date.now(), txt } : null;
    const g = host.querySelector('.mkgo small'); g.textContent = mkOf(k)[0] + ' ' + txt + ' ✓'; host.classList.toggle('ask', k === 'm');
    clearTimeout(tm); tm = setTimeout(() => { g.textContent = 'Repère'; host.classList.remove('ask'); }, k === 'm' ? 8000 : 2500);
  });
}
// Sous la vidéo : barre de temps avec les repères
function mkView(sh, r, vid) {
  const box = sh.querySelector('.mkbox'), mine = !r.owner || (user && r.owner === user.id) || canEdit(r.team); let sel = null;
  const draw = () => {
    const l = mkFor(r), d = r.d || (isFinite(vid.duration) ? vid.duration : 0) || 1; if (sel && !l.some(m => m.i === sel)) sel = null;
    html(box, (l.length ? `<div class="mkline">${l.map(m => `<button type="button" data-mk="${esc(m.i)}" class="${m.i === sel ? 'on' : ''}" style="left:${Math.min(100, m.pos / d * 100).toFixed(2)}%" aria-label="${mkOf(m.k)[1]} à ${fmt(m.pos)}">${mkOf(m.k)[0]}</button>`).join('')}</div><div class="mkchips">${l.map(m => `<button type="button" data-mk="${esc(m.i)}" class="${m.i === sel ? 'on' : ''}">${mkOf(m.k)[0]} ${fmt(m.pos)}</button>`).join('')}</div>` : '')
      + (sel && mine ? `<div class="mked">${Object.keys(MK).map(k => `<button type="button" data-mt="${k}" class="${(l.find(m => m.i === sel) || {}).k === k ? 'on' : ''}" title="${MK[k][1]}" aria-label="${MK[k][1]}">${MK[k][0]}</button>`).join('')}<button type="button" data-mt="x">Retirer</button></div>` : '')
      + (mine ? '<button type="button" class="mkadd">🚩 Ajouter un repère à ce moment</button>' : ''));
  };
  sh.__pr = draw; sh.classList.add('mksh');
  box.onclick = e => {
    const b = e.target.closest('[data-mk]'), t = e.target.closest('[data-mt]');
    if (b) { sel = b.dataset.mk; const m = mkFor(r).find(x => x.i === sel); if (m) { try { vid.currentTime = m.pos; } catch (x) {} } draw(); }
    else if (t && sel) { mkEdit(r, sel, t.dataset.mt); draw(); }
    else if (e.target.closest('.mkadd')) { const m = { i: uid(), t: Math.round(prStart(r) + (vid.currentTime || 0) * 1000), k: 'm', u: now() }; sysEdit('rec', r, { marks: [...(r.marks || []), m] }); sel = m.i; refreshUI(true); draw(); }
  };
  vid.addEventListener('loadedmetadata', draw); draw();
}
// Repères d'une prise : pour chacun, sa position dans chaque caméra
function mkTakeList(t) {
  const by = new Map();
  for (const x of t.v) for (const m of mkFor(x.r)) { if (!by.has(m.i)) by.set(m.i, { k: m.k, at: [] }); by.get(m.i).at.push({ cam: x.cam, pos: m.pos, s: m.pos + (x.off || 0) / 1000 }); }
  return [...by.values()].sort((a, b) => a.at[0].s - b.at[0].s);
}
// Page du set : ligne « Prises filmées »
function drawTakesRow(set) {
  const b = $('#set-takes'); if (!b || !set) return;
  const m = prMap('set:' + set.id), n = new Set(m.values()).size;
  b.classList.toggle('hidden', !n);
  if (n) b.querySelector('span').textContent = n + ' prise' + (n > 1 ? 's' : '') + ' filmée' + (n > 1 ? 's' : '') + (m.size > n ? ' · ' + m.size + ' vidéos' : '');
}
$('#set-takes').onclick = () => { const s = curSet(); if (s) prisesSheet('set:' + s.id); };
function newVid(parentId, team, title, d, extra) {
  prFreeze(prScope(parentId));
  extra = { cam: camName(), ...extra }; if (!extra.prise) extra.prise = prNext(prScope(parentId));
  const id = uid(), r = { id, parentId, title, d, owner: user ? user.id : null, at: now(), video: 1, dev: devName(), devId: myDev, ...extra };
  const o = { ...r, team: team || null, _ts: {}, ver: 0, dirty: true, seq: 1 };
  const ts = now(); for (const k in r) if (k !== 'id') o._ts[k] = ts;
  if (o.team && user) { o._by = user.id; o._ts._by = ts; }
  recDocs.set(id, o); storeLocal('rec', o); refreshUI(true);
  return o;
}
async function renderVids(host, parentId) {
  if (!host) return;
  const list = vidsOf(parentId), local = new Map();
  for (const r of list) { const v = await get('video', r.id).catch(() => null); if (v) local.set(r.id, v); }
  const copies = new Set(list.filter(r => r.src && local.has(r.id)).map(r => r.src));
  for (let i = list.length - 1; i >= 0; i--) if (copies.has(list[i].id) && !local.has(list[i].id)) list.splice(i, 1);
  const pm = prMap(prScope(parentId)), nT = new Set(pm.values()).size, inSet = items.has(parentId);
  const sig = nT + '|' + list.map(r => r.id + r.title + pm.get(r.id) + (r.best ? '*' : '') + (r.cam ? prCam(r) : '') + (local.has(r.id) ? 1 : 0) + (r.want && r.want[myDev] ? 'w' : '') + (r.xfer && r.xfer.ok ? 'x' : '')).join('/');
  if (host.__sig === sig) return; host.__sig = sig;
  html(host, list.map(r => { const v = local.get(r.id), mine = !r.owner || (user && r.owner === user.id);
    return `<button type="button" class="vidc${v ? '' : ' away'}" data-vid="${esc(r.id)}"><span class="vth">${v && v.thumb ? `<img src="${v.thumb}" alt="">` : '<span class="recico" aria-hidden="true"><i></i>REC</span>'}<i>${fmt(r.d)}</i></span><span class="vtx"><b>${prTag(pm.get(r.id), r.best, r.cam && prCam(r))}${esc(r.title || 'Vidéo')}</b><small>${v ? mo(v.blob.size) + ' · ' + dShort(new Date(r.at).toISOString().slice(0, 10)) + (r.from ? ' · de ' + esc(r.fromName || 'un membre') : '') : 'Sur ' + devWhere(r) + (user && r.owner === user.id && r.want && r.want[myDev] ? (r.xfer && r.xfer.ok ? ' · arrive…' : ' · demandée ⏳') : user && r.owner === user.id ? ' · toucher pour la faire venir' : ' (pas envoyée dans le cloud)')}</small></span></button>`; }).join('') + (list.length ? `<button type="button" class="vallk vprk" data-prs="${esc(prScope(parentId))}">${inSet ? 'Prises du set' : 'Les prises'} (${nT}) ›</button>` : '') + (local.size ? '<button type="button" class="vallk">Toutes mes vidéos ›</button>' : ''));
}
document.addEventListener('click', e => { const b = e.target.closest('.vidc'); if (b) vidSheet(b.dataset.vid); else if (e.target.closest('.vprk')) prisesSheet(e.target.closest('.vprk').dataset.prs); else if (e.target.closest('.vallk')) myVidsSheet(); });
async function vidSheet(id) {
  const r = recDocs.get(id); if (!r) return;
  const v = await get('video', id).catch(() => null);
  const mine = !r.owner || (user && r.owner === user.id), can = mine || canEdit(r.team);
  if (!v) {
    const own = user && r.owner === user.id, asked = own && r.want && r.want[myDev];
    const sh = sheet(`<p>🎬 Prise ${prOf(r)}${r.cam ? ' · ' + esc(prCam(r)) : ''} · ${esc(r.title || 'Vidéo')}</p><small class="calsum">${own
      ? asked ? (r.xfer && r.xfer.ok ? '⬇︎ La vidéo est prête : elle arrive sur cet appareil (garde l\'app ouverte).' : '⏳ Demandée le ' + dShort(new Date(r.want[myDev]).toISOString().slice(0, 10)) + '. Elle arrivera ici dès que l\'app sera ouverte (avec Internet) sur ' + devWhere(r) + '. Elle passe par le cloud seulement le temps de la copie.')
        : 'Cette vidéo est sur ' + devWhere(r) + ' : les vidéos ne vont pas dans le cloud. Tu peux la faire venir ici : elle sera copiée la prochaine fois que l\'app sera ouverte sur ' + devWhere(r) + '.'
      : 'Cette vidéo est restée sur ' + devWhere(r) + ' : les vidéos ne sont pas envoyées dans le cloud, pour ne pas le remplir. Pour l\'avoir, demande-la (bouton « Envoyer à des membres de l\'équipe » sur l\'appareil qui l\'a filmée).'}</small>
      ${own && sb ? asked ? '<button class="alt vwantx">Annuler la demande</button>' : '<button class="ok vwant">Faire venir sur cet appareil</button>' : ''}${can ? '<button class="alt vdel">Retirer de la liste</button>' : ''}<button class="cancel">Fermer</button>`);
    const d = sh.querySelector('.vdel'); if (d) d.onclick = () => { sh.remove(); vidRemove(r); refreshUI(true); };
    const w = sh.querySelector('.vwant'); if (w) w.onclick = () => { sh.remove(); sysEdit('rec', r, { want: { ...(r.want || {}), [myDev]: Date.now() } }); refreshUI(true); pushSoon(); toast('Demande enregistrée : la vidéo arrivera quand l\'app sera ouverte sur ' + devWhere(r) + '.'); };
    const wx = sh.querySelector('.vwantx'); if (wx) wx.onclick = () => { sh.remove(); const want = { ...(r.want || {}) }; delete want[myDev]; sysEdit('rec', r, Object.keys(want).length ? { want } : { want: {}, xfer: null }); if (!Object.keys(want).length && r.xfer && r.xfer.tid) vtCall({ op: 'cancel', tid: r.xfer.tid }).catch(() => {}); refreshUI(true); pushSoon(); toast('Demande annulée'); };
    return;
  }
  if (!vidUrls[id]) vidUrls[id] = URL.createObjectURL(v.blob);
  const sh = sheet(`<p>🎬 Prise ${prOf(r)}${r.cam ? ' · ' + esc(prCam(r)) : ''} · ${esc(r.title || 'Vidéo')}</p><video class="vplay" src="${vidUrls[id]}" controls playsinline preload="metadata"></video><div class="mkbox"></div><small class="calsum">${esc(prCam(r))} · ${fmt(r.d)} · ${mo(v.blob.size)} · gardée sur cet appareil seulement${r.fl ? '<br>Fluidité : ' + esc(r.fl) : ''}</small>
    <button class="ok vshare">📤 Envoyer · WhatsApp, Messages, AirDrop…</button><button class="alt vsave">Enregistrer dans Photos / Fichiers</button>${/webm/.test(v.blob.type) ? '<small class="calsum">Format WebM : WhatsApp peut le refuser. Pour une vidéo compatible partout, filme avec « Caméra du téléphone ».</small>' : ''}${user && myTeamsL().length ? '<button class="alt vsend">Envoyer à des membres de l\'équipe…</button>' : ''}<small class="calsum vtrk"></small><button class="alt vren">Renommer</button>${mine ? '<button class="alt vpos">' + (r.cam ? 'Changer la position de la caméra' : 'Indiquer la position de la caméra') + '</button><button class="alt vprno">Changer le numéro de prise</button>' : ''}${can ? '<button class="alt vdel">Supprimer</button>' : ''}<button class="cancel">Fermer</button>`);
  sh.classList.add('vidsh');
  const vid = sh.querySelector('video');
  mkView(sh, r, vid);
  // Si l'appareil refuse de lire le fichier : on réessaie avec une copie en mémoire puis un autre type,
  // et sinon on explique (avec de quoi diagnostiquer).
  let tries = 0;
  const fail = () => {
    const err = vid.error ? vid.error.code + (vid.error.message ? ' ' + vid.error.message : '') : '?';
    let box = sh.querySelector('.vfail'); if (!box) { box = document.createElement('small'); box.className = 'calsum vfail'; vid.after(box); }
    box.innerHTML = v.blob.size < 30000 ? '⚠️ Le fichier est presque vide (' + mo(v.blob.size) + ') : l\'enregistrement n\'a pas fonctionné.' : '⚠️ Cet appareil n\'arrive pas à lire la vidéo ici. Essaie « Partager » › « Enregistrer la vidéo » pour l\'ouvrir dans Photos.';
    box.innerHTML += '<br><span class="vdiag">' + esc([devName(), v.blob.type || 'sans type', v.blob.size + ' o', 'erreur ' + err, v.how || '', navigator.userAgent.replace(/^.*?\) /, '')].join(' · ')) + '</span>';
  };
  vid.addEventListener('error', async () => {
    tries++;
    try {
      if (tries === 1) { const buf = await v.blob.arrayBuffer(); URL.revokeObjectURL(vidUrls[id]); vidUrls[id] = URL.createObjectURL(new Blob([buf], { type: (v.blob.type || 'video/mp4').split(';')[0] })); vid.src = vidUrls[id]; vid.load(); return; }
      if (tries === 2 && !/quicktime/.test(v.blob.type)) { URL.revokeObjectURL(vidUrls[id]); vidUrls[id] = URL.createObjectURL(new Blob([v.blob], { type: /mp4/.test(v.blob.type) ? 'video/quicktime' : 'video/mp4' })); vid.src = vidUrls[id]; vid.load(); return; }
    } catch (e) {}
    fail();
  });
  vid.addEventListener('loadedmetadata', () => { const b = sh.querySelector('.vfail'); if (b) b.remove(); });
  new MutationObserver((_, ob) => { if (!sh.isConnected) { vid.pause(); ob.disconnect(); } }).observe(document.body, { childList: true });
  sh.querySelector('.vshare').onclick = () => vidShareFiles([vidFile(vidFName(r), v.blob)]);
  sh.querySelector('.vsave').onclick = () => { const f = vidFile(vidFName(r), v.blob), u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast(/iPhone|iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document ? 'Pour la mettre dans Photos : « Envoyer » › « Enregistrer la vidéo ».' : 'Vidéo enregistrée dans Téléchargements'); };
  const vs = sh.querySelector('.vsend'); if (vs) vs.onclick = () => { sh.remove(); vtSheet(id); };
  if (r.from) sh.querySelector('.vtrk').textContent = 'Reçue de ' + (r.fromName || memberName(r.team, r.from)) + ' le ' + dShort(new Date(r.at).toISOString().slice(0, 10));
  else vtTrack(id, sh.querySelector('.vtrk')).catch(() => {});
  const ps = sh.querySelector('.vpos'); if (ps) ps.onclick = () => camPosSheet(r.cam || '', v => { edit('rec', r, { cam: v }); sh.remove(); refreshUI(true); vidSheet(id); });
  const pn = sh.querySelector('.vprno'); if (pn) pn.onclick = () => valueSheet('Numéro de prise', String(prOf(r)), { placeholder: 'Ex. 3' }, t => { const n = Math.round(+String(t).replace(/\D+/g, '')); if (!(n >= 1 && n <= 999)) { toast('Écris un numéro, par exemple 3.'); return; } prFreeze(prScope(r.parentId)); edit('rec', r, { prise: n }); sh.remove(); refreshUI(true); vidSheet(id); });
  sh.querySelector('.vren').onclick = () => valueSheet('Nom de la vidéo', r.title || '', {}, t => { edit('rec', r, { title: clean(t) || r.title }); sh.remove(); refreshUI(true); vidSheet(id); });
  const d = sh.querySelector('.vdel'); if (d) d.onclick = () => ask('Supprimer cette vidéo ? Elle n\'existe que sur cet appareil : elle sera perdue (sauf si tu l\'as enregistrée dans Photos).', async () => { sh.remove(); vidRemove(r); await del('video', id); if (vidUrls[id]) { URL.revokeObjectURL(vidUrls[id]); delete vidUrls[id]; } refreshUI(true); toast('Vidéo supprimée'); }, 'Supprimer');
}
// Image d'aperçu (1re seconde), gardée avec la vidéo
function vidThumb(blob) {
  return new Promise(res => {
    const u = URL.createObjectURL(blob), v = document.createElement('video'); let done = false;
    const end = x => { if (done) return; done = true; URL.revokeObjectURL(u); res(x); };
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
    v.onloadeddata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 2); } catch (e) { end({}); } };
    v.onseeked = () => { try { const w = 160, h = Math.round(w * (v.videoHeight || 9) / (v.videoWidth || 16)), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); end({ thumb: c.toDataURL('image/jpeg', .7), d: isFinite(v.duration) ? v.duration : 0 }); } catch (e) { end({ d: isFinite(v.duration) ? v.duration : 0 }); } };
    v.onerror = () => end({}); setTimeout(() => end({}), 8000);
  });
}
// x : { prise, fixed (numéro donné par la télécommande), t0 (début) ou end (fin du tournage, 0 = inconnue) }
async function saveVideo(blob, parentId, team, title, d0, how, x) {
  x = x || {}; const end = now();
  const t = await vidThumb(blob), d = d0 || t.d || 0;
  const t0 = Math.round(x.t0 != null ? x.t0 : x.end === 0 ? 0 : (x.end || end) - d * 1000);
  const o = newVid(parentId, team, title, d, { ...(x.marks && x.marks.length ? { marks: x.marks.map(m => ({ ...m })) } : {}), ...(x.fl ? { fl: x.fl.replace(/^ · /, '') } : {}), t0, prise: x.fixed && x.prise ? x.prise : prFinal(parentId, t0, d, x.prise) });
  await put('video', { id: o.id, blob, thumb: t.thumb || '', at: Date.now(), how: how || '', ok: t.thumb || t.d ? 1 : 0 });
  if (!t.thumb && !t.d) setTimeout(() => toast('⚠️ Vidéo gardée, mais cet appareil n\'arrive pas à la relire. Ouvre-la pour voir le détail.'), 1800);
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  refreshUI(true); haptic(); actionToast('🎬 Prise ' + o.prise + ' gardée (' + mo(blob.size) + ')', '📤 Envoyer', () => vidShareFiles([vidFile(vidFName(o), blob)]));
  return o;
}
async function freeSpaceTxt() { try { const e = await navigator.storage.estimate(); return e && e.quota ? Math.max(0, e.quota - e.usage) : 0; } catch (e) { return 0; } }
// Choix : caméra du téléphone, filmer dans l'app (léger), importer
async function vidStart(parentId, team, title, ctx) {
  if (rec || vrec) { toast('Un enregistrement est déjà en cours.'); return; }
  ctx = ctx || {};
  const free = await freeSpaceTxt();
  const sh = sheet(`<p><span class="recico" aria-hidden="true"><i></i>REC</span> Vidéo</p><small class="calsum">Gardée sur cet appareil seulement (pas dans le cloud).${free ? ' Place libre pour l\'app : ≈ ' + mo(free) + '.' : ''}</small>
    <button class="ok vcam">📷 Caméra ${/iPad/.test(devName()) ? 'de l\'iPad' : 'du téléphone'}<small>meilleure qualité · ≈ 60 à 100 Mo par minute</small></button>
    <button class="alt vapp"><span class="recico" aria-hidden="true"><i></i>REC</span> Filmer dans l'app<small>léger (720p) · ≈ 9 Mo par minute · 20 min ≈ 180 Mo</small></button>
    <button class="alt vrm">📡 Mode caméra télécommandée<small>cet appareil filme · tu lances et arrêtes depuis ton autre appareil</small></button>
    <button class="alt vctl">🎮 Piloter la caméra d'un autre appareil<small>voir l'image, lancer et arrêter la vidéo à distance</small></button>
    <button class="alt vimp">Importer une vidéo déjà filmée</button><button class="cancel">Annuler</button>`);
  sh.classList.add('vstartsh');
  const needAcc = () => { if (user && sb) return true; toast('Connecte-toi (☁️) avec le même compte sur les deux appareils pour la télécommande.'); return false; };
  sh.querySelector('.vrm').onclick = () => { if (!needAcc()) return; sh.remove(); vrecOpen(parentId, team, title + ' – ' + dShort(todayISO()), { remote: true, set: ctx.set || null, base: title }); };
  sh.querySelector('.vctl').onclick = () => { if (!needAcc()) return; sh.remove(); camRemote({ set: ctx.set || null, item: ctx.item || null }); };
  const pick = capture => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; if (capture) i.setAttribute('capture', 'environment');
    i.style.cssText = 'position:fixed;left:-9999px;opacity:0'; document.body.append(i); // iPhone : un champ détaché peut perdre la vidéo choisie
    i.onchange = async () => { const f = i.files && i.files[0]; setTimeout(() => i.remove(), 1000); if (!f) return; sh.remove(); toast('Vidéo en cours d\'enregistrement sur l\'appareil…'); try { await saveVideo(f, parentId, team, title + ' – ' + dShort(todayISO()), 0, 'fichier ' + (f.type || f.name.split('.').pop()), { end: capture ? undefined : f.lastModified && Date.now() - f.lastModified > 60000 ? f.lastModified : 0 }); } catch (e) { toast(e && e.name === 'QuotaExceededError' ? 'Vidéo trop lourde pour la place disponible sur l\'appareil.' : 'Vidéo non gardée : ' + ((e && (e.name + ' ' + (e.message || ''))) || 'erreur')); } };
    i.click(); };
  sh.querySelector('.vcam').onclick = () => pick(true);
  sh.querySelector('.vimp').onclick = () => pick(false);
  sh.querySelector('.vapp').onclick = () => { sh.remove(); vrecOpen(parentId, team, title + ' – ' + dShort(todayISO())); };
}
// ---------- Filmer dans l'app ----------
// 720p, ~1,1 Mbit/s : chaque morceau (2 s) est rangé tout de suite dans l'appareil (rien ne reste en
// mémoire, et rien n'est perdu si l'app est fermée : la vidéo est récupérée au lancement suivant).
let vrec = null;
async function vrecOpen(parentId, team, title, opts) {
  opts = opts || {};
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('Filmer dans l\'app n\'est pas possible ici : choisis « Caméra ».'); return; }
  const ov = document.createElement('div'); ov.className = 'vrec';
  ov.innerHTML = `<video class="vprev" playsinline muted autoplay></video><div class="vgrid hidden"></div><div class="vlevel hidden"><i></i><span></span></div><div class="vtop"><span class="vprise"></span><button type="button" class="vposb" aria-label="Position de la caméra"></button><b class="vtitle"></b><span class="vtime">0:00</span><button type="button" class="vlg" aria-label="Lancer Logic Pro en filmant" title="Logic Pro">🎹</button><button type="button" class="vset" aria-label="Réglages de la caméra" title="Réglages">⚙︎</button></div><div class="vzoom hidden"><span>1×</span><input type="range" class="vzr" aria-label="Zoom"><button type="button" class="vtorch hidden" aria-label="Lampe">🔦</button></div><div class="vmk"></div><div class="vbot"><button type="button" class="vx">Annuler</button><button type="button" class="vland" aria-label="Filmer en paysage" title="Filmer en paysage">▭</button><button type="button" class="vgo" aria-label="Filmer"><i></i></button><button type="button" class="vrot off" aria-label="Retourner l'image" title="Retourner l'image">↻</button><button type="button" class="vflip" aria-label="Changer de caméra">⟲</button></div>`;
  ov.querySelector('.vtitle').textContent = title; document.body.append(ov);
  // Mode télécommandé : l'autre appareil (même compte) voit l'image, lance et arrête la vidéo
  let cam = null;
  let forced = null; // prise demandée par la télécommande : { n, sk (écart avec son horloge) }
  const take = () => forced ? { n: forced.n, fixed: true } : cam ? cam.next() : { n: prNext(prScope(parentId)), fixed: false };
  const showPr = () => { const e = ov.querySelector('.vprise'), t = 'Prise ' + (vrec && vrec.ov === ov ? vrec.prise : take().n); if (e.textContent !== t) e.textContent = t; const b = ov.querySelector('.vposb'), q = '📍 ' + (camName() || 'Position ?'); if (b.textContent !== q) b.textContent = q; };
  mkBar(ov.querySelector('.vmk'), (m, old) => {
    if (!vrec || vrec.ov !== ov) { if (!old) return ''; } else if (!old) m.t = Math.round(Date.now() + vrec.sk - MK_LEAD);
    markPut(m); if (cam) camSay('mark', { ps: prScope(parentId), pr: (mkLast || {}).prise, m }); // les autres caméras de la prise le rangent aussi
    return old ? old.txt : fmt(Math.max(0, m.t - vrec.t0) / 1000);
  });
  ov.querySelector('.vposb').onclick = () => camPosSheet(camName(), v => { setPref('camName', v); showPr(); if (cam) cam.state(); });
  ov.__pr = () => { showPr(); if (cam) cam.state(); }; showPr();
  const setTarget = (p, t, ti) => { parentId = p; team = t; title = ti; showPr(); ov.querySelector('.vtitle').textContent = title; if (cam) cam.state(); };
  let facing = 'environment', stream = null;
  // Mode paysage : l'image filmée et envoyée est toujours en largeur (16:9), même si le téléphone est
  // tenu de côté avec la rotation de l'écran verrouillée. Si la caméra donne une image en hauteur,
  // elle est tournée d'un quart de tour (sens suivant la position du téléphone, ou ↻ pour inverser).
  let land = pref('camLand', '') === '1', rot = -90, rotAuto = true, out = null, lv = null, lt = 0, gx = 0;
  const onMotion = e => { const a = e.accelerationIncludingGravity; if (a && a.x != null) gx = a.x; };
  const outStop = () => { if (lt) { cancelAnimationFrame(lt); clearInterval(lt); lt = 0; } if (out) out.getVideoTracks().forEach(t => t.stop()); out = null; if (lv) { lv.srcObject = null; lv = null; } removeEventListener('devicemotion', onMotion); };
  const cur = () => out || stream;
  const wide = () => { const pv = ov.querySelector('.vprev'); return pv.srcObject === stream && pv.videoWidth > pv.videoHeight; };
  const outFit = () => { if (vrec || !land || !stream || wide() === !out) return; outStart(); if (cam) { cam.retrack(); cam.state(); } };
  const outStart = () => {
    outStop(); if (!land || !stream) return;
    // Image déjà en largeur (iPad ou téléphone tourné) : rien à redresser, on filme la caméra directement
    // (bien plus léger et parfaitement régulier).
    if (wide()) return;
    const v = lv = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = new MediaStream(stream.getVideoTracks()); v.play().catch(() => {});
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { alpha: false });
    const st = stream.getVideoTracks()[0].getSettings ? stream.getVideoTracks()[0].getSettings() : {};
    const big = Math.max(st.width || 1280, st.height || 720), small = Math.min(st.width || 1280, st.height || 720);
    cv.width = big; cv.height = Math.round(big * 9 / 16) || small;
    addEventListener('devicemotion', onMotion);
    const draw = () => {
      const vw = v.videoWidth, vh = v.videoHeight;
      if (vw && vh) {
        // Android : sens d'après la gravité (téléphone tourné vers la gauche ou la droite)
        if (rotAuto && !/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent)) { if (gx > 4) rot = -90; else if (gx < -4) rot = 90; }
        const W = cv.width, H = cv.height, turn = vh > vw;
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2);
        if (turn) { g.rotate(rot * Math.PI / 180); const sc = Math.min(W / vh, H / vw); g.drawImage(v, -vw * sc / 2, -vh * sc / 2, vw * sc, vh * sc); }
        else { const sc = Math.min(W / vw, H / vh); g.drawImage(v, -vw * sc / 2, -vh * sc / 2, vw * sc, vh * sc); }
        g.restore();
      }
    };
    // On dessine au rythme exact de la caméra : avec une simple minuterie, des images étaient sautées et
    // d'autres doublées (à-coups). La minuterie reste en secours si l'appareil ne prévient pas.
    let fAt = 0;
    if (v.requestVideoFrameCallback) { const f = () => { if (lv !== v) return; fAt = performance.now(); draw(); v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
    lt = setInterval(() => { if (performance.now() - fAt > 250) draw(); }, 33);
    out = new MediaStream([cv.captureStream().getVideoTracks()[0], ...stream.getAudioTracks()]);
  };
  // aperçu : l'image de la caméra telle quelle (tenue de côté, elle apparaît droite à celui qui filme) ;
  // seules la vidéo enregistrée et l'image envoyée sont tournées
  const showPrev = () => { const pv = ov.querySelector('.vprev'); try { if (pv.srcObject !== stream) pv.srcObject = stream; } catch (e) {} pv.classList.toggle('mirror', facing === 'user'); ov.querySelector('.vland').classList.toggle('on', land); ov.querySelector('.vrot').classList.toggle('off', !land); };
  for (const ev of ['loadedmetadata', 'resize']) ov.querySelector('.vprev').addEventListener(ev, outFit);
  const setLand = on => { if (vrec) return; land = on; setPref('camLand', on ? '1' : ''); outStart(); showPrev(); if (cam) { cam.retrack(); cam.state(); } };
  const open = async () => {
    if (stream) stream.getTracks().forEach(t => t.stop());
    const hd = pref('camQ', '720') === '1080', mic = pref('camMic', '');
    const vc = { facingMode: facing, width: { ideal: hd ? 1920 : 1280 }, height: { ideal: hd ? 1080 : 720 }, frameRate: { ideal: 30 } };
    const ac = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    try { stream = await navigator.mediaDevices.getUserMedia({ video: vc, audio: mic ? { ...ac, deviceId: { exact: mic } } : ac }); }
    catch (e0) { try { if (!mic || (e0 && e0.name === 'NotAllowedError')) throw e0; stream = await navigator.mediaDevices.getUserMedia({ video: vc, audio: ac }); toast('Micro choisi introuvable : micro de l\'appareil utilisé.'); } catch (e) {
      toast(e && e.name === 'NotAllowedError' ? 'Accès à la caméra refusé (Réglages de l\'appareil).' : 'Caméra indisponible.'); close(); return false; } }
    stream.__keep = 1; outStart(); showPrev(); camExtras(); return true;
  };
  // ---- Outils de prise de vue : niveau du son, batterie, place, zoom, lampe, grille, horizon ----
  let actx = null, an = null, peak = 0, clipN = 0, bat = null, freeB = null, torchOn = false, zoomV = null;
  const rawV = () => stream && stream.getVideoTracks()[0];
  const caps = () => { try { const t = rawV(); return t && t.getCapabilities ? t.getCapabilities() : {}; } catch (e) { return {}; } };
  function camExtras() {
    // vumètre : crête du son du micro
    acClose(actx);
    actx = null; an = null;
    try {
      if (stream.getAudioTracks().length) {
        actx = new (window.AudioContext || window.webkitAudioContext)(); an = actx.createAnalyser(); an.fftSize = 1024;
        actx.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(an);
      }
    } catch (e) { an = null; }
    // zoom / lampe (selon l'appareil : surtout Android)
    const cp = caps(), zb = ov.querySelector('.vzoom'), zr = ov.querySelector('.vzr');
    torchOn = false; zoomV = null;
    if (cp.zoom && cp.zoom.max > cp.zoom.min) { zr.min = cp.zoom.min; zr.max = cp.zoom.max; zr.step = cp.zoom.step || 0.1; try { zoomV = rawV().getSettings().zoom || cp.zoom.min; } catch (e) { zoomV = cp.zoom.min; } zr.value = zoomV; zb.querySelector('span').textContent = (+zoomV).toFixed(1) + '×'; }
    zb.classList.toggle('hidden', !(cp.zoom && cp.zoom.max > cp.zoom.min) && !cp.torch);
    zr.classList.toggle('hidden', !(cp.zoom && cp.zoom.max > cp.zoom.min));
    ov.querySelector('.vtorch').classList.toggle('hidden', !cp.torch); ov.querySelector('.vtorch').classList.remove('on');
  }
  const setZoom = v => { const cp = caps(); if (!cp.zoom) return; v = Math.max(cp.zoom.min, Math.min(cp.zoom.max, +v)); zoomV = v; rawV().applyConstraints({ advanced: [{ zoom: v }] }).catch(() => {}); ov.querySelector('.vzr').value = v; ov.querySelector('.vzoom span').textContent = v.toFixed(1) + '×'; };
  const setTorch = on => { if (!caps().torch) return; torchOn = on; rawV().applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); ov.querySelector('.vtorch').classList.toggle('on', on); };
  ov.querySelector('.vzr').oninput = e => setZoom(e.target.value);
  ov.querySelector('.vtorch').onclick = () => { setTorch(!torchOn); haptic(); };
  try { navigator.getBattery && navigator.getBattery().then(b => { bat = b; }).catch(() => {}); } catch (e) {}
  const est = () => { try { navigator.storage && navigator.storage.estimate && navigator.storage.estimate().then(e => { freeB = e.quota != null ? Math.max(0, e.quota - (e.usage || 0)) : null; }).catch(() => {}); } catch (e) {} };
  est(); const estT = setInterval(est, 30000);
  const buf = new Float32Array(1024);
  const lvT = setInterval(() => { if (!an) return; an.getFloatTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > m) m = a; } peak = Math.max(peak, m); if (m > 0.98) clipN++; }, 60);
  const vbps = () => pref('camQ', '720') === '1080' ? 2500000 : 1100000;
  // état envoyé à la télécommande
  const info = () => { const cp = caps(), l = peak, cl = clipN; peak = 0; clipN = 0;
    return { l: Math.round(l * 100) / 100, clip: cl > 2, bat: bat ? Math.round(bat.level * 100) : null, chg: bat ? !!bat.charging : null, min: freeB != null ? Math.floor(freeB / ((vbps() + 128000) / 8 * 60)) : null,
      q: pref('camQ', '720') + 'p', zoom: cp.zoom && cp.zoom.max > cp.zoom.min ? { a: cp.zoom.min, b: cp.zoom.max, s: cp.zoom.step || 0.1, v: zoomV } : null, torch: cp.torch ? torchOn : null }; };
  // grille de cadrage et niveau de l'horizon (pour l'aperçu sur cet appareil)
  let grid = pref('camGrid', '') === '1', lvlOn = pref('camLvl', '') === '1', g2 = { x: 0, y: 9.8 };
  const iOS = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
  const onGrav = e => { const a = e.accelerationIncludingGravity; if (a && a.x != null) g2 = iOS ? { x: -a.x, y: -a.y } : { x: a.x, y: a.y }; };
  const lvlDraw = () => {
    if (!lvlOn) return;
    let th = Math.atan2(-g2.x, g2.y) * 180 / Math.PI; const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    th -= ang; const dev = ((th % 90) + 135) % 90 - 45; const ok = Math.abs(dev) < 1;
    if (Math.abs(th - (lvlDraw.last == null ? 999 : lvlDraw.last)) < 0.2) return; lvlDraw.last = th;
    const lv = ov.querySelector('.vlevel'); lv.querySelector('i').style.transform = 'rotate(' + (-th).toFixed(1) + 'deg)'; lv.classList.toggle('ok', ok); lv.querySelector('span').textContent = ok ? 'droit' : Math.abs(dev).toFixed(1) + '°';
  };
  // la grille couvre exactement l'image affichée (pas les bandes noires)
  let gridSig = '';
  const gridFit = () => { if (!grid) return; const pv = ov.querySelector('.vprev'), gd = ov.querySelector('.vgrid'), vw = pv.videoWidth, vh = pv.videoHeight; if (!vw || !vh) return; const sig = vw + 'x' + vh + '@' + innerWidth + 'x' + innerHeight; if (sig === gridSig) return; gridSig = sig; const r = pv.getBoundingClientRect(), o = ov.getBoundingClientRect(), sc = Math.min(r.width / vw, r.height / vh), w = vw * sc, h = vh * sc; Object.assign(gd.style, { left: (r.left - o.left + (r.width - w) / 2) + 'px', top: (r.top - o.top + (r.height - h) / 2) + 'px', width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' }); };
  const lvlT = setInterval(() => { lvlDraw(); gridFit(); }, 100);
  // Surveillance de l'image : si l'aperçu se fige (iPhone / iPad le mettent en pause après une fenêtre
  // du système, ex. autorisation des capteurs ; caméra interrompue), on le relance, et au besoin on
  // rouvre la caméra (pas pendant une prise : la vidéo en cours n'est jamais coupée).
  // Fluidité (images par seconde de la caméra, mesurées toutes les 2 s) : si elle baisse pendant une prise,
  // on allège l'image en direct pour laisser la puissance à la vidéo enregistrée.
  let flN = -1, flAt = 0, flRef = 0, flLow = 0, flL = [];
  const flT = setInterval(() => {
    const t = performance.now(), n = wdF, dt = (t - flAt) / 1000, ps = flN >= 0 && dt < 3 && !document.hidden ? Math.max(0, n - flN) / dt : 0, on = vrec && vrec.ov === ov;
    flN = n; flAt = t; if (!ps) return;
    if (!on) { flRef = Math.max(ps, flRef * 0.9); flLow = 0; flL = []; return; }
    if (Date.now() - vrec.start < 2500) return;
    flL.push(ps); if (cam && ps < flRef * 0.8 && ++flLow >= 2) { flLow = 0; cam.lighter(); } else if (ps >= flRef * 0.8) flLow = 0;
  }, 2000);
  let wdT0 = -1, wdN = 0, wdAt = 0, wdF = 0;
  { const pv = ov.querySelector('.vprev'); if (pv.requestVideoFrameCallback) { const f = (t, m) => { wdF = m && m.presentedFrames ? m.presentedFrames : wdF + 1; if (pv.isConnected) pv.requestVideoFrameCallback(f); }; pv.requestVideoFrameCallback(f); } }
  const wdT = setInterval(async () => {
    showPr();
    const pv = ov.querySelector('.vprev'); if (!stream || !pv.isConnected) return;
    if (pv.paused) pv.play().catch(() => {}); if (lv && lv.paused) lv.play().catch(() => {});
    const tr0 = rawV(), dead = !tr0 || tr0.readyState === 'ended';
    const t = pv.requestVideoFrameCallback ? wdF : pv.currentTime; if (t !== wdT0 && !dead) { wdT0 = t; wdN = 0; return; }
    if ((++wdN < 3 && !dead) || Date.now() - wdAt < 8000) return;
    const tr = rawV(); if (vrec && vrec.ov === ov && tr && tr.readyState !== 'ended') { pv.srcObject = null; pv.srcObject = stream; pv.play().catch(() => {}); return; }
    wdAt = Date.now(); wdN = 0;
    if (vrec && vrec.ov === ov) return; // la prise s'arrête et se range d'elle-même si la caméra a été coupée
    if (await open() && cam) { cam.retrack(); cam.state(); }
  }, 1000);
  const onVis = () => { if (!document.hidden) { const pv = ov.querySelector('.vprev'); if (pv.paused) pv.play().catch(() => {}); } };
  document.addEventListener('visibilitychange', onVis);
  const applyAids = () => { ov.querySelector('.vgrid').classList.toggle('hidden', !grid); ov.querySelector('.vlevel').classList.toggle('hidden', !lvlOn); removeEventListener('devicemotion', onGrav); if (lvlOn) addEventListener('devicemotion', onGrav); };
  applyAids();
  // réglages de la caméra
  ov.querySelector('.vset').onclick = async () => {
    if (vrec) { toast('Arrête d\'abord la prise pour changer les réglages.'); return; }
    let mics = []; try { mics = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); } catch (e) {}
    const q = pref('camQ', '720'), cm = pref('camMic', '');
    const sh = sheet(`<p>⚙︎ Réglages de la caméra</p><small>Qualité de la vidéo</small><div class="seg vq"><button data-q="720" class="${q === '720' ? 'on' : ''}">720p<br><em>≈ 9 Mo/min</em></button><button data-q="1080" class="${q === '1080' ? 'on' : ''}">1080p<br><em>≈ 20 Mo/min</em></button></div>
      <small>Position ou nom de cette caméra (écrit dans le titre des vidéos)</small><input class="fld vcn" maxlength="30" autocomplete="off" placeholder="Ex. Centre, Fond de salle" value="${esc(camName())}">
      <small>Micro</small><select class="fld vmic"><option value="">Micro de l'appareil (par défaut)</option>${mics.filter(d => d.deviceId && d.deviceId !== 'default').map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === cm ? ' selected' : ''}>${esc(d.label || 'Micro ' + (i + 1))}</option>`).join('')}</select>
      <small>Un micro ou une carte son USB / Bluetooth branché apparaît ici.</small>
      <label class="chk"><input type="checkbox" class="vgr"${grid ? ' checked' : ''}> Grille de cadrage (tiers)</label>
      <label class="chk"><input type="checkbox" class="vlv"${lvlOn ? ' checked' : ''}> Niveau de l'horizon</label>
      <button class="ok vok">OK</button>`);
    sh.classList.add('vsetsh');
    let nq = q;
    sh.querySelectorAll('.vq button').forEach(b => b.onclick = () => { nq = b.dataset.q; sh.querySelectorAll('.vq button').forEach(x => x.classList.toggle('on', x === b)); });
    sh.querySelector('.vok').onclick = async () => {
      const nm = sh.querySelector('.vmic').value; grid = sh.querySelector('.vgr').checked; lvlOn = sh.querySelector('.vlv').checked;
      setPref('camGrid', grid ? '1' : ''); setPref('camLvl', lvlOn ? '1' : ''); setPref('camName', camClean(sh.querySelector('.vcn').value)); showPr(); if (cam) cam.state();
      sh.remove();
      if (lvlOn && window.DeviceMotionEvent && DeviceMotionEvent.requestPermission && pref('camMotionOk', '') !== '1') { try { if (await DeviceMotionEvent.requestPermission() === 'granted') setPref('camMotionOk', '1'); } catch (e) {} const pv = ov.querySelector('.vprev'); setTimeout(() => pv.play().catch(() => {}), 300); }
      applyAids();
      if (nq !== q || nm !== cm) { setPref('camQ', nq); setPref('camMic', nm); if (await open() && cam) { cam.retrack(); cam.state(); } toast('Caméra : ' + nq + 'p' + (nm ? ' · micro externe' : '')); }
    };
  };
  // Logic Pro : cette caméra s'en charge, sauf si une télécommande est ouverte (un seul appareil commande Logic)
  const lgB = ov.querySelector('.vlg'); let lgS = '?', lgHold = false;
  const lgDraw = s => { if (s) lgS = s; for (const k of ['on', 'off', 'ko']) lgB.classList.toggle('s-' + k, lgCam() && lgS === k); lgB.setAttribute('aria-pressed', lgCam()); };
  const lgLook = async () => {
    if (!lgCam()) return;
    if (!opts.remote && !lgMine() && !lgHold && sb && linked()) { lgHold = true; camJoin().catch(() => { camUsers = Math.max(0, camUsers - 1); lgHold = false; }); } // liaison gardée : départ plus rapide
    const r = await lgState(); if (ov.isConnected && !(vrec && vrec.ov === ov)) lgDraw(r && r.ipad && r.ipad.length ? 'off' : 'ko');
  };
  lgB.onclick = () => {
    haptic(); if (vrec) { toast(lgS === 'on' ? 'Départ envoyé à Logic. Il s\'arrêtera avec la vidéo.' : vrec.lgr ? 'La télécommande s\'occupe de Logic pour cette vidéo.' : 'Logic n\'est pas lancé pour cette vidéo.'); return; }
    if (lgCam() && lgS === 'ko') { logicSheet(); return; }
    setPref('lgCam', lgCam() ? '' : '1'); lgDraw('?'); if (cam) cam.state(); if (lgCam()) lgLook().then(() => { if (lgS === 'ko' && ov.isConnected && !vrec) logicSheet(); }); toast(lgCam() ? 'Logic se lancera avec la vidéo' + (lgNew() ? ', sur une nouvelle piste' : '') : 'Logic ne se lancera pas avec la vidéo');
  };
  const lgEnd = () => { clearInterval(lgT); if (lgHold) { lgHold = false; lgBusy.then(camLeave); } };
  const lgT = setInterval(() => { if (!ov.isConnected) { lgEnd(); return; } lgDraw(); if (!vrec) lgLook(); }, 8000);
  lgDraw(); lgLook();
  const close = () => { lgEnd(); if (cam) { cam.end(); cam = null; } outStop(); clearInterval(wdT); clearInterval(flT); document.removeEventListener('visibilitychange', onVis); clearInterval(estT); clearInterval(lvT); clearInterval(lvlT); removeEventListener('devicemotion', onGrav); try { actx && actx.close(); } catch (e) {} if (stream) stream.getTracks().forEach(t => t.stop()); ov.remove(); keepAwake(awakeWanted()); audioSess('playback'); };
  // après une prise en mode télécommandé, la caméra reste prête pour la suivante
  const ready = () => { ov.classList.remove('on'); ov.querySelector('.vtime').textContent = '0:00'; showPr(); outFit(); if (cam) { cam.busy(false); cam.state(); } };
  audioSess('play-and-record');
  if (!(await open())) return;
  ov.querySelector('.vx').onclick = () => { if (vrec && !cam) vrecStop(); else if (vrec) { vrecStop(); setTimeout(close, 300); } else close(); };
  ov.querySelector('.vland').onclick = () => { haptic(); setLand(!land); if (land && window.DeviceMotionEvent && DeviceMotionEvent.requestPermission && pref('camMotionOk', '') !== '1') DeviceMotionEvent.requestPermission().then(r => { if (r === 'granted') setPref('camMotionOk', '1'); }).catch(() => {}).then(() => setTimeout(() => ov.querySelector('.vprev').play().catch(() => {}), 300)); };
  ov.querySelector('.vrot').onclick = () => { rotAuto = false; rot = -rot; haptic(); };
  ov.querySelector('.vflip').onclick = async () => { if (vrec) return; facing = facing === 'environment' ? 'user' : 'environment'; if (await open() && cam) cam.retrack(); };
  ov.querySelector('.vgo').onclick = () => {
    if (vrec) { vrecStop(); return; }
    const type = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', ...(/Android/.test(navigator.userAgent) ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus'] : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus']), 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const ro = { videoBitsPerSecond: vbps(), audioBitsPerSecond: 128000 }; if (type) ro.mimeType = type;
    let mr; try { mr = new MediaRecorder(cur(), ro); } catch (e) { mr = new MediaRecorder(cur()); }
    const key = uid(); let n = 0, pend = Promise.resolve(); const mem = [];
    const tk = take(), fly = { sc: prScope(parentId), n: tk.n }; prFly.add(fly);
    const sk = forced && Number.isFinite(forced.sk) ? forced.sk : clockOff;
    vrec = { mr, key, mem, marks: [], sk, prise: tk.n, fixed: tk.fixed, fly, t0: Date.now() + sk, start: Date.now(), parentId, team, title, ov, close: cam ? ready : close, type: mr.mimeType || type || 'video/mp4', cam: !!cam };
    mkLast = vrec;
    const me = vrec; // le dernier morceau arrive après l'arrêt : il faut l'attendre aussi, sinon il reste sur l'appareil
    setPref('vrecPending', JSON.stringify({ key, parentId, team, title, type: vrec.type, prise: tk.n, fixed: tk.fixed, t0: vrec.t0 }));
    mr.ondataavailable = ev => { if (!ev.data || !ev.data.size) return; const k = n++; mem.push(ev.data); pend = pend.then(() => put('video', { id: key + '~' + String(k).padStart(5, '0'), part: key, blob: ev.data })).catch(() => { toast('Plus de place sur l\'appareil : vidéo arrêtée.'); vrecStop(); }); me.pend = pend; };
    stream.getVideoTracks()[0].addEventListener('ended', () => { if (vrec && vrec.mr === mr) vrecStop(); });
    { const v = vrec; mr.onstart = () => { v.t0 = Date.now() + sk; }; }
    if (cam) cam.busy(true);
    mr.start(2000); { const w = cam && cam.logic(); if (w && w.on) me.lgr = w; else if (lgCam()) { me.lg = lgDraw; lgPress(true, lgDraw, true); } } keepAwake(true); ov.classList.add('on'); showPr();
    me.fl = () => { if (flL.length < 2) return ''; const l = flL.slice().sort((a, b) => a - b), m = l.reduce((a, b) => a + b, 0) / l.length; return ' · ' + Math.round(m) + ' images/s (mini ' + Math.round(l[0]) + ', avant ' + Math.round(flRef) + ')' + (cam ? ' · direct ' + cam.level() : '') + (land ? out ? ' · redressée' : ' · paysage' : ''); };
    vrec.iv = setInterval(() => { ov.querySelector('.vtime').textContent = fmt((Date.now() - vrec.start) / 1000); }, 500);
    if (cam) cam.state();
  };
  if (opts.remote) {
    cam = camHost({ ov, pid: () => parentId, item0: parentId, stream: cur, land: () => land, setLand, info, zoom: setZoom, torch: () => setTorch(!torchOn), facing: () => facing, set: opts.set, base: opts.base || title, setTarget,
      start: x => { if (vrec) return; forced = x || null; try { ov.querySelector('.vgo').click(); } finally { forced = null; } }, stop: () => { if (vrec && vrec.ov === ov) vrecStop(); },
      flip: () => { if (!vrec) ov.querySelector('.vflip').click(); }, rotate: () => ov.querySelector('.vrot').click() });
    ov.classList.add('rmt'); keepAwake(true); ov.querySelector('.vx').textContent = 'Quitter';
  }
}
function vrecStop() {
  const v = vrec; if (!v) return; const fl = v.fl ? v.fl() : ''; vrec = null; clearInterval(v.iv); if (v.lg) lgPress(false, v.lg, true); else if (v.lgr && v.lgr.gone()) lgPress(false, null, true);
  const d = (Date.now() - v.start) / 1000;
  v.mr.onstop = async () => { await (v.pend || Promise.resolve()); v.close(); toast('Vidéo en cours de rangement…'); try { const o = await vidAssemble(v.key, v.parentId, v.team, v.title, v.type, d, v.mem, { prise: v.prise, fixed: v.fixed, t0: v.t0, fl, marks: v.marks }); v.saved = true; if (v.cam) camSay('saved', { title: 'Prise ' + (o ? o.prise : v.prise) + (o && o.cam ? ' · ' + o.cam : '') + ' · ' + v.title, d, ok: !!o }); } catch (e) { toast('Vidéo non rangée (' + ((e && e.name) || 'erreur') + ') : elle sera récupérée au prochain lancement.'); } prFly.delete(v.fly); document.querySelectorAll('.vrec').forEach(x => x.__pr && x.__pr()); };
  try { v.mr.stop(); } catch (e) { v.mr.onstop(); }
}
// iPhone / iPad : une vidéo faite de morceaux relus depuis la base de l'appareil peut devenir illisible
// (les morceaux référencent des fichiers internes). On recopie donc les octets avant de ranger la vidéo,
// on vérifie qu'elle se relit, et seulement alors on efface les morceaux.
async function solidBlob(blobs, type) {
  const bufs = []; for (const b of blobs) bufs.push(await b.arrayBuffer());
  return new Blob(bufs, { type });
}
async function vidCheck(id, size) {
  try { const v = await get('video', id); if (!v || !v.blob || v.blob.size !== size) return false; await v.blob.slice(0, 4096).arrayBuffer(); await v.blob.slice(Math.max(0, size - 4096)).arrayBuffer(); return true; } catch (e) { return false; }
}
async function vidAssemble(key, parentId, team, title, type, d, mem, x) {
  const parts = (await all('video')).filter(x => x.part === key).sort((a, b) => a.id.localeCompare(b.id));
  const t = (type || (parts[0] && parts[0].blob.type) || 'video/mp4').split(';')[0];
  const src = mem && mem.length && mem.length >= parts.length ? mem : parts.map(x => x.blob); // morceaux encore en mémoire : les plus sûrs
  if (!src.length) { try { localStorage.removeItem('vrecPending'); } catch (e) {} toast('Vidéo vide : rien n\'a été gardé.'); return; }
  let blob; try { blob = await solidBlob(src, t); } catch (e) { blob = new Blob(src, { type: t }); }
  const o = await saveVideo(blob, parentId, team, title, d, 'app ' + type + ' · ' + src.length + ' morceaux' + (src === mem ? ' (mémoire)' : '') + ((x && x.fl) || ''), x);
  if (!(await vidCheck(o.id, blob.size))) { remove('rec', o); await del('video', o.id).catch(() => {}); refreshUI(true); toast('⚠️ La vidéo n\'a pas pu être rangée correctement : les morceaux sont gardés, elle sera reconstruite au prochain lancement.'); return; }
  try { const p = JSON.parse(localStorage.getItem('vrecPending') || 'null'); if (!p || p.key === key) localStorage.removeItem('vrecPending'); } catch (e) {}
  for (const x of parts) await del('video', x.id);
  return o;
}
// ---------- Caméra télécommandée (deux appareils du même compte) ----------
// Un appareil passe en « mode caméra » (image ouverte, prêt à filmer) ; un autre appareil connecté au
// même compte voit son image (≈ 12 images/s), lance et arrête la vidéo. Canal temps réel PRIVÉ
// « cam-<compte> » (règles d'accès côté serveur : seul ce compte peut l'écouter ou y écrire).
// La vidéo reste sur l'appareil qui filme, comme d'habitude.
let camCh = null, camUsers = 0, camReady = null;
// Serveurs STUN publics : ils servent seulement à trouver le chemin direct entre les deux appareils
const RTC_ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }];
const RTC_CFG = { iceServers: RTC_ICE, iceCandidatePoolSize: 4, bundlePolicy: 'max-bundle' };
// Relais Cloudflare (TURN) : seulement quand la liaison directe ne passe pas (le navigateur essaie
// toujours le direct en premier). Accès temporaires donnés par la fonction « turn-creds », qui garde
// la clé et applique un plafond mensuel. turnInfo : état affiché dans Réglages.
let turnP = null, turnAt = 0, turnInfo = { st: '?' };
function rtcCfg() {
  const ttl = turnInfo.st === 'ok' ? 3 * 3600e3 : 10 * 60e3;
  if (!turnP || Date.now() - turnAt > ttl) {
    turnAt = Date.now();
    turnP = (sb && linked() ? sb.functions.invoke('turn-creds', { body: {} }) : Promise.reject(new Error('compte')))
      .then(async ({ data, error }) => { let d = data || {}; if (error && error.context && error.context.json) { try { d = await error.context.json(); error = null; } catch (e) {} } if (error || !d.ok) { turnInfo = { st: d.reason || 'erreur', used: d.used, cap: d.cap }; return null; } turnInfo = { st: 'ok', used: d.used, cap: d.cap }; return d.iceServers; })
      .catch(() => { turnInfo = { st: 'erreur' }; return null; });
  }
  // au plus 2,5 s d'attente : sans réponse, on part en direct seulement
  return Promise.race([turnP, new Promise(r => setTimeout(() => r(null), 2500))]).then(ice => ice && ice.length ? { ...RTC_CFG, iceServers: [...ice.map(x => ({ ...x, urls: [].concat(x.urls).filter(u => !/:53(\?|$)/.test(u)) })).filter(x => x.urls.length), ...RTC_ICE] } : RTC_CFG);
}
// Données reçues par le relais sur une liaison (ce que Cloudflare compte) : delta depuis la dernière mesure
async function relayBytes(pc, memo) {
  let add = 0, relay = false;
  try {
    const st = await pc.getStats(), byId = new Map(); st.forEach(r => byId.set(r.id, r));
    let pair = null; st.forEach(r => { if (r.type === 'transport' && r.selectedCandidatePairId) pair = byId.get(r.selectedCandidatePairId); });
    if (!pair) st.forEach(r => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
    if (pair) {
      const lc = byId.get(pair.localCandidateId) || {}, rc = byId.get(pair.remoteCandidateId) || {};
      relay = lc.candidateType === 'relay' || rc.candidateType === 'relay';
      const rx = pair.bytesReceived || 0;
      if (lc.candidateType === 'relay' && memo.rx != null && rx > memo.rx) add = rx - memo.rx;
      memo.rx = rx;
    }
  } catch (e) {}
  return { add, relay };
}
const camOn = new Map(); // évènement → Set de fonctions
function camJoin() {
  if (!sb || !linked()) return Promise.reject(new Error('compte'));
  camUsers++;
  if (camReady) return camReady;
  camReady = new Promise((res, rej) => {
    try {
      camCh = sb.channel('cam-' + user.id, { config: { private: true, broadcast: { self: false } } });
      for (const ev of ['st', 'hello', 'cmd', 'saved', 'bye', 'rtc', 'mark', 'logic']) camCh.on('broadcast', { event: ev }, ({ payload }) => { camCount(ev.length + JSON.stringify(payload || {}).length + 60); for (const f of camOn.get(ev) || []) { try { f(payload || {}); } catch (e) { console.warn(e); } } });
      let done = false;
      camCh.subscribe(st => {
        if (st === 'SUBSCRIBED' && !done) { done = true; res(camCh); }
        else if ((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') && !done) { done = true; rej(new Error(st)); }
      });
    } catch (e) { rej(e); }
  });
  camReady.catch(() => { camReady = null; if (camCh) { try { sb.removeChannel(camCh); } catch (e) {} camCh = null; } });
  return camReady;
}
function camLeave() { camUsers = Math.max(0, camUsers - 1); if (camUsers || !camCh) return; try { sb.removeChannel(camCh); } catch (e) {} camCh = null; camReady = null; }
function camListen(ev, f) { if (!camOn.has(ev)) camOn.set(ev, new Set()); camOn.get(ev).add(f); return () => camOn.get(ev).delete(f); }
// Consommation (ce mois, cet appareil) : messages et données qui passent par le serveur temps réel,
// et temps passé en direct / en aperçu. Rangée dans une note privée synchronisée (un champ par appareil)
// pour additionner tes appareils dans Réglages.
const camMonth = () => new Date().toISOString().slice(0, 7);
let camUse = (() => { try { const o = JSON.parse(pref('camUse', '') || 'null'); if (o && o.m === camMonth()) return o; } catch (e) {} return { m: camMonth(), n: 0, b: 0, ls: 0, ps: 0, rb: 0 }; })(), camUseDirty = false, camUseSync = 0;
function camCount(bytes) { if (camUse.m !== camMonth()) camUse = { m: camMonth(), n: 0, b: 0, ls: 0, ps: 0, rb: 0 }; camUse.n++; camUse.b += bytes; camUseDirty = true; }
const camUseId = () => user ? 'cu-' + user.id : null;
function camUseSave(sync) {
  if (!camUseDirty && !sync) return;
  setPref('camUse', JSON.stringify(camUse)); camUseDirty = false;
  if (!user || (!sync && Date.now() - camUseSync < 60000)) return; camUseSync = Date.now();
  const id = camUseId(); let o = pnotes.get(id);
  if (!o) { o = { id, parentId: null, type: 'camuse', team: null, _ts: {}, ver: 0, seq: 0 }; pnotes.set(id, o); }
  edit('pnote', o, { type: 'camuse', ['d_' + myDev]: { ...camUse, name: devName(), at: Date.now() } });
}
setInterval(() => camUseSave(false), 10000);
function camSay(ev, payload) { if (!camCh) return null; try { const pl = { from: myDev, ...payload }; camCount(ev.length + JSON.stringify(pl).length + 60); const r = camCh.send({ type: 'broadcast', event: ev, payload: pl }); if (r && r.catch) return r.catch(() => {}); return r; } catch (e) { return null; } }
// Côté caméra
function camHost(c) {
  rtcCfg();
  let seen = 0, stT = 0, gone = false, item = c.set ? c.item0 || null : null;
  const its = () => c.set ? itemsOf(c.set.id).map(it => ({ id: it.id, t: itemTitle(it) })) : null;
  // Prise suivante, d'accord avec les autres caméras ouvertes : si l'une filme déjà le même set (ou la même
  // note), c'est la même prise ; sinon, un numéro après tout ce que chacune connaît.
  const peers = new Map();
  const next = () => {
    const sc = prScope(c.pid()); let n = prNext(sc), run = 0;
    for (const { p, at } of peers.values()) { if (p.ps !== sc || Date.now() - at > 9000) continue; if (p.rec && p.pr) run = Math.max(run, p.pr); else if (p.pn > n) n = p.pn; }
    return run ? { n: run, fixed: true } : { n, fixed: false };
  };
  const state = () => camSay('st', { ps: prScope(c.pid()), pn: prNext(prScope(c.pid())), pr: vrec && vrec.ov === c.ov ? vrec.prise : 0, i: c.info ? c.info() : null, land: c.land ? c.land() : false, cd: 1, lgc: lgCam() ? 1 : 0, lgn: lgCam() && lgNew() ? 1 : 0, lg: vrec && vrec.ov === c.ov && vrec.lg ? 1 : 0, name: camName() || devName(), pos: camName(), dev: devName(), title: c.ov.querySelector('.vtitle').textContent, rec: !!(vrec && vrec.ov === c.ov), t0: vrec && vrec.ov === c.ov ? vrec.start : 0, now: Date.now(), set: c.set ? { id: c.set.id, name: clean(c.set.name || '') || 'Set', its: its(), item } : null });
  // Image en direct : uniquement en vidéo pair à pair (WebRTC, ≈ 30 images/s, 360p). Aucune image ne passe
  // par le serveur : le canal ne sert qu'à se présenter, à l'état (prêt / filme) et aux ordres de secours.
  const pcs = new Map(); // id de la télécommande → RTCPeerConnection
  const live = new Map(); // télécommande → dernière nouvelle { at, live }
  const vtrack = () => { const st = c.stream(); return st && st.getVideoTracks ? st.getVideoTracks()[0] : null; };
  // Par le relais (réseau mobile) : débit plus bas et image un peu moins fine plutôt que des images figées.
  // 'maintain-framerate' : en cas de réseau faible, le navigateur baisse la netteté pour garder l'image fluide.
  // Pendant une prise, la vidéo enregistrée passe avant l'image en direct : niveau 1 dès le départ, puis
  // 2 et 3 si l'appareil peine. Hors prise : qualité normale (niveau 0).
  let lvl = 0, lvlTop = 0;
  const LV = [[1, 1, 30], [1, 0.75, 24], [1.35, 0.45, 15], [1.8, 0.25, 10]];
  const setLvl = n => { if (n === lvl) return; lvl = n; lvlTop = Math.max(lvlTop, n); for (const pc of pcs.values()) for (const snd of pc.getSenders()) if (snd.track && snd.track.kind === 'video') tune(snd, pc.__rel); };
  const tune = async (snd, relay) => { try { const p = snd.getParameters(); p.encodings = p.encodings && p.encodings.length ? p.encodings : [{}]; Object.assign(p.encodings[0], { maxBitrate: Math.round((relay ? 600000 : 1100000) * LV[lvl][1]), maxFramerate: Math.min(relay ? 25 : 30, LV[lvl][2]), scaleResolutionDownBy: (() => { let h = 720; try { const st = snd.track.getSettings(); h = Math.min(st.width || 1280, st.height || 720); } catch (e) {} return Math.max(1, h / (relay ? 288 : 360) * LV[lvl][0]); })(), priority: 'high', networkPriority: 'high' }); p.degradationPreference = 'maintain-framerate'; await snd.setParameters(p); } catch (e) {} };
  const pcEnd = rid => { const pc = pcs.get(rid); if (pc) { try { pc.close(); } catch (e) {} pcs.delete(rid); } };
  async function pcStart(rid) {
    pcEnd(rid); const tr = vtrack(); if (!tr || !window.RTCPeerConnection) return;
    const cfg = await rtcCfg(); if (gone || !vtrack()) return;
    const pc = new RTCPeerConnection(cfg); pcs.set(rid, pc); pc.__m = {};
    pc.onicecandidate = e => { if (e.candidate) camSay('rtc', { to: rid, t: 'ice', c: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState) && pcs.get(rid) === pc) pcEnd(rid); };
    // ordres Filmer / Arrêter par la liaison directe (plus rapide que le serveur)
    const dc = pc.__dc = pc.createDataChannel('ctl', { ordered: true }); dc.onmessage = e => { try { onCmd(JSON.parse(e.data)); } catch (x) {} };
    const snd = pc.addTrack(tr, c.stream()); await tune(snd);
    const off = await pc.createOffer(); await pc.setLocalDescription(off);
    camSay('rtc', { to: rid, t: 'offer', sdp: pc.localDescription.sdp });
  }
  const offs = [
    camListen('st', p => { if (p.from && p.from !== myDev) peers.set(p.from, { p, at: Date.now() }); }),
    camListen('bye', p => { peers.delete(p.from); }),
    camListen('mark', p => { const v = vrec || mkLast; if (v && p.m && p.ps === prScope(v.parentId) && p.pr === v.prise) markPut(p.m); }),
    camListen('hello', p => { const first = Date.now() - seen > 12000; seen = Date.now(); if (p.from) live.set(p.from, { at: Date.now(), live: !!p.live, lg: !!p.lg }); if (first) state(); }),
    camListen('rtc', async p => {
      if (p.to !== myDev || gone) return;
      try {
        if (p.t === 'want') await pcStart(p.from);
        else if (p.t === 'answer') { const pc = pcs.get(p.from); if (pc && pc.signalingState === 'have-local-offer') await pc.setRemoteDescription({ type: 'answer', sdp: p.sdp }); }
        else if (p.t === 'ice') { const pc = pcs.get(p.from); if (pc && p.c) await pc.addIceCandidate(p.c).catch(() => {}); }
        else if (p.t === 'bye') { pcEnd(p.from); live.delete(p.from); }
      } catch (e) { console.warn('caméra en direct', e); }
    }),
    camListen('cmd', p => { if (p.to === myDev) onCmd(p); })
  ];
  // Compte à rebours demandé par la télécommande : chaque caméra démarre d'elle-même à l'heure convenue
  // (heure de cet appareil), donc toutes ensemble même si un ordre arrive un peu plus tard.
  let hold = 0;
  const unhold = () => { clearInterval(hold); hold = 0; const e = c.ov.querySelector('.vcount'); if (e) e.remove(); };
  const startAt = (at, x) => {
    unhold(); if (at - Date.now() < 80) { c.start(x); return; }
    const e = document.createElement('div'); e.className = 'vcount'; c.ov.append(e);
    const tick = () => { const ms = at - Date.now(); if (ms <= 0) { unhold(); c.start(x); state(); return; } const t = String(Math.ceil(ms / 1000)); if (e.textContent !== t) e.textContent = t; };
    tick(); hold = setInterval(tick, 20);
  };
  c.ov.querySelector('.vgo').addEventListener('click', unhold, true); // lancé à la main pendant le compte à rebours
  function onCmd(p) {
      seen = Date.now();
      if (p.c === 'mark') { // heure de la télécommande → heure de cette caméra → horloge de la prise
        const v = vrec || mkLast, m = p.m || {}; if (v) markPut({ ...m, t: Number.isFinite(p.sk) ? m.t - p.sk + v.sk : m.t }); return;
      }
      if (p.c === 'start') {
        if (c.set && p.item) { const it = items.get(p.item); if (it && !it.deleted) { item = it.id; c.setTarget(it.id, it.team, (itemRecTitles({ set: c.set, it })[1] || itemTitle(it)) + ' – ' + dShort(todayISO())); } }
        else if (c.set && !p.item && !item) { const first = itemsOf(c.set.id)[0]; if (first) { item = first.id; c.setTarget(first.id, first.team, (itemRecTitles({ set: c.set, it: first })[1] || itemTitle(first)) + ' – ' + dShort(todayISO())); } }
        const x = p.pr > 0 ? { n: Math.min(999, Math.round(p.pr)), sk: p.sk } : null, left = p.at ? p.at - Date.now() : 0;
        if (p.cd) startAt(Date.now() + (left > 0 && left <= p.cd + 500 ? left : p.at ? 0 : p.cd), x); else { unhold(); c.start(x); }
      } else if (p.c === 'stop') { unhold(); c.stop(); }
      else if (p.c === 'flip') c.flip();
      else if (p.c === 'land') c.setLand(!c.land());
      else if (p.c === 'rot') c.rotate();
      else if (p.c === 'zoom' && c.zoom) { c.zoom(p.v); return; }
      else if (p.c === 'torch' && c.torch) c.torch();
      else if (p.c === 'name') { setPref('camName', camClean(p.v)); if (c.ov.__pr) c.ov.__pr(); }
      setTimeout(state, 250);
  }
  camJoin().then(() => { state(); toast('📡 Mode caméra : pilote-le depuis ton autre appareil (même compte).'); }).catch(() => toast('Télécommande indisponible (connexion) : tu peux quand même filmer ici.'));
  stT = setInterval(state, 3000);
  // vumètre et état de la caméra par la liaison directe, 4 fois par seconde (gratuit, ne passe pas par le serveur)
  const inT = setInterval(() => { const open = [...pcs.values()].filter(pc => pc.__dc && pc.__dc.readyState === 'open'); if (!open.length || !c.info) return; const m = JSON.stringify({ t: 'i', i: c.info() }); for (const pc of open) try { pc.__dc.send(m); } catch (e) {} }, 250);
  let cpuN = 0;
  const rbT = setInterval(async () => { for (const pc of pcs.values()) { const { add, relay } = await relayBytes(pc, pc.__m); if (pc.__rel !== relay) { pc.__rel = relay; for (const snd of pc.getSenders()) if (snd.track && snd.track.kind === 'video') tune(snd, relay); } if (add) { camUse.rb = (camUse.rb || 0) + add; camUseDirty = true; }
    // le navigateur signale lui-même qu'il manque de puissance pour encoder
    if (lvl) try { (await pc.getStats()).forEach(r => { if (r.type === 'outbound-rtp' && r.kind === 'video') { if (r.qualityLimitationReason === 'cpu' && lvl) { if (++cpuN >= 2) { cpuN = 0; if (lvl < 3) setLvl(lvl + 1); } } else cpuN = 0; } }); } catch (e) {} } }, 2000);
  // badge sur l'image : indique que l'appareil est pilotable
  const bd = document.createElement('span'); bd.className = 'vrmb'; bd.textContent = '📡 Télécommande'; c.ov.querySelector('.vtop').append(bd);
  // Une télécommande ouverte commande Logic ? gone() : elle s'est fermée pendant la prise et plus aucune caméra ne filme
  const watch = () => [...live.values()].filter(x => Date.now() - x.at < 12000);
  const logic = () => ({ on: watch().some(x => x.lg || lgCam()), gone: () => !watch().length && ![...peers.values()].some(x => x.p.rec && Date.now() - x.at < 9000) });
  return { state, next, logic, level: () => lvlTop, lighter() { if (lvl && lvl < 3) setLvl(lvl + 1); }, busy(on) { if (on) lvlTop = 0; cpuN = 0; setLvl(on ? 1 : 0); },
    retrack() { const tr = vtrack(); if (!tr) return; for (const pc of pcs.values()) for (const snd of pc.getSenders()) if (snd.track && snd.track.kind === 'video') snd.replaceTrack(tr).then(() => tune(snd, pc.__rel)).catch(() => {}); },
    end() { gone = true; unhold(); camUseSave(true); clearInterval(stT); clearInterval(rbT); clearInterval(inT); offs.forEach(f => f()); for (const k of [...pcs.keys()]) pcEnd(k); camSay('bye', {}); setTimeout(camLeave, 300); } };
}
// ---------- Logic Pro (iPad) ----------
// Une page web n'a pas le droit de faire du MIDI par le Wi-Fi : la mini-app Android « Sets & Notes MIDI »
// (dossier android/) le fait. On lui parle à l'intérieur du téléphone (127.0.0.1). Depuis un autre appareil du
// même compte, l'ordre passe par ce téléphone, app ouverte (« relais », canal privé des caméras).
const LG_URL = 'http://127.0.0.1:47816', LG_APK = 'https://github.com/Billy-Leusky/Notes/releases/download/midi-android/SetsNotesMIDI.apk';
const isAndroid = () => /Android/i.test(navigator.userAgent);
const lgMine = () => pref('lgLocal', '') === '1', lgOn = () => pref('lgOn', '') === '1',
  lgCam = () => pref('lgCam', '') === '1', lgNew = () => pref('lgNew', '') === '1'; // vidéo normale ; nouvelle piste à chaque prise
let lgRec = false, lgBusy = Promise.resolve(), lgJoined = null;
// Demande à la mini-app de ce téléphone. ms long la première fois : Chrome peut demander l'autorisation.
async function lgAsk(path, post, ms = 2500) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await (await fetch(LG_URL + path, { method: post ? 'POST' : 'GET', cache: 'no-store', signal: c.signal })).json(); }
  catch (e) { return null; } finally { clearTimeout(t); }
}
// Chrome a-t-il reçu un « Bloquer » ? (le nom de l'autorisation a changé selon les versions)
async function lgDenied() {
  for (const name of ['loopback-network', 'local-network-access']) { try { if ((await navigator.permissions.query({ name })).state === 'denied') return true; } catch (e) {} }
  return false;
}
// Même question à l'Android relais ; null si personne ne répond
function lgFar(q, more, ms = 3000) {
  if (!sb || !linked()) return Promise.resolve(null);
  return camJoin().then(() => new Promise(res => {
    const id = uid(), done = r => { off(); clearTimeout(t); camLeave(); res(r); };
    const off = camListen('logic', p => { if (p.re === id) done(p.r || null); }), t = setTimeout(() => done(null), ms);
    camSay('logic', { q, id, ...more });
  })).catch(() => { camUsers = Math.max(0, camUsers - 1); return null; });
}
const lgState = ms => lgMine() ? lgAsk('/etat', false, ms) : lgFar('etat');
const lgSend = m => { const id = uid(); return lgMine() ? lgAsk('/envoi?m=' + m + '&id=' + id, true) : lgFar('envoi', { m }); };
const lgWhy = r => !r ? (lgMine() ? 'ouvre la mini-app « Sets & Notes MIDI ».' : 'le téléphone Android ne répond pas (app ouverte, écran allumé ?).') : 'l\'iPad n\'est pas relié (coche « Sets & Notes » dans RTP-MIDI).';
// Départ et arrêt, l'un après l'autre. Si Logic tourne peut-être encore, on l'arrête d'abord : « Enregistrer »
// appuyé deux fois l'arrêterait au lieu de le lancer.
// Nouvelle piste : la mini-app n'a que trois signaux, « Lecture » (play) sert donc à « nouvelle piste ».
const lgStopKey = () => { const s = pref('lgStop', 'stop'); return s === 'play' && lgNew() ? 'stop' : s; };
function lgPress(go, note, on = lgOn(), nw = lgNew()) {
  if (!on) return;
  const stop = nw && pref('lgStop', 'stop') === 'play' ? 'stop' : lgStopKey();
  lgBusy = lgBusy.then(async () => {
    if (go && lgRec && stop === 'stop') { await lgSend('stop'); await new Promise(r => setTimeout(r, 350)); }
    if (go && nw) { const p = await lgSend('play'); if (p && p.ok) await new Promise(r => setTimeout(r, 700)); } // le temps que Logic crée la piste
    const r = await lgSend(go ? 'rec' : stop), ok = !!(r && r.ok);
    if (ok) lgRec = go;
    if (note) note(ok ? (go ? 'on' : 'off') : 'ko');
    if (!ok) { toast('⚠️ Logic n\'a pas reçu « ' + (go ? 'départ' : 'arrêt') + ' » : ' + lgWhy(r)); haptic(); }
  }).catch(() => {});
}
// Ce téléphone répond aux autres appareils du compte
function lgRelay() {
  if (lgJoined && (!lgMine() || !user || lgJoined.u !== user.id)) { lgJoined(); lgJoined = null; }
  if (!lgMine() || !sb || !linked()) return;
  if (lgJoined) return;
  const off = camListen('logic', async p => {
    if (!p.q || !p.id) return;
    const r = p.q === 'etat' ? await lgAsk('/etat') : p.q === 'envoi' && /^(rec|stop|play)$/.test(p.m) ? await lgAsk('/envoi?m=' + p.m + '&id=' + encodeURIComponent(p.id), true) : null;
    if (r) camSay('logic', { re: p.id, r: { ...r, tel: devName() } });
  });
  lgJoined = () => { off(); camLeave(); };
  lgJoined.u = user.id;
  camJoin().catch(() => { off(); camUsers = Math.max(0, camUsers - 1); lgJoined = null; setTimeout(lgRelay, 20000); });
}
function logicSheet() {
  const and = isAndroid();
  const sh = sheet(`<p>Logic Pro (iPad)</p><div class="mlno lgst"><b>Recherche…</b><small></small></div>`
    + (and ? '<button class="ok lgpair">Relier ce téléphone</button>' : '')
    + '<label class="rhauto"><input type="checkbox" class="lgon"' + (lgOn() ? ' checked' : '') + '> Lancer Logic quand je filme avec la télécommande</label>'
    + '<label class="rhauto"><input type="checkbox" class="lgcam"' + (lgCam() ? ' checked' : '') + '> Lancer Logic quand je filme une vidéo normale sur cet appareil</label>'
    + '<label class="rhauto"><input type="checkbox" class="lgnew"' + (lgNew() ? ' checked' : '') + '> Nouvelle piste à chaque prise</label>'
    + `<details class="hdet lgnewh hidden"><summary>Préparer « Nouvelle piste » dans Logic (une seule fois)</summary><ol class="mhelp">
      <li>Dans Logic, touche ta piste audio pour la sélectionner.</li>
      <li>⋯ › Learn MIDI. Dans cette fenêtre, ⋯ › <b>Create Assignment to Keyboard Shortcut</b>.</li>
      <li>Cherche « track » (ou « piste ») et choisis le raccourci qui <b>duplique la piste</b>, sans son contenu. À défaut, celui qui crée une nouvelle piste.</li>
      <li>Touche <b>« ＋ Piste »</b> ci-dessous, puis Stop Learning.</li>
      <li>Vérifie : « ＋ Piste » doit ajouter une piste vide, sans ouvrir de fenêtre. Sinon, essaie un autre raccourci.</li>
      <li>Si tu avais associé « Lecture » à autre chose dans Logic, supprime cette association : c'est le même signal.</li></ol></details>`
    + '<small>Tester (et associer dans Logic)</small><div class="mrow lgtest"><button type="button" data-lg="rec">● Départ</button><button type="button" data-lg="stop">■ Arrêt</button><button type="button" data-lg="play">▶ Lecture</button></div>'
    + '<small>Pour arrêter, envoyer</small><div class="seg lgseg"><button data-ls="stop">Arrêt</button><button data-ls="play">Lecture</button><button data-ls="rec">Départ</button></div>'
    + `<details class="hdet"${pref('lgLocal', '') || lgOn() ? '' : ' open'}><summary>Installer et relier (une seule fois)</summary><ol class="mhelp">
      <li>${and ? `<a href="${LG_APK}">Télécharge la mini-app</a>, ouvre le fichier et accepte l'installation (Android prévient parce qu'elle ne vient pas du Play Store).` : 'Sur un téléphone Android connecté au même compte, ouvre cette même page pour installer la mini-app « Sets & Notes MIDI ».'}</li>
      <li>Téléphone et iPad sur le même Wi-Fi, <b>sans VPN</b>. Ouvre la mini-app et ferme TouchDAW.</li>
      <li>Sur l'iPad, dans RTP-MIDI, coche <b>« Sets & Notes »</b>.</li>
      <li>${and ? 'Reviens ici et touche <b>« Relier ce téléphone »</b>. Si le navigateur demande l\'accès au réseau local ou aux applis de l\'appareil, accepte.' : 'Sur le téléphone Android, touche <b>« Relier ce téléphone »</b>.'}</li>
      <li>Dans Logic : ⋯ › Learn MIDI. Dans cette fenêtre, ⋯ : désactive « Ignore MIDI Notes While Learning ». Puis Start Learning, touche Enregistrer dans Logic, et <b>« Départ »</b> ici. Refais-le avec Stop et <b>« Arrêt »</b>.</li>
      <li>Avant de filmer, prépare Logic : projet ouvert, pistes armées.</li></ol></details>
      <small class="rqh">${and ? 'Tu peux aussi filmer depuis un autre appareil : garde alors l\'app ouverte sur ce téléphone, écran allumé.' : 'L\'ordre passe par le téléphone Android : garde l\'app ouverte dessus, écran allumé.'} L'app sait que le signal est parti, pas que Logic enregistre : jette un œil à l'iPad au début de chaque prise.</small><button class="cancel">Fermer</button>`);
  sh.classList.add('lgsh');
  const box = sh.querySelector('.lgst'); let busy = false;
  const say = (ok, t, s) => { box.className = (ok ? 'mlok' : 'mlno') + ' lgst'; html(box, `<b>${t}</b><small>${s}</small>`); };
  const draw = r => {
    const link = !!(r && r.ipad && r.ipad.length), via = r && r.tel ? 'Par ' + esc(r.tel) + '. ' : '';
    if (link) say(true, '✓ iPad relié : ' + esc(r.ipad.join(', ')), via + 'Prêt.');
    else if (r && r.ipad) say(false, 'Mini-app trouvée, iPad non relié', via + (r.vpn ? '<b>Un VPN est actif sur le téléphone : coupe-le.</b>' : 'Sur l\'iPad, coche « Sets & Notes » dans RTP-MIDI.'));
    else if (lgMine()) say(false, 'Mini-app fermée', '<a href="intent://ouvrir#Intent;scheme=setsmidi;package=app.setsnotes.midi;end">Ouvrir la mini-app</a>, puis reviens ici.');
    else say(false, 'Pas encore relié', and ? 'Installe la mini-app, puis touche « Relier ce téléphone ».' : 'Aucun téléphone Android ne répond pour l\'instant.');
    const pb = sh.querySelector('.lgpair'); if (pb) pb.classList.toggle('hidden', lgMine() && !!r);
    sh.querySelectorAll('[data-lg]').forEach(b => { b.disabled = !link; });
  };
  const look = async () => { if (busy) return; busy = true; try { const r = await lgState(); if (sh.isConnected) draw(r); } finally { busy = false; } };
  const seg = () => {
    sh.querySelectorAll('[data-ls]').forEach(b => { b.classList.toggle('on', b.dataset.ls === lgStopKey()); if (b.dataset.ls === 'play') b.classList.toggle('hidden', lgNew()); });
    sh.querySelector('[data-lg=play]').textContent = lgNew() ? '＋ Piste' : '▶ Lecture'; sh.querySelector('.lgnewh').classList.toggle('hidden', !lgNew());
  };
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ls) { setPref('lgStop', b.dataset.ls); seg(); haptic(); return; }
    if (b.dataset.lg) { haptic(); const r = await lgSend(b.dataset.lg); toast(r && r.ok ? 'Signal envoyé : regarde si Logic réagit.' : '⚠️ Pas envoyé : ' + lgWhy(r)); look(); return; }
    if (b.classList.contains('lgpair')) {
      b.disabled = true; const r = await lgAsk('/etat', false, 45000); b.disabled = false;
      if (!r || !r.ok) {
        const no = await lgDenied();
        toast(no ? 'Le navigateur bloque l\'accès à la mini-app.' : 'Mini-app introuvable : ouvre « Sets & Notes MIDI » sur ce téléphone, puis réessaie.');
        if (no) say(false, 'Accès bloqué par le navigateur', 'Dans Chrome, ouvre ce site, touche l\'icône à gauche de l\'adresse › Autorisations, autorise les applis de l\'appareil (ou le réseau local), puis réessaie.');
        return;
      }
      if (!lgMine()) { setPref('lgLocal', '1'); setPref('lgOn', '1'); sh.querySelector('.lgon').checked = true; lgRelay(); }
      haptic(); toast('Téléphone relié à la mini-app'); draw(r);
    }
  });
  sh.querySelector('.lgon').onchange = e => { setPref('lgOn', e.target.checked ? '1' : ''); haptic(); };
  sh.querySelector('.lgcam').onchange = e => { setPref('lgCam', e.target.checked ? '1' : ''); haptic(); };
  sh.querySelector('.lgnew').onchange = e => { setPref('lgNew', e.target.checked ? '1' : ''); if (e.target.checked) sh.querySelector('.lgnewh').open = true; seg(); haptic(); };
  seg(); if (and && !lgMine()) draw(null); else look();
  const t = setInterval(() => { if (!sh.isConnected) { clearInterval(t); return; } if (!document.hidden && !(and && !lgMine())) look(); }, 4000);
}
// Côté télécommande
function camRemote(ctx) {
  rtcCfg();
  ctx = ctx || {};
  const cams = new Map(); // devId → { st, img, at }
  const sh = sheet('<p>🎮 Télécommande caméra</p><button class="ok camall hidden">● Tout filmer</button><button type="button" class="camlg"></button><div class="cammk mkbar hidden"></div><div class="camlist"><p class="empty-st camwait">Recherche des caméras…<br><small>Sur l\'autre appareil (connecté au même compte), choisis « 📡 Mode caméra télécommandée » au moment de filmer.</small></p></div><small class="calsum camtip">Touche une image pour l\'agrandir et régler la caméra.</small><button class="alt cammin">↘︎ Réduire (suivre le chant en filmant)</button><button class="cancel">Fermer</button><div class="cammbar"><span>🎮 Caméra</span><button class="cambig" title="Agrandir" aria-label="Agrandir">⤢</button><button class="camx" title="Fermer" aria-label="Fermer">✕</button></div>');
  sh.classList.add('camsh');
  // Réduite : petite fenêtre (image + Filmer / Arrêter) dans un coin, déplaçable ; le reste de l'app
  // (mode scène, note, set) reste utilisable dessous. Le choix est retenu pour la prochaine fois.
  const pane = sh.firstElementChild;
  const mini = on => {
    sh.classList.toggle('floatmini', on); setPref('camMini', on ? '1' : ''); haptic();
    if (!on) pane.style.left = pane.style.top = pane.style.right = pane.style.bottom = ''; else placeMini();
  };
  sh.querySelector('.cammin').onclick = () => mini(true);
  sh.querySelector('.cambig').onclick = () => mini(false);
  sh.querySelector('.camx').onclick = () => sh.remove();
  let dragged = 0;
  pane.addEventListener('pointerdown', e => {
    if (!sh.classList.contains('floatmini') || e.target.closest('select')) return;
    const r = pane.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, dx = x0 - r.left, dy = y0 - r.top; let moving = false;
    const mv = ev => {
      if (!moving && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; // petit appui = bouton
      moving = true; ev.preventDefault();
      pane.style.right = pane.style.bottom = 'auto'; pane.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, ev.clientX - dx)) + 'px'; pane.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, ev.clientY - dy)) + 'px';
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (moving) { dragged = Date.now(); try { setPref('camMiniPos', JSON.stringify([pane.style.left, pane.style.top])); } catch (x) {} } };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  // après un glissement, le « clic » de fin n'actionne pas le bouton sous le doigt
  pane.addEventListener('click', e => { if (Date.now() - dragged < 150) { e.stopPropagation(); e.preventDefault(); } }, true);
  // dernière position retenue
  const placeMini = () => { try { const p = JSON.parse(pref('camMiniPos', 'null')); if (p && sh.classList.contains('floatmini')) { pane.style.right = pane.style.bottom = 'auto'; pane.style.left = Math.min(parseFloat(p[0]), innerWidth - 120) + 'px'; pane.style.top = Math.min(parseFloat(p[1]), innerHeight - 120) + 'px'; } } catch (x) {} };
  if (pref('camMini', '') && (ctx.set || (topNav() && ['stage', 'set'].includes(topNav().v)) || $('#editor:not(.hidden)'))) { sh.classList.add('floatmini'); placeMini(); }
  const list = sh.querySelector('.camlist');
  const pick = {}; // devId → chant choisi (sets)
  // Logic Pro (iPad) : démarre avec la première caméra, s'arrête avec la dernière
  // Activé ici, ou par le bouton 🎹 d'une des caméras
  const lgWant = () => lgOn() || [...cams.values()].some(c => c.st && c.st.lgc), lgGo = go => lgPress(go, lgDraw, lgWant(), lgNew() || [...cams.values()].some(c => c.st && c.st.lgn));
  const lgB = sh.querySelector('.camlg'); let lgS = lgRec ? 'on' : '?', lgW = lgOn();
  const lgDraw = s => { if (s) lgS = s; const k = lgWant() ? lgS : 'no'; lgB.className = 'camlg s-' + k; lgB.textContent = { no: '🎹 Lancer Logic aussi · toucher pour activer', on: '🎹 Départ envoyé à Logic · toucher pour l\'arrêter', off: '🎹 Logic prêt', ko: '⚠️ Logic non relié · toucher pour voir', '?': '🎹 Logic : vérification…' }[k]; };
  const lgLook = async () => { if (!lgWant()) { lgDraw(); return; } const r = await lgState(); if (sh.isConnected && !lgRec) lgDraw(r && r.ipad && r.ipad.length ? 'off' : 'ko'); };
  const filmed = c => !!(c.st && c.st.rec && !c.st.lg); // lg : cette caméra a lancé Logic elle-même, sans télécommande
  const filming = () => [...cams.values()].some(filmed);
  // Vidéo lancée ou arrêtée à la main sur l'appareil qui filme : Logic suit. Après un ordre d'ici, on laisse
  // 4 s à la caméra pour confirmer avant de comparer.
  const lgCmd = (c, r) => { c.lr = r; c.lrAt = Date.now(); };
  const lgWatch = () => { for (const c of cams.values()) {
    if (!c.st) continue; const r = filmed(c);
    if (c.lr === undefined) { c.lr = r; continue; }
    if (r === c.lr || Date.now() - (c.lrAt || 0) < 4000) continue;
    c.lr = r; if (r ? ![...cams.values()].some(x => x !== c && filmed(x)) : !filming()) lgGo(r);
  } };
  lgB.onclick = () => { haptic(); if (!lgWant()) { setPref('lgOn', '1'); lgDraw('?'); lgLook().then(() => { if (lgS === 'ko' && sh.isConnected) logicSheet(); }); } else if (lgS === 'on') lgGo(false); else logicSheet(); };
  lgDraw(); lgLook(); const lgT = setInterval(lgLook, 15000);
  let cdown = null; // compte à rebours en cours : { at, n, to: [{ dev, c, item }], iv }
  // Mosaïque dès 2 caméras ; toucher une image l'agrandit (avec tous ses réglages), toucher de nouveau la réduit
  let big = null, mosN = 0;
  const mosaic = () => {
    const n = cams.size, on = n > 1; if (big && !cams.has(big)) big = null;
    sh.classList.toggle('mos', on); sh.classList.toggle('mosbig', on && !!big);
    for (const el of list.querySelectorAll('.camc')) el.classList.toggle('big', on && el.dataset.dev === big);
    if (n !== mosN) { mosN = n; list.style.setProperty('--mc', n > 4 ? 3 : 2); list.style.setProperty('--ml', n < 5 ? n : Math.min(4, Math.ceil(n / 2))); if (sh.classList.contains('floatmini') && pane.style.left) { const r = pane.getBoundingClientRect(); pane.style.left = Math.max(4, Math.min(r.left, innerWidth - r.width - 4)) + 'px'; pane.style.top = Math.max(4, Math.min(r.top, innerHeight - r.height - 4)) + 'px'; } }
  };
  const stageItem = setId => { const t = topNav(); if (t && t.v === 'stage' && t.id === setId) { const it = itemsOf(setId)[t.i || 0]; return it && it.id; } return null; };
  // Numéro de la prochaine prise : celui de la prise en cours si une caméra filme déjà la même chose,
  // sinon le suivant de tout ce que connaissent les caméras et cet appareil.
  const takeNo = scs => {
    let n = 0, run = 0; scs = scs || new Set([...cams.values()].map(c => c.st && c.st.ps).filter(Boolean));
    for (const c of cams.values()) { const st = c.st; if (!st || !scs.has(st.ps)) continue; if (st.rec && st.pr) run = Math.max(run, st.pr); n = Math.max(n, st.pn || 0); }
    for (const sc of scs) n = Math.max(n, prNext(sc));
    return run || n;
  };
  const startMsg = (c, n, item) => ({ c: 'start', item, pr: n || undefined, sk: c.skm != null ? Math.round(c.skm + clockOff) : undefined });
  const began = (c, n) => { lgCmd(c, true); c.st = { ...c.st, rec: true, lg: 0, pr: n, t0: Date.now() - (c.skew || 0) }; for (const x of cams.values()) if (x.st && x.st.ps === c.st.ps) x.st.pn = Math.max(x.st.pn || 0, n + 1); };
  const draw = () => {
    for (const [k, c] of cams) if (Date.now() - c.at > 9000 && !c.live) { rtcEnd(k); cams.delete(k); }
    lgWatch(); { const w = lgWant(); if (w !== lgW) { lgW = w; lgDraw(); if (w) lgLook(); } }
    { const all = sh.querySelector('.camall'), anyRec = [...cams.values()].some(c => c.st && c.st.rec); all.classList.toggle('hidden', cams.size < 2); sh.querySelector('.cammk').classList.toggle('hidden', !anyRec && !sh.querySelector('.cammk.ask')); const left = cdown ? Math.max(1, Math.ceil((cdown.at - Date.now()) / 1000)) : 0; all.textContent = cdown ? left + '…  Toucher pour annuler' : anyRec ? '■ Tout arrêter (' + cams.size + ' caméras)' : '● Tout filmer' + (takeNo() ? ' · Prise ' + takeNo() : '') + ' (' + cams.size + ' caméras)'; for (const im of list.querySelectorAll('.camimg')) { const t = cdown && cdown.to.some(x => x.dev === im.parentNode.dataset.dev) ? String(left) : ''; if ((im.dataset.cd || '') !== t) { if (t) im.dataset.cd = t; else delete im.dataset.cd; } } all.className = (anyRec || cdown ? 'danger' : 'ok') + ' camall' + (cams.size < 2 ? ' hidden' : ''); }
    // trou réseau qui dure : on refait la liaison
    for (const c of cams.values()) if (c.live && c.blip && Date.now() - c.blip > 8000) { c.live = false; c.blip = 0; c.asked = Date.now() - 7000; }
    if (!cams.size) { mosaic(); if (!list.querySelector('.camwait')) list.innerHTML = '<p class="empty-st camwait">Aucune caméra pour l\'instant.<br><small>Sur l\'autre appareil (connecté au même compte), choisis « 📡 Mode caméra télécommandée » au moment de filmer.</small></p>'; return; }
    list.querySelector('.camwait') && list.querySelector('.camwait').remove();
    for (const el of list.querySelectorAll('.camc')) if (!cams.has(el.dataset.dev)) el.remove();
    for (const [dev, c] of cams) {
      let el = list.querySelector(`.camc[data-dev="${CSS.escape(dev)}"]`);
      if (!el) { el = document.createElement('div'); el.className = 'camc'; el.dataset.dev = dev; el.innerHTML = '<div class="camimg"><span class="camwt"></span><video class="camlive" muted autoplay playsinline></video><span class="camtm"></span><span class="camq"></span><span class="camvu"><i></i></span><span class="caminfo"></span><span class="cammos">⊞ Mosaïque</span></div><button type="button" class="campos"></button><b class="camn"></b><small class="camt"></small><small class="camhint"></small><small class="camwarn"></small><div class="camtools hidden"><span class="camzv">1×</span><input type="range" class="camzr" aria-label="Zoom"><button type="button" class="alt camtorch hidden" aria-label="Lampe">🔦</button></div><select class="fld camit hidden" aria-label="Chant à filmer"></select><div class="cambt"><button type="button" class="camgo"></button><button type="button" class="alt camland" aria-label="Paysage">▭</button><button type="button" class="alt camrot hidden" aria-label="Retourner l\'image" title="Image à l\'envers ? Retourner">↻</button><button type="button" class="alt camflip" aria-label="Changer de caméra">⟲</button></div>'; list.append(el);
        // la vignette prend la forme de l'image reçue (largeur ou hauteur)
        const vv = el.querySelector('video'); vv.addEventListener('resize', () => { if (vv.videoWidth && vv.videoHeight) el.querySelector('.camimg').style.aspectRatio = Math.max(9 / 16, Math.min(16 / 9, vv.videoWidth / vv.videoHeight)); }); }
      const st = c.st || {};
      el.classList.toggle('live', !!c.live);
      el.querySelector('.camq').textContent = c.live ? (c.blip || c.frozen ? 'RÉSEAU FAIBLE…' : (c.relay ? 'EN DIRECT · RELAIS' : 'EN DIRECT') + (c.rtcLag != null ? ' · ' + Math.round(c.rtcLag) + ' ms' : '')) : 'connexion…';
      el.classList.toggle('relay', !!(c.live && c.relay));
      el.querySelector('.camwt').textContent = c.live ? '' : c.tries ? 'Pas de liaison pour l\'instant' : 'Connexion à la caméra…';
      if (c.stream && el.querySelector('video').srcObject !== c.stream) { const v = el.querySelector('video'); v.srcObject = c.stream; v.play().catch(() => {}); }
      if (!c.pc && !c.asked && window.RTCPeerConnection) { c.asked = Date.now(); camSay('rtc', { to: dev, t: 'want' }); }
      // pas (encore) de liaison directe : on réessaie (vite au début, puis toutes les 20 s) tant que la télécommande est ouverte
      else if (!c.live && c.asked && Date.now() - c.asked > ((c.tries || 0) < 2 ? 12000 : 20000) && !(c.pc && c.pc.iceConnectionState === 'checking' && Date.now() - c.asked < 30000) && window.RTCPeerConnection) { c.tries = (c.tries || 0) + 1; camUse.dg = { at: Date.now(), s: Math.round((Date.now() - c.asked) / 1000), sig: c.pc ? c.pc.signalingState : '', cam: (c.st || {}).name || '', ice: c.pc ? c.pc.iceConnectionState : 'aucune offre', moi: [...(c.lt || [])].filter(Boolean).join(','), cam_: [...(c.rt || [])].filter(Boolean).join(','), relais: turnInfo.st }; camUseDirty = true; c.asked = Date.now(); rtcEnd(dev); camSay('rtc', { to: dev, t: 'want' }); }
      el.querySelector('.camhint').textContent = !c.live && c.tries ? (turnInfo.st === 'ok' ? 'Liaison impossible pour l\'instant, même par le relais : vérifie la connexion Internet des deux appareils. Nouvel essai automatique.' : turnInfo.st === 'plafond' ? 'Pas de liaison directe, et le relais est arrêté ce mois-ci (plafond de sécurité atteint). Mets les deux appareils sur le même Wi-Fi.' : 'Pas de liaison directe : mets les deux appareils sur le même Wi-Fi. Nouvel essai automatique.') + ' Filmer / Arrêter marchent quand même.'
        : c.live && c.relay ? 'Image par le relais Cloudflare (liaison directe impossible sur ce réseau) : utilise les données mobiles.' : '';
      el.classList.toggle('rec', !!st.rec);
      el.querySelector('.campos').textContent = st.pos ? '📍 ' + st.pos : '📍 Position ?'; el.querySelector('.campos').classList.toggle('hidden', st.pos == null);
      el.querySelector('.camn').textContent = (st.dev || st.name || 'Appareil') + (st.rec ? ' · ● en train de filmer' : ' · prêt');
      el.querySelector('.camt').textContent = (st.ps ? 'Prise ' + (st.rec && st.pr ? st.pr : takeNo(new Set([st.ps]))) + ' · ' : '') + (st.title || '');
      el.querySelector('.camtm').textContent = st.rec && st.t0 ? fmt((Date.now() - st.t0 - (c.skew || 0)) / 1000) : '';
      const sel = el.querySelector('.camit'), set = st.set;
      sel.classList.toggle('hidden', !set || !set.its || !set.its.length || !!st.rec);
      if (set && set.its) {
        const want = pick[dev] || stageItem(set.id) || set.item || (set.its[0] || {}).id;
        const sig = set.its.map(x => x.id + x.t).join('|');
        if (sel.__sig !== sig) { sel.__sig = sig; html(sel, set.its.map((x, i) => `<option value="${esc(x.id)}">${i + 1}. ${esc(x.t)}</option>`).join('')); }
        if (document.activeElement !== sel) sel.value = want;
      }
      const go = el.querySelector('.camgo'); go.textContent = st.rec ? '■ Arrêter' : '● Filmer'; go.className = (st.rec ? 'danger' : 'ok') + ' camgo';
      el.querySelector('.camflip').classList.toggle('hidden', !!st.rec);
      el.querySelector('.camrot').classList.toggle('hidden', !!st.rec || !st.land);
      const ld = el.querySelector('.camland'); ld.classList.toggle('hidden', !!st.rec); ld.classList.toggle('on', !!st.land); ld.title = st.land ? 'Paysage activé (toucher pour désactiver)' : 'Filmer en paysage';
    }
    mosaic();
  };
  const warned = {};
  function drawInfo(dev) {
    const c = cams.get(dev), el = list.querySelector(`.camc[data-dev="${CSS.escape(dev)}"]`); if (!c || !el || !c.inf) return;
    const i = c.inf, vu = el.querySelector('.camvu i');
    const db = i.l > 0 ? 20 * Math.log10(i.l) : -60; vu.style.height = Math.max(0, Math.min(100, (db + 50) * 2)) + '%';
    el.querySelector('.camvu').classList.toggle('clip', !!i.clip || i.l > 0.97);
    el.querySelector('.caminfo').textContent = [i.bat != null ? (i.chg ? '⚡' : '🔋') + i.bat + ' %' : '', i.min != null ? '≈ ' + (i.min >= 120 ? Math.floor(i.min / 60) + ' h' : i.min + ' min') : '', i.q || ''].filter(Boolean).join(' · ');
    const w = [];
    if (i.bat != null && i.bat <= 15 && !i.chg) w.push('🔋 Batterie faible sur ' + ((c.st || {}).name || 'la caméra') + ' (' + i.bat + ' %) : branche-la.');
    if (i.min != null && i.min < 10) w.push('💾 Place presque pleine : ≈ ' + i.min + ' min de vidéo restantes.');
    if (i.clip) w.push('🔊 Son saturé : éloigne la caméra ou baisse le volume.');
    el.querySelector('.camwarn').textContent = w.join(' ');
    for (const x of w) { const k = dev + x.slice(0, 3); if (!warned[k] || Date.now() - warned[k] > 120000) { warned[k] = Date.now(); if (!x.startsWith('🔊')) toast(x); } }
    // zoom / lampe
    const tl = el.querySelector('.camtools'), zr = el.querySelector('.camzr');
    tl.classList.toggle('hidden', !i.zoom && i.torch == null);
    zr.classList.toggle('hidden', !i.zoom);
    if (i.zoom) { zr.min = i.zoom.a; zr.max = i.zoom.b; zr.step = i.zoom.s; if (document.activeElement !== zr && !(c.zAt && Date.now() - c.zAt < 1500) && i.zoom.v != null) { zr.value = i.zoom.v; el.querySelector('.camzv').textContent = (+i.zoom.v).toFixed(1) + '×'; } }
    el.querySelector('.camzv').classList.toggle('hidden', !i.zoom);
    const tb = el.querySelector('.camtorch'); tb.classList.toggle('hidden', i.torch == null); tb.classList.toggle('on', !!i.torch);
  }
  const offs = [
    camListen('st', p => { const c = cams.get(p.from) || {}; c.st = p; c.at = Date.now(); if (p.i && !(c.infAt && Date.now() - c.infAt < 2000)) c.inf = p.i; c.skew = p.now ? Date.now() - p.now : 0; if (p.now) c.skm = c.skm == null || Math.abs(c.skew - c.skm) > 5000 ? c.skew : Math.min(c.skm, c.skew); /* écart d'horloge : le plus petit délai mesuré */ cams.set(p.from, c); draw(); drawInfo(p.from); }),
    camListen('bye', p => { rtcEnd(p.from); cams.delete(p.from); draw(); }),
    camListen('rtc', async p => {
      if (p.to !== myDev) return; const c = cams.get(p.from); if (!c) return;
      try {
        if (p.t === 'offer') {
          rtcEnd(p.from); c.lt = new Set(); c.rt = new Set(); const cfg = await rtcCfg(); const pc = new RTCPeerConnection(cfg); c.pc = pc; c.rm = {}; c.prevJb = null; c.fAt = 0; c.frozen = false; c.relay = undefined;
          pc.onicecandidate = e => { if (e.candidate) { c.lt.add(e.candidate.type || (/ typ (\w+)/.exec(e.candidate.candidate) || [])[1]); camSay('rtc', { to: p.from, t: 'ice', c: e.candidate.toJSON() }); } };
          pc.ondatachannel = e => { c.dc = e.channel; c.dc.onmessage = ev => { try { const m = JSON.parse(ev.data); if (m.t === 'i') { c.inf = m.i; c.infAt = Date.now(); drawInfo(p.from); } } catch (x) {} }; };
          pc.ontrack = e => { try { e.receiver.playoutDelayHint = 0; e.receiver.jitterBufferTarget = 0; } catch (x) {} c.stream = e.streams[0] || new MediaStream([e.track]); draw(); };
          pc.onconnectionstatechange = () => {
            const s = pc.connectionState;
            // « disconnected » est souvent un trou de quelques secondes (réseau mobile) : on garde la liaison et on attend
            if (s === 'connected') { c.live = true; c.blip = 0; }
            else if (s === 'disconnected' && c.live) c.blip = Date.now();
            else { if (c.live) c.asked = Date.now(); c.live = false; c.blip = 0; }
            hi(); draw();
          };
          await pc.setRemoteDescription({ type: 'offer', sdp: p.sdp }); const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
          camSay('rtc', { to: p.from, t: 'answer', sdp: pc.localDescription.sdp });
          for (const x of c.ice || []) await pc.addIceCandidate(x).catch(() => {}); c.ice = [];
        } else if (p.t === 'ice' && p.c) { if (c.rt) c.rt.add((/ typ (\w+)/.exec(p.c.candidate || '') || [])[1]); if (c.pc && c.pc.remoteDescription) await c.pc.addIceCandidate(p.c).catch(() => {}); else (c.ice = c.ice || []).push(p.c); }
      } catch (e) { console.warn('télécommande en direct', e); }
    }),
    camListen('saved', p => { const c = cams.get(p.from); toast(p.ok ? '🎬 Vidéo gardée sur ' + ((c && c.st && c.st.name) || 'l\'autre appareil') + ' : ' + (p.title || '') + ' (' + fmt(p.d || 0) + ')' : '⚠️ La vidéo n\'a pas pu être rangée sur l\'autre appareil.'); })
  ];
  let zT = 0;
  list.addEventListener('input', e => {
    const zr = e.target.closest('.camzr'); if (!zr) return; const el = zr.closest('.camc'), dev = el.dataset.dev, c = cams.get(dev); if (!c) return;
    c.zAt = Date.now(); el.querySelector('.camzv').textContent = (+zr.value).toFixed(1) + '×';
    clearTimeout(zT); zT = setTimeout(() => sendCmd(dev, { c: 'zoom', v: +zr.value }), 60);
  });
  list.addEventListener('change', e => { const sel = e.target.closest('.camit'); if (sel) pick[sel.closest('.camc').dataset.dev] = sel.value; });
  mkBar(sh.querySelector('.cammk'), (m, old) => {
    const on = [...cams].filter(([, c]) => c.st && c.st.rec); if (!on.length && !old) return '';
    if (!old) m.t = Date.now() + clockOff - MK_LEAD;
    for (const [dev, c] of old ? [...cams] : on) sendCmd(dev, { c: 'mark', m, sk: c.skm != null ? c.skm + clockOff : undefined });
    return old ? old.txt : fmt(Math.max(0, ...on.map(([, c]) => (Date.now() - (c.st.t0 || 0) - (c.skew || 0) - MK_LEAD) / 1000)));
  });
  const itemSel = dev => { const el = list.querySelector(`.camc[data-dev="${CSS.escape(dev)}"]`), sel = el && el.querySelector('.camit'); return sel && !sel.classList.contains('hidden') ? sel.value : null; };
  // « Tout filmer » : 3-2-1 sur tous les écrans, puis toutes les caméras démarrent au même instant
  const CD = 3000;
  const cdStop = cancel => { const k = cdown; if (!k) return; cdown = null; clearInterval(k.iv); if (cancel) for (const x of k.to) if (x.c.st && x.c.st.cd) { if (sh.isConnected) sendCmd(x.dev, { c: 'stop', item: null }); else camSay('cmd', { to: x.dev, c: 'stop', item: null }); } }; // fenêtre fermée : la liaison directe se coupe aussitôt, on passe par le serveur
  const cdGo = () => {
    const at = Date.now() + CD, n = takeNo(), to = [...cams].filter(([, c]) => !(c.st && c.st.rec)).map(([dev, c]) => ({ dev, c, item: itemSel(dev) }));
    for (const x of to) if (x.c.st && x.c.st.cd) sendCmd(x.dev, { ...startMsg(x.c, n, x.item), cd: CD, at: x.c.skm != null ? Math.round(at - x.c.skm) : undefined });
    cdown = { at, n, to, iv: setInterval(() => {
      if (Date.now() < at) { draw(); return; }
      cdStop(false); if (!filming()) lgGo(true);
      for (const x of to) { const c = cams.get(x.dev); if (!c || (c.st && c.st.rec)) continue; if (!(c.st && c.st.cd)) sendCmd(x.dev, startMsg(c, n, x.item)); began(c, n); } // caméra restée sur une ancienne version : ordre envoyé à zéro
      haptic(); draw();
    }, 100) };
  };
  sh.querySelector('.camall').onclick = () => {
    haptic();
    if (cdown) { cdStop(true); toast('Compte à rebours annulé'); }
    else if ([...cams.values()].some(c => c.st && c.st.rec)) { const f = filming(); for (const [dev, c] of cams) if (c.st && c.st.rec) { sendCmd(dev, { c: 'stop', item: null }); lgCmd(c, false); c.st = { ...c.st, rec: false, t0: 0 }; } if (f) lgGo(false); }
    else cdGo();
    draw();
  };
  list.addEventListener('click', e => {
    const el = e.target.closest('.camc'); if (!el) return; const dev = el.dataset.dev, c = cams.get(dev); if (!c) return;
    if (e.target.closest('.camimg') && cams.size > 1) { big = big === dev ? null : dev; mosaic(); haptic(); if (big) el.scrollIntoView({ block: 'nearest' }); return; }
    if (e.target.closest('.camgo')) {
      const rec = c.st && c.st.rec, sel = el.querySelector('.camit');
      haptic();
      // retour immédiat en attendant la confirmation de la caméra
      if (rec) { const f = filmed(c); sendCmd(dev, { c: 'stop', item: null }); lgCmd(c, false); c.st = { ...c.st, rec: false, t0: 0 }; if (f && !filming()) lgGo(false); }
      else { if (!filming()) lgGo(true); const n = (c.st || {}).ps ? takeNo(new Set([c.st.ps])) : 0; sendCmd(dev, startMsg(c, n, sel && !sel.classList.contains('hidden') ? sel.value : null)); began(c, n); }
      draw();
    } else if (e.target.closest('.campos') || (e.target.closest('.camn') && !sh.classList.contains('floatmini'))) {
      camPosSheet((c.st || {}).pos || '', v => { sendCmd(dev, { c: 'name', v }); c.st = { ...c.st, name: v || (c.st || {}).dev, pos: v }; draw(); });
    } else if (e.target.closest('.camflip')) sendCmd(dev, { c: 'flip' });
    else if (e.target.closest('.camtorch')) { sendCmd(dev, { c: 'torch' }); haptic(); }
    else if (e.target.closest('.camrot')) { sendCmd(dev, { c: 'rot' }); haptic(); }
    else if (e.target.closest('.camland')) { sendCmd(dev, { c: 'land' }); c.st = { ...c.st, land: !(c.st || {}).land }; draw(); haptic(); }
  });
  const hi = () => camSay('hello', { lg: lgWant(), live: [...cams.values()].some(c => c.live) && [...cams.values()].every(c => c.live) });
  const sendCmd = (dev, m) => { const c = cams.get(dev); if (c && c.dc && c.dc.readyState === 'open') { try { c.dc.send(JSON.stringify(m)); return; } catch (e) {} } camSay('cmd', { to: dev, ...m }); };
  function rtcEnd(dev) { const c = cams.get(dev); if (!c || !c.pc) return; try { c.pc.close(); } catch (e) {} c.pc = null; c.dc = null; c.live = false; c.stream = null; }
  let hiT = 0, tick = 0;
  camJoin().then(() => { hi(); hiT = setInterval(hi, 4000); }).catch(() => { list.innerHTML = '<p class="empty-st">Télécommande indisponible : vérifie la connexion Internet et que tu es connecté (☁️).</p>'; });
  tick = setInterval(draw, 500);
  const netRetry = () => { for (const [dev, c] of cams) if (!c.live) { c.tries = 0; c.asked = Date.now() - 60000; } draw(); };
  window.addEventListener('online', netRetry); try { navigator.connection && navigator.connection.addEventListener('change', netRetry); } catch (e) {}
  const lagT = setInterval(async () => {
    for (const c of cams.values()) if (Date.now() - c.at < 5000) { if (c.live) { camUse.ls++; camUseDirty = true; } }
    for (const c of cams.values()) {
      if (!c.pc || !c.live) continue;
      try {
        let rtt = 0, jb = 0, dec = 0;
        (await c.pc.getStats()).forEach(r => {
          if (r.type === 'candidate-pair' && r.nominated && r.currentRoundTripTime != null) rtt = r.currentRoundTripTime;
          if (r.type === 'inbound-rtp' && r.kind === 'video') {
            const n = r.jitterBufferEmittedCount || 0, p = c.prevJb || {};
            if (n > (p.n || 0)) jb = (r.jitterBufferDelay - (p.d || 0)) / (n - (p.n || 0));
            if (r.framesDecoded > (p.f || 0)) dec = (r.totalDecodeTime - (p.t || 0)) / (r.framesDecoded - (p.f || 0));
            if (r.framesDecoded > (p.f || 0)) c.fAt = Date.now();
            c.frozen = !!c.fAt && Date.now() - c.fAt > 1500;
            c.prevJb = { n, d: r.jitterBufferDelay, f: r.framesDecoded, t: r.totalDecodeTime };
          }
        });
        c.rtcLag = (rtt / 2 + jb + dec) * 1000 + 35; // + capture et encodage (≈ 1 image)
        const rb = await relayBytes(c.pc, c.rm || (c.rm = {}));
        if (rb.relay !== c.relay) { c.relay = rb.relay; for (const r of c.pc.getReceivers()) if (r.track && r.track.kind === 'video') try { r.jitterBufferTarget = rb.relay ? 150 : 0; r.playoutDelayHint = rb.relay ? 0.15 : 0; } catch (x) {} } if (rb.add) { camUse.rb = (camUse.rb || 0) + rb.add; camUseDirty = true; }
      } catch (e) {}
    }
  }, 1000);
  new MutationObserver((_, ob) => { if (sh.isConnected) return; ob.disconnect(); cdStop(true); clearInterval(lgT); clearInterval(hiT); clearInterval(tick); clearInterval(lagT); window.removeEventListener('online', netRetry); try { navigator.connection && navigator.connection.removeEventListener('change', netRetry); } catch (e) {} camUseSave(true); for (const [dev, c] of cams) if (c.pc) { camSay('rtc', { to: dev, t: 'bye' }); rtcEnd(dev); } offs.forEach(f => f()); setTimeout(camLeave, 200); }).observe(document.body, { childList: true });
}
// Lancement : une vidéo interrompue (app fermée pendant le tournage) est récupérée
async function vidRecover() {
  let p = null; try { p = JSON.parse(localStorage.getItem('vrecPending') || 'null'); } catch (e) {}
  if (!p || vrec) return;
  await vidAssemble(p.key, p.parentId, p.team, p.title + ' (récupérée)', p.type, 0, null, { prise: p.prise, fixed: p.fixed, t0: p.t0, marks: p.marks });
}
// Restes d'avant la v206 : le dernier morceau de chaque vidéo n'était pas effacé. Une suite sans son premier
// morceau ne peut rien donner : on libère la place (jamais la vidéo en attente, ni une réception en cours).
async function vidSweep() {
  if (vrec) return;
  let p = null; try { p = JSON.parse(localStorage.getItem('vrecPending') || 'null'); } catch (e) {}
  const parts = (await all('video')).filter(x => x.part && !String(x.part).startsWith('rx.') && !(p && p.key === x.part));
  const whole = new Set(parts.filter(x => x.id.endsWith('~00000')).map(x => x.part));
  for (const x of parts) if (!whole.has(x.part) && !(vrec && vrec.key === x.part)) await del('video', x.id);
}
setTimeout(() => vidRecover().catch(() => {}).then(() => vidSweep()).catch(() => {}), 2500);
// Réglages › Données : place des vidéos, nettoyage
async function vidUsage() { let n = 0, b = 0; for (const v of await all('video')) if (!v.part && v.blob) { n++; b += v.blob.size; } return { n, b }; }
async function vidClean(days) {
  let n = 0;
  for (const v of await all('video')) {
    if (v.part || Date.now() - (v.at || 0) < days * DAY) continue;
    const r = recDocs.get(v.id); if (r && !r.deleted) vidRemove(r);
    await del('video', v.id); n++;
  }
  refreshUI(true); return n;
}
$('#s-vid').onclick = () => { const s = curSong(); if (s) vidStart(s.id, s.team, clean(s.title || '') || 'Vidéo'); };
$('#n-vid').onclick = () => { if (!cur) return; save(); const line = range && lineAt(range); vidStart(cur.id, null, lineTitle(line) || clean(cur.title || '') || 'Vidéo'); };
$('#it-vid').onclick = () => { const c = curItem(); if (c) vidStart(c.it.id, c.it.team, itemRecTitles(c)[0] || 'Vidéo', { set: c.set, item: c.it.id }); };
// ---------- Envoi de vidéos à des membres de l'équipe ----------
// La vidéo passe par le cloud (Cloudflare R2) seulement le temps du transfert : morceaux de 8 Mo,
// reprise là où on en était, effacée dès que tout le monde l'a reçue (au plus tard après 7 jours).
const VT_PART = 8 * 1024 * 1024;
let vtBusy = false, vtPolled = 0, vtCellOk = false;
async function vtCall(body) { const { data, error } = await sb.functions.invoke('video-send', { body }); if (error) throw error; if (data && data.error) throw new Error(data.error); return data; }
const vtK = k => k + '-' + (user ? user.id : '');
const vtOut = () => { try { return JSON.parse(pref(vtK('vtOut'), '[]')) || []; } catch (e) { return []; } };
const vtOutSet = t => { const l = vtOut().filter(x => x.tid !== t.tid); if (!t.drop) l.push(t); setPref(vtK('vtOut'), JSON.stringify(l)); };
const vtCell = () => { const c = navigator.connection; return !!(c && c.type === 'cellular'); }; // Android seulement (iPhone ne le dit pas)
const vtWait = ms => new Promise(r => setTimeout(r, ms));
const myTeamsL = () => user ? teams.filter(t => members.some(m => m.team_id === t.id && m.user_id === user.id)) : [];
function vtBar(txt, onTap) {
  let b = $('#vtbar'); if (!txt) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'vtbar'; document.body.append(b); }
  b.textContent = txt; b.onclick = onTap || null; b.classList.toggle('tap', !!onTap);
}
// ---------- Page « Mes vidéos » : toutes les vidéos gardées sur cet appareil ----------
const vidFile = (title, blob) => { const ty = (blob.type || 'video/mp4').split(';')[0].trim(), ext = /mp4/.test(ty) ? 'mp4' : /quicktime/.test(ty) ? 'mov' : /webm/.test(ty) ? 'webm' : 'mp4'; return new File([blob], (clean(title || 'video').replace(/[\\/:*?"<>|]/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '-').replace(/-{2,}/g, '-').replace(/[.\s-]+$/, '') || 'video') + '.' + ext, { type: ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : 'video/mp4' }); };
// Partage direct (WhatsApp, Messages, AirDrop, e-mail…) : fichiers seuls (avec un titre ou un texte,
// WhatsApp n'envoie parfois que le texte). Sinon : enregistrement dans les Téléchargements.
async function vidShareFiles(files) {
  try { if (navigator.share && (!navigator.canShare || navigator.canShare({ files }))) { await navigator.share({ files }); return true; } }
  catch (x) { if (x && x.name === 'AbortError') return false; if (x && x.name === 'NotAllowedError') { toast('Touche encore « Envoyer » pour ouvrir le partage.'); return false; } }
  for (const f of files) { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(r => setTimeout(r, 400)); }
  toast(navigator.share ? 'Ce navigateur ne peut pas partager ce fichier : enregistré dans Téléchargements, envoie-le depuis WhatsApp (📎 › Document ou Galerie).' : 'Vidéo enregistrée dans Téléchargements : envoie-la depuis WhatsApp (📎).');
  return false;
}
// Petit message avec un bouton (ex. « Envoyer » juste après avoir filmé)
function actionToast(m, label, fn, ms = 7000) {
  const t = document.createElement('div'); t.className = 'toast tact'; t.append(m);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { t.remove(); fn(); }; t.append(b);
  document.body.append(t); setTimeout(() => t.remove(), ms);
}
async function vidWhere(r) {
  const pid = r && r.parentId; if (!pid) return { txt: 'Rangée nulle part', open: null };
  const sg = songs.get(pid); if (sg) return { txt: '🎵 ' + (clean(sg.title || '') || 'Chant'), open: () => { nav = []; go('song', { id: sg.id }); } };
  const it = items.get(pid), st = it && sets.get(it.setId);
  if (it && st) return { txt: '📋 ' + (clean(st.name || '') || 'Set') + ' · ' + itemTitle(it), open: async () => { nav = []; await go('set', { id: st.id }); go('item', { id: st.id, item: it.id }); } };
  const n = await get('notes', pid).catch(() => null);
  if (n && !n.deleted) return { txt: '📝 ' + (clean(n.title || '') || 'Note sans titre'), open: () => { tab = 'notes'; setPref('tab', tab); nav = []; openNote(n); } };
  return { txt: 'Chant ou note supprimé', open: null };
}
async function myVidsSheet() {
  document.querySelectorAll('.sheet.mvsh').forEach(x => x.remove());
  const sh = sheet(`<p>Mes vidéos</p><small class="calsum mvsum">Calcul…</small>
    <div class="mvbar"><div class="chips mvsort"><button type="button" class="chip on" data-s="date">Récentes</button><button type="button" class="chip" data-s="size">Taille</button><button type="button" class="chip" data-s="rx">Reçues</button></div><button type="button" class="mvsel">Sélectionner</button></div>
    <div class="mvlist"></div>
    <div class="mvacts hidden"><span class="mvn"></span><button type="button" class="mvsave">📤 Envoyer</button><button type="button" class="mvsend">À l\x27équipe</button><button type="button" class="mvdel">Supprimer</button></div>
    <small class="rqh">Ces vidéos sont seulement sur cet appareil : elles ne sont pas dans le cloud. Pour garder une vidéo importante, enregistre-la dans Photos.</small><button class="cancel">Fermer</button>`);
  sh.classList.add('mvsh');
  let sort = 'date', sel = null, rows = [];
  const load = async () => {
    rows = [];
    for (const v of await all('video')) {
      if (v.part || !v.blob) continue;
      const r = recDocs.get(v.id), ok = r && !r.deleted;
      rows.push({ id: v.id, v, r: ok ? r : null, n: ok ? prOf(r) : 0, title: ok ? r.title || 'Vidéo' : 'Vidéo sans fiche', at: (ok && r.at) || v.at || 0, size: v.blob.size, w: await vidWhere(ok ? r : null) });
    }
  };
  const draw = () => {
    const tot = rows.reduce((n, x) => n + x.size, 0);
    freeSpaceTxt().then(f => { const e = sh.querySelector('.mvsum'); if (e) e.textContent = rows.length ? rows.length + ' vidéo' + (rows.length > 1 ? 's' : '') + ' · ' + moFmt(tot) + (f ? ' · place libre ≈ ' + (f > 2 * 1073741824 ? Math.round(f / 1073741824) + ' Go' : moFmt(f)) : '') : 'Aucune vidéo sur cet appareil pour l\'instant. Filme depuis un chant, un chant d\'un set ou une note (bouton 🎬).'; });
    let list = rows.slice();
    if (sort === 'rx') list = list.filter(x => x.r && x.r.from);
    list.sort(sort === 'size' ? (a, b) => b.size - a.size : (a, b) => b.at - a.at);
    html(sh.querySelector('.mvlist'), list.length ? list.map(x => `<div class="mvrow${sel && sel.has(x.id) ? ' on' : ''}" data-mv="${esc(x.id)}">${sel ? `<span class="mvck">${sel.has(x.id) ? '✓' : ''}</span>` : ''}<span class="vth">${x.v.thumb ? `<img src="${x.v.thumb}" alt="">` : '🎬'}<i>${fmt(x.r ? x.r.d : 0)}</i></span><span class="vtx"><b>${x.r ? prTag(x.n, x.r.best, x.r.cam && prCam(x.r)) : ''}${esc(x.title)}</b><small>${mo(x.size)} · ${dShort(new Date(x.at || Date.now()).toISOString().slice(0, 10))}${x.r && x.r.from ? ' · de ' + esc(x.r.fromName || 'un membre') : ''}</small>${x.w.open ? `<button type="button" class="mvgo">${esc(x.w.txt)} ›</button>` : `<small>${esc(x.w.txt)}</small>`}</span></div>`).join('')
      : `<div class="mvempty">${sort === 'rx' ? 'Aucune vidéo reçue.' : ''}</div>`);
    sh.querySelector('.mvsel').textContent = sel ? 'Terminé' : 'Sélectionner';
    sh.querySelector('.mvsel').classList.toggle('hidden', !rows.length);
    const acts = sh.querySelector('.mvacts'); acts.classList.toggle('hidden', !sel);
    if (sel) {
      const s = rows.filter(x => sel.has(x.id)), size = s.reduce((n, x) => n + x.size, 0);
      sh.querySelector('.mvn').textContent = s.length ? s.length + ' · ' + mo(size) : 'Touche les vidéos';
      sh.querySelectorAll('.mvacts button').forEach(b => { b.disabled = !s.length; });
      sh.querySelector('.mvsend').classList.toggle('hidden', !(user && myTeamsL().length));
    }
  };
  const refresh = async () => { await load(); if (sel) for (const id of [...sel]) if (!rows.some(x => x.id === id)) sel.delete(id); draw(); };
  sh.addEventListener('click', async e => {
    const so = e.target.closest('[data-s]'); if (so) { sort = so.dataset.s; sh.querySelectorAll('.mvsort .chip').forEach(c => c.classList.toggle('on', c === so)); draw(); return; }
    if (e.target.closest('.mvsel')) { sel = sel ? null : new Set(); draw(); return; }
    const row = e.target.closest('[data-mv]');
    if (row && e.target.closest('.mvgo') && !sel) { const x = rows.find(y => y.id === row.dataset.mv); if (x && x.w.open) { sh.remove(); document.querySelectorAll('.sheet:not(.floatmini)').forEach(s => s.remove()); await x.w.open(); } return; }
    if (row) {
      if (sel) { sel.has(row.dataset.mv) ? sel.delete(row.dataset.mv) : sel.add(row.dataset.mv); draw(); return; }
      const x = rows.find(y => y.id === row.dataset.mv);
      if (x && x.r) { vidSheet(x.id); const wait = setInterval(() => { if (!document.querySelector('.sheet.vidsh') && !document.querySelector('.sheet:not(.mvsh)')) { clearInterval(wait); if (sh.isConnected) refresh(); } }, 500); }
      else if (x) ask('Cette vidéo n\'est plus rattachée à un chant ou une note. La supprimer de l\'appareil ?', async () => { await del('video', x.id); toast('Vidéo supprimée'); refresh(); }, 'Supprimer');
      return;
    }
    const s = sel ? rows.filter(x => sel.has(x.id)) : [];
    if (e.target.closest('.mvsend') && s.length) { const first = s.find(x => x.r); if (!first) return; sh.remove(); vtSheet(first.id, s.filter(x => x.r).map(x => x.id)); return; }
    if (e.target.closest('.mvsave') && s.length) {
      await vidShareFiles(s.map(x => vidFile(x.r ? vidFName(x.r) : x.title, x.v.blob)));
      return;
    }
    if (e.target.closest('.mvdel') && s.length) {
      const size = s.reduce((n, x) => n + x.size, 0);
      ask('Supprimer ' + (s.length > 1 ? 'ces ' + s.length + ' vidéos' : 'cette vidéo') + ' (' + mo(size) + ') ? Elles ne sont que sur cet appareil : elles seront perdues (sauf si tu les as enregistrées dans Photos).', async () => {
        for (const x of s) { if (x.r) vidRemove(x.r); await del('video', x.id); if (vidUrls[x.id]) { URL.revokeObjectURL(vidUrls[x.id]); delete vidUrls[x.id]; } }
        sel = new Set(); refreshUI(true); toast((s.length > 1 ? s.length + ' vidéos supprimées' : 'Vidéo supprimée') + ' · ' + mo(size) + ' libérés'); refresh();
      }, 'Supprimer');
    }
  });
  await refresh();
}
async function vtSheet(firstId, preIds) {
  if (!user || !sb) { toast('Connecte-toi pour envoyer des vidéos à ton équipe.'); return; }
  const tl = myTeamsL(); if (!tl.length) { toast('Rejoins une équipe pour envoyer des vidéos.'); return; }
  const r0 = recDocs.get(firstId) || {};
  const loc = [];
  for (const v of await all('video')) if (!v.part && v.blob) { const r = recDocs.get(v.id); if (r && !r.deleted) loc.push({ r, v }); }
  loc.sort((a, b) => (b.r.parentId === r0.parentId) - (a.r.parentId === r0.parentId) || (b.r.at || 0) - (a.r.at || 0));
  let team = r0.team && tl.some(t => t.id === r0.team) ? r0.team : (tl.find(t => t.id === space) || tl[0]).id, all_ = false;
  const pick = new Set(preIds && preIds.length ? preIds : [firstId]), to = new Set();
  const sh = sheet(`<p>Envoyer à l'équipe</p><small>Vidéos</small><div class="vtlist"></div>
    ${tl.length > 1 ? `<small>Équipe</small><select class="vtteam">${tl.map(t => `<option value="${esc(t.id)}"${t.id === team ? ' selected' : ''}>${esc(t.name || 'Équipe')}</option>`).join('')}</select>` : ''}
    <small>À qui ?</small><div class="vtwho"></div><small class="calsum vtinfo"></small><label class="vtcell hidden"><input type="checkbox"> Utiliser les données mobiles (sinon l'envoi attend le Wi-Fi)</label>
    <button class="ok vtgo">Envoyer</button><button class="cancel">Annuler</button>`);
  sh.classList.add('vtsh');
  const draw = () => {
    const shown = all_ ? loc : loc.filter(x => x.r.parentId === r0.parentId || pick.has(x.r.id));
    html(sh.querySelector('.vtlist'), shown.map(({ r, v }) => `<label class="vtrow"><input type="checkbox" data-v="${esc(r.id)}"${pick.has(r.id) ? ' checked' : ''}><span class="vth">${v.thumb ? `<img src="${v.thumb}" alt="">` : '🎬'}</span><span><b>${prTag(prOf(r), r.best, r.cam && prCam(r))}${esc(r.title || 'Vidéo')}</b><small>${fmt(r.d)} · ${mo(v.blob.size)}</small></span></label>`).join('')
      + (!all_ && loc.length > shown.length ? `<button type="button" class="alt vtmore">Choisir parmi toutes mes vidéos (${loc.length})</button>` : ''));
    const ms = members.filter(m => m.team_id === team && m.user_id !== user.id).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    html(sh.querySelector('.vtwho'), ms.length ? `<button type="button" class="chip vtall${ms.every(m => to.has(m.user_id)) ? ' on' : ''}">Tout le monde</button>` + ms.map(m => `<button type="button" class="chip${to.has(m.user_id) ? ' on' : ''}" data-u="${esc(m.user_id)}">${esc(m.name || 'Membre')}</button>`).join('') : '<span class="vtnone">Personne d\'autre dans cette équipe pour l\'instant.</span>');
    const size = loc.filter(x => pick.has(x.r.id)).reduce((n, x) => n + x.v.blob.size, 0);
    sh.querySelector('.vtinfo').textContent = pick.size + ' vidéo' + (pick.size > 1 ? 's' : '') + ' · ' + mo(size) + (to.size ? ' · ' + to.size + ' destinataire' + (to.size > 1 ? 's' : '') : '') + '. La vidéo passe par le cloud seulement le temps de l\'envoi : effacée dès que tout le monde l\'a reçue (au plus tard 7 jours).';
    sh.querySelector('.vtcell').classList.toggle('hidden', !vtCell());
    const go = sh.querySelector('.vtgo'); go.disabled = !pick.size || !to.size; go.textContent = 'Envoyer' + (pick.size ? ' (' + mo(size) + ')' : '');
  };
  sh.addEventListener('change', e => { const c = e.target.closest('[data-v]'); if (c) { c.checked ? pick.add(c.dataset.v) : pick.delete(c.dataset.v); draw(); } });
  sh.addEventListener('click', e => {
    if (e.target.closest('.vtmore')) { all_ = true; draw(); return; }
    const a = e.target.closest('.vtall'); if (a) { const ms = members.filter(m => m.team_id === team && m.user_id !== user.id); const on = ms.every(m => to.has(m.user_id)); ms.forEach(m => on ? to.delete(m.user_id) : to.add(m.user_id)); draw(); return; }
    const u = e.target.closest('[data-u]'); if (u) { to.has(u.dataset.u) ? to.delete(u.dataset.u) : to.add(u.dataset.u); draw(); }
  });
  const sel = sh.querySelector('.vtteam'); if (sel) sel.onchange = () => { team = sel.value; to.clear(); draw(); };
  sh.querySelector('.vtgo').onclick = () => {
    const chosen = loc.filter(x => pick.has(x.r.id)); if (!chosen.length || !to.size) return;
    const t = { tid: uid(), team, to: [...to], at: Date.now(), done: [], sent: 0, cell: sh.querySelector('.vtcell input').checked,
      items: chosen.map(({ r, v }, n) => ({ vid: r.id, n, parts: Math.max(1, Math.ceil(v.blob.size / VT_PART)), size: v.blob.size, type: (v.blob.type || 'video/mp4').split(';')[0], title: 'Prise ' + prOf(r) + (r.cam ? ' [' + prCam(r) + ']' : '') + ' · ' + (r.title || 'Vidéo'), d: r.d || 0, parent: r.parentId || '', src: r.id, thumb: v.thumb || '' })) };
    vtOutSet(t); sh.remove();
    toast(vtCell() && !t.cell ? 'Envoi prévu : il partira dès que tu seras en Wi-Fi.' : 'Envoi des vidéos lancé… garde l\'app ouverte jusqu\'au bout.');
    vtRun();
  };
  draw();
}
async function vtRun(force) {
  if (vrec) { clearTimeout(vtRun.t); vtRun.t = setTimeout(() => vtRun(force), 15000); return; } // on filme : l'envoi attendra
  if (vtBusy || !linked() || !sb || !navigator.onLine) return; vtBusy = true;
  let retry = false;
  try { await vtUpload(); } catch (e) { console.warn('envoi vidéo', e); vtBar(''); retry = true; }
  try { await vtReceive(force); } catch (e) { console.warn('réception vidéo', e); vtBar(''); retry = true; vtPolled = 0; }
  try { await vtSelf(); } catch (e) { console.warn('copie entre appareils', e); vtBar(''); retry = true; }
  try { if (Date.now() - +pref('vtSweep', '0') > DAY) { setPref('vtSweep', String(Date.now())); await vtCall({ op: 'sweep' }); } } catch (e) {}
  vtBusy = false;
  if (retry) { clearTimeout(vtRun.t); vtRun.t = setTimeout(() => vtRun(), 30000); } // réseau coupé : on reprend un peu plus tard, là où on en était
}
// Édition faite par l'app (pas par la personne) : n'entre pas dans « Annuler »
function sysEdit(kind, o, f) { const u = undoing; undoing = true; try { edit(kind, o, f); } finally { undoing = u; } }
// Faire venir une vidéo d'un appareil à l'autre (même compte) :
// l'appareil qui demande ajoute son identifiant dans « want » ; l'appareil qui a la vidéo l'envoie
// (morceaux de 8 Mo) et l'indique dans « xfer » ; l'appareil qui a demandé la télécharge, puis tout est effacé.
async function vtSelf() {
  if (!user) return;
  const list = [...recDocs.values()].filter(r => r.video && !r.deleted && r.owner === user.id && r.want && Object.keys(r.want).length);
  for (const r of list) {
    const v = await get('video', r.id).catch(() => null), x = r.xfer;
    // je l'ai demandée et elle est prête : téléchargement
    if (!v && r.want[myDev]) {
      if (!x || !x.ok || !x.tid) continue;
      const key = 'sx.' + x.tid, have = new Set((await all('video')).filter(y => y.part === key).map(y => +y.id.split('~')[1]));
      const need = []; for (let p = 0; p < x.parts; p++) if (!have.has(p)) need.push(p);
      let got = have.size;
      try {
        for (let i = 0; i < need.length; i += 20) {
          const batch = need.slice(i, i + 20), { urls } = await vtCall({ op: 'mine-get', tid: x.tid, keys: batch.map(p => '0-' + p) });
          for (const p of batch) {
          while (vrec) await vtWait(1000); // on filme : le transfert attend
            let blob = null;
            for (let a = 0; a < 4 && !blob; a++) { try { const res = await fetch(urls['0-' + p]); if (res.ok) blob = await res.blob(); } catch (e) {} if (!blob) await vtWait(1500 * (a + 1)); }
            if (!blob) throw new Error('réseau');
            await put('video', { id: key + '~' + String(p).padStart(5, '0'), part: key, blob });
            got++; vtBar('⬇︎ « ' + (r.title || 'Vidéo') + ' » depuis ' + (x.from || 'ton autre appareil') + ' : ' + Math.round(got / x.parts * 100) + ' %');
          }
        }
      } catch (e) {
        if (/introuvable|expir/i.test(String(e && e.message))) { sysEdit('rec', r, { xfer: null }); pushSoon(); continue; } // copie expirée : l'autre appareil la renverra
        throw e;
      }
      const parts = (await all('video')).filter(y => y.part === key).sort((a, b) => a.id.localeCompare(b.id));
      let blob; try { blob = await solidBlob(parts.map(y => y.blob), x.type || 'video/mp4'); } catch (e) { blob = new Blob(parts.map(y => y.blob), { type: x.type || 'video/mp4' }); }
      const t = await vidThumb(blob);
      await put('video', { id: r.id, blob, thumb: t.thumb || '', at: Date.now(), how: 'copiée depuis ' + (x.from || 'un autre appareil') });
      if (!(await vidCheck(r.id, blob.size))) { await del('video', r.id).catch(() => {}); throw new Error('rangement'); }
      for (const y of parts) await del('video', y.id);
      const want = { ...r.want }; delete want[myDev];
      if (Object.keys(want).length) sysEdit('rec', r, { want }); else { sysEdit('rec', r, { want: {}, xfer: null }); vtCall({ op: 'cancel', tid: x.tid }).catch(() => {}); }
      pushSoon(); vtBar(''); haptic(); refreshUI(true);
      toast('🎬 « ' + (r.title || 'Vidéo') + ' » est arrivée sur cet appareil');
      continue;
    }
    // j'ai la vidéo et un autre appareil la demande : envoi
    if (v && v.blob && Object.keys(r.want).some(d => d !== myDev)) {
      const fresh = x && x.tid && Date.now() - (x.at || 0) < (x.ok ? 6 * DAY : DAY);
      if (fresh && (x.ok || x.by !== myDev)) continue; // déjà prête, ou un autre appareil s'en occupe
      const size = v.blob.size, parts = Math.max(1, Math.ceil(size / VT_PART));
      const tid = fresh && x.by === myDev ? x.tid : uid();
      if (!fresh || x.tid !== tid) { sysEdit('rec', r, { xfer: { tid, by: myDev, from: devName(), at: Date.now(), parts, size, type: (v.blob.type || 'video/mp4').split(';')[0], ok: 0 } }); pushSoon(); }
      const dk = 'selfUp-' + tid; let done; try { done = new Set(JSON.parse(pref(dk, '[]'))); } catch (e) { done = new Set(); }
      const need = []; for (let p = 0; p < parts; p++) if (!done.has(p)) need.push(p);
      for (let i = 0; i < need.length; i += 20) {
        const batch = need.slice(i, i + 20), { urls } = await vtCall({ op: 'put', tid, keys: batch.map(p => '0-' + p) });
        for (const p of batch) {
          while (vrec) await vtWait(1000); // on filme : le transfert attend
          const part = v.blob.slice(p * VT_PART, Math.min(size, (p + 1) * VT_PART));
          let ok = false;
          for (let a = 0; a < 4 && !ok; a++) { try { const res = await fetch(urls['0-' + p], { method: 'PUT', body: part }); ok = res.ok; } catch (e) {} if (!ok) await vtWait(1500 * (a + 1)); }
          if (!ok) throw new Error('réseau');
          done.add(p); setPref(dk, JSON.stringify([...done]));
          vtBar('⬆︎ « ' + (r.title || 'Vidéo') + ' » vers ton autre appareil : ' + Math.round(done.size / parts * 100) + ' % · garde l\'app ouverte');
        }
      }
      try { localStorage.removeItem(dk); } catch (e) {}
      sysEdit('rec', r, { xfer: { ...(r.xfer || {}), tid, by: myDev, from: devName(), parts, size, ok: 1, at: Date.now() } });
      pushSoon(); vtBar('');
      toast('🎬 « ' + (r.title || 'Vidéo') + ' » envoyée vers ton autre appareil');
    }
  }
}
async function vtUpload() {
  for (const t of vtOut().filter(x => !x.sent)) {
    if (Date.now() - t.at > 6 * DAY) { t.drop = 1; vtOutSet(t); vtCall({ op: 'cancel', tid: t.tid }).catch(() => {}); toast('Envoi de vidéos abandonné (pas de connexion depuis 6 jours).'); continue; }
    if (vtCell() && !t.cell) { vtBar('🎬 Envoi des vidéos en attente du Wi-Fi · toucher pour envoyer maintenant', () => { t.cell = true; vtOutSet(t); vtBar(''); vtRun(); }); continue; }
    const done = new Set(t.done), need = [], total = t.items.reduce((n, it) => n + it.parts, 0);
    for (const it of t.items) for (let p = 0; p < it.parts; p++) if (!done.has(it.n + '-' + p)) need.push(it.n + '-' + p);
    const blobs = {};
    for (let i = 0; i < need.length; i += 20) {
      const batch = need.slice(i, i + 20), { urls } = await vtCall({ op: 'put', tid: t.tid, keys: batch });
      for (const k of batch) {
        const [n, p] = k.split('-').map(Number), it = t.items[n];
        if (!blobs[n]) { const v = await get('video', it.vid).catch(() => null); if (!v || !v.blob) { t.drop = 1; vtOutSet(t); vtCall({ op: 'cancel', tid: t.tid }).catch(() => {}); vtBar(''); toast('Envoi annulé : la vidéo « ' + it.title + ' » n\'est plus sur l\'appareil.'); return; } blobs[n] = v.blob; }
        const part = blobs[n].slice(p * VT_PART, Math.min(blobs[n].size, (p + 1) * VT_PART));
        let ok = false;
        for (let a = 0; a < 4 && !ok; a++) { try { const r = await fetch(urls[k], { method: 'PUT', body: part }); ok = r.ok; } catch (e) {} if (!ok) await vtWait(1500 * (a + 1)); }
        if (!ok) throw new Error('réseau');
        done.add(k); t.done = [...done]; vtOutSet(t);
        vtBar('⬆︎ Envoi des vidéos : ' + Math.round(done.size / total * 100) + ' % · garde l\'app ouverte');
      }
    }
    await vtCall({ op: 'send', tid: t.tid, team: t.team, to: t.to, items: t.items.map(({ vid, ...x }) => x) });
    t.sent = Date.now(); t.done = []; vtOutSet(t); vtBar(''); haptic();
    toast('🎬 ' + (t.items.length > 1 ? t.items.length + ' vidéos envoyées' : 'Vidéo envoyée') + ' à ' + t.to.map(u => memberName(t.team, u)).join(', '));
    refreshUI(true);
  }
}
// Où ranger une vidéo reçue : au même endroit si on y a accès (chant, chant d'un set), sinon dans une note « Vidéos de … »
async function vtPlace(t, it) {
  if (it.parent && (songs.has(it.parent) || items.has(it.parent))) return it.parent;
  if (it.parent) { const n = await get('notes', it.parent).catch(() => null); if (n && !n.deleted) return it.parent; }
  const k = 'vtNote-' + t.tid, old = pref(k, ''); if (old) { const n = await get('notes', old).catch(() => null); if (n && !n.deleted) return old; }
  const who = t.fromName || memberName(t.team, t.from), txt = 'Vidéos envoyées par ' + who + ' le ' + dShort(todayISO()).replace(/\.$/, '') + '.';
  const n = create('note', { title: 'Vidéos de ' + who + ' – ' + dShort(todayISO()), html: '<div>' + esc(txt) + '</div>', text: txt, recs: 0, edited: Date.now() });
  setPref(k, n.id); return n.id;
}
async function vtReceive(force) {
  if (!force && Date.now() - vtPolled < 60000) return; vtPolled = Date.now();
  const { list } = await vtCall({ op: 'inbox' });
  const keep = new Set();
  for (const t of list || []) {
    const pre = 'rx.' + t.tid + '.'; keep.add(pre);
    const who = t.fromName || memberName(t.team, t.from);
    if (vtCell() && !vtCellOk && !force) { vtBar('🎬 ' + who + ' t\'a envoyé ' + (t.items.length > 1 ? t.items.length + ' vidéos' : 'une vidéo') + ' · toucher pour recevoir', () => { vtCellOk = true; vtBar(''); vtPolled = 0; vtRun(true); }); continue; }
    const total = t.items.reduce((n, it) => n + it.parts, 0); let got = 0;
    for (const it of t.items) {
      if ([...recDocs.values()].some(r => r.rx === t.tid && r.src === it.src && !r.deleted)) { got += it.parts; continue; } // déjà reçue
      const key = pre + it.n, have = new Set((await all('video')).filter(x => x.part === key).map(x => +x.id.split('~')[1]));
      got += have.size;
      const need = []; for (let p = 0; p < it.parts; p++) if (!have.has(p)) need.push(p);
      for (let i = 0; i < need.length; i += 20) {
        const batch = need.slice(i, i + 20), { urls } = await vtCall({ op: 'get', from: t.from, tid: t.tid, keys: batch.map(p => it.n + '-' + p) });
        for (const p of batch) {
          while (vrec) await vtWait(1000); // on filme : le transfert attend
          let blob = null;
          for (let a = 0; a < 4 && !blob; a++) { try { const r = await fetch(urls[it.n + '-' + p]); if (r.ok) blob = await r.blob(); } catch (e) {} if (!blob) await vtWait(1500 * (a + 1)); }
          if (!blob) throw new Error('réseau');
          await put('video', { id: key + '~' + String(p).padStart(5, '0'), part: key, blob });
          got++; vtBar('⬇︎ Vidéos de ' + who + ' : ' + Math.round(got / total * 100) + ' % · garde l\'app ouverte');
        }
      }
      const parts = (await all('video')).filter(x => x.part === key).sort((a, b) => a.id.localeCompare(b.id));
      let blob; try { blob = await solidBlob(parts.map(x => x.blob), it.type || 'video/mp4'); } catch (e) { blob = new Blob(parts.map(x => x.blob), { type: it.type || 'video/mp4' }); }
      const parent = await vtPlace(t, it);
      // le numéro de prise voyage dans le titre ; heure de début et caméra viennent de la fiche d'origine si on la voit
      const pt = /^Prise (\d{1,3})(?: \[([^\]]{1,40})\])? · /.exec(it.title || ''), or = recDocs.get(it.src);
      const o = newVid(parent, null, pt ? it.title.slice(pt[0].length) : it.title, it.d, { prise: or ? prOf(or) : pt ? +pt[1] : 0, cam: or ? or.cam ? prCam(or) : '' : (pt && pt[2]) || '', t0: or ? prStart(or) : 0, ...(or && (or.marks || []).length ? { marks: or.marks.map(m => ({ ...m })) } : {}), dev: or ? or.dev : who, devId: or ? prDev(or) : 'rx-' + t.from, from: t.from, fromName: who, src: it.src, rx: t.tid });
      await put('video', { id: o.id, blob, thumb: it.thumb || '', at: Date.now(), how: 'reçue de ' + who });
      if (!(await vidCheck(o.id, blob.size))) { remove('rec', o); await del('video', o.id).catch(() => {}); throw new Error('rangement'); }
      for (const x of parts) await del('video', x.id);
    }
    await vtCall({ op: 'ack', from: t.from, tid: t.tid });
    vtBar(''); haptic(); refreshUI(true);
    toast('🎬 ' + (t.items.length > 1 ? t.items.length + ' vidéos reçues' : 'Vidéo reçue') + ' de ' + who + (t.items.some(it => !(songs.has(it.parent) || items.has(it.parent))) ? t.items.every(it => !(songs.has(it.parent) || items.has(it.parent))) ? ' (dans tes notes)' : ' (certaines dans tes notes)' : ''));
  }
  // morceaux d'envois expirés ou annulés
  for (const x of await all('video')) if (x.part && x.part.startsWith('rx.') && ![...keep].some(p => x.part.startsWith(p))) await del('video', x.id);
}
// Suivi par l'expéditeur, dans la fenêtre d'une vidéo
async function vtTrack(id, box) {
  const outs = vtOut().filter(t => t.items.some(it => it.src === id)); if (!outs.length) return;
  let tr = {}; try { const s = outs.filter(t => t.sent).map(t => t.tid); if (s.length) tr = (await vtCall({ op: 'track', tids: s })).track || {}; } catch (e) {}
  const lines = [];
  for (const t of outs) {
    if (!t.sent) { lines.push('⏳ Envoi en cours vers ' + t.to.map(u => esc(memberName(t.team, u))).join(', ')); continue; }
    const x = tr[t.tid]; if (x && x.gone) { if (Date.now() - t.sent > 7 * DAY || !x.pending.length) { t.drop = 1; vtOutSet(t); } }
    const pend = new Set(x ? x.pending : t.to);
    lines.push('Envoyée le ' + dShort(new Date(t.sent).toISOString().slice(0, 10)) + ' à ' + t.to.map(u => esc(memberName(t.team, u)) + (x ? pend.has(u) ? ' ⏳' : ' ✓' : '')).join(', '));
  }
  if (box.isConnected) box.innerHTML = lines.join('<br>');
}
addEventListener('online', () => vtRun());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') vtRun(); });
$('#it-rec').onclick = () => {
  if (rec) return stopRec();
  const c = curItem(); if (!c) return;
  partSheet(itemSt(c.it), 'Que vas-tu enregistrer ?', (part, v) => recToggle(withVoice(withPart(itemRecTitles(c)[0], part), v), newRec(c.it.id, c.it.team, '', part, v)));
};


// =====================================================================
// =====================  Mode scène  ==================================
// =====================================================================
// Plein écran, gros caractères, toujours sombre. On passe d'un chant à l'autre en balayant,
// avec les flèches, ou avec une pédale Bluetooth (touches Page suivante / précédente).
// L'écran reste allumé. Dans une équipe, un responsable peut « Diriger » : les autres membres
// en mode scène suivent alors automatiquement le chant en cours.
let wakeLock = null, stageCh = null, stageLead = false, stageFollow = true, stageLeadT = null, leaderSeen = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { const t = topNav(); if (!document.hidden && t && t.v === 'stage') keepAwake(true); });
function openStage(set, i = 0) {
  stageLead = false; stageFollow = true; leaderSeen = null;
  go('stage', { id: set.id, i });
  stageJoin(set);
  keepAwake(true);
  stagePart = null;
  if (pref('midiOn', '') === '1') midiInit().then(() => { midiSendSong(set.id, i); drawMidiTransport(); }).catch(() => {});
  try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => {}); } catch (e) {}
}
function closeStage() {
  stageArmed = false; stageScroll(false);
  if (M.src === 'stage') metroStop();
  keepAwake(false); stageLeave();
  if (stDocV) stDocV.clear();
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
}
function renderStage(t) {
  const set = sets.get(t.id), its = itemsOf(set.id);
  $('#st-set').textContent = clean(set.name || '') || 'Set';
  drawStageDoc(set);
  if (!its.length) {
    $('#st-pos').textContent = ''; $('#st-title').textContent = 'Aucun chant dans ce set'; html($('#st-prog'), '');
    for (const id of ['#st-key', '#st-orig', '#st-meta', '#st-lead-name', '#st-note', '#st-pnote', '#st-next']) $(id).textContent = '';
    html($('#st-pills'), ''); html($('#st-degs'), ''); $('#st-prev').disabled = $('#st-nextb').disabled = true;
    return;
  }
  t.i = Math.max(0, Math.min(t.i || 0, its.length - 1));
  const it = its[t.i], song = songs.get(it.songId), k = itemKey(it), nx = its[t.i + 1];
  $('#st-pos').textContent = 'Chant ' + (t.i + 1) + ' / ' + its.length + (secOf(its, t.i) ? ' · ' + secOf(its, t.i) : '');
  $('#st-title').textContent = itemTitle(it);
  $('#st-key').textContent = k ? keyLabel(k) : canEdit(set.team) ? '+ Ton' : '';
  $('#st-key').classList.toggle('tap', canEdit(set.team));
  const sv = itemVer(it);
  const tpi = instTr();
  $('#st-orig').textContent = [sv && 'version ' + (sv.name || ''), it.key && song && song.key && it.key !== song.key ? 'orig. ' + keyLabel(song.key) : '', tpi && k && keyIdx(k) != null ? '🎷 ' + tpi[0] + ' : ' + keyLabel(ROOTS[(keyIdx(k) + tpi[1]) % 12] + (/m$/.test(k) ? 'm' : '')) : ''].filter(Boolean).join(' · ');
  // arrangement : ma ligne (selon mes rôles) et courbe d'intensité
  if (song) { const a = arrOf(song, sv), mine = myRows(song.team, arrRows(song, a)), st0 = itemSt(it); html($('#st-arr'), (mine.length ? `<div class="stmy">${myLineHTML(st0, a, mine)}</div>` : '') + (lvlCurve(st0, a.lvl) ? `<div class="stcurve">${lvlCurve(st0, a.lvl, { h: 64 })}</div>` : '')); } else html($('#st-arr'), '');
  html($('#st-meta'), [song && song.bpm && song.bpm + ' BPM', song && song.sig, song && song.style].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')
    + (song && seqSummary(song) ? `<span class="stseq">🎛 ${esc(seqSummary(song))}</span>` : '') + (song && song.abseq && clean(song.abseq.note || '') ? `<span class="stseq">↳ ${esc(song.abseq.note)}</span>` : ''));
  html($('#st-prog'), its.map((x, i) => `<button class="${i < t.i ? 'done' : i === t.i ? 'on' : ''}" data-sti="${i}" type="button" aria-label="${esc(itemTitle(x))}"></button>`).join(''));
  html($('#st-pills'), pillsHTML(itemSt(it)) || ''); markStagePart();
  const dg = it.degs || {}, dparts = partsOf(itemSt(it)).filter(p => clean(dg[p] || ''));
  html($('#st-degs'), dparts.map(p => { const nm = degsToNames(dg[p], k); return `<div><span class="pill" style="--c:${partColor(p)}">${esc(p)}</span><span><b>${esc(dg[p])}</b>${nm ? `<small>${esc(nm)}</small>` : ''}</span></div>`; }).join(''));
  $('#st-lead-name').textContent = it.lead ? 'Lead : ' + it.lead : '';
  $('#st-note').textContent = it.note ? '↳ ' + it.note : '';
  const pn = [...[pnoteOf(it.id), song && pnoteOf(song.id)].filter(x => x && clean(x.text || '')).map(x => clean(x.text)), myPartsText(it), song && myPartsText(song)].filter(Boolean).join(' · ');
  $('#st-pnote').textContent = pn ? '✎ ' + pn : '';
  const ntr = nx && trans(itemKey(it), itemKey(nx));
  html($('#st-next'), nx ? `<small>Ensuite${ntr && ntr.lvl === 2 ? ` · <span class="sttrn">passage : ${esc(ntr.pivot)}</span>` : ''}</small><b>${esc(itemTitle(nx))}</b>${itemKey(nx) ? `<i>${esc(keyLabel(itemKey(nx)))}</i>` : ''}` : '<small>Fin du set</small><b>Dernier chant</b>');
  $('#st-prev').disabled = t.i === 0; $('#st-nextb').disabled = !nx;
  stageMetroSync();
  stageTimerTick();
  drawStageCp(set, it, song);
  const team = !!(set.team && user && stageCh);
  $('#st-lead').classList.toggle('hidden', !(team && canLead(set)));
  $('#st-lead').classList.toggle('on', stageLead);
  drawCues();
  $('#st-lead').textContent = stageLead ? 'Je dirige ✓' : 'Diriger';
  const leading = leaderSeen && Date.now() - leaderSeen.at < 12000 && !stageLead;
  $('#st-follow').classList.toggle('hidden', !(team && leading));
  $('#st-follow').classList.toggle('on', stageFollow);
  $('#st-follow').textContent = stageFollow ? 'Je suis ✓' : 'Suivre';
  $('#st-leader').classList.toggle('hidden', !leading);
  $('#st-leader').textContent = leading ? (memberName(set.team, leaderSeen.by)) + ' dirige le set' + (stageFollow ? '' : ' (tu ne suis pas)') : '';
}
// ---------- Minuteur du mode scène ----------
// Temps écoulé depuis le début du set et pour le chant en cours, comparés aux durées prévues
// (durée de la fiche du chant). Gardé par set sur l'appareil (survit à une fermeture), oublié
// après 6 h. Toucher le minuteur : démarrer, pause, remise à zéro.
const stTimerKey = id => 'stTimer:' + id;
function stTimerGet(id) { try { const o = JSON.parse(pref(stTimerKey(id), 'null')); if (o && Date.now() - o.start > 6 * 3600000) return null; return o; } catch (e) { return null; } }
function stTimerSet(id, o) { setPref(stTimerKey(id), o ? JSON.stringify(o) : 'null'); }
const stNow = o => o.paused ? o.paused : Date.now();
const fmtT = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
let stTimerT = 0, stOverBuzz = '';
function drawStageTimer() {
  const t = topNav(), b = $('#st-timer');
  if (!t || t.v !== 'stage') { clearInterval(stTimerT); stTimerT = 0; return; }
  const its = itemsOf(t.id), o = stTimerGet(t.id);
  if (!o) { b.className = 'sttimer idle'; b.innerHTML = '<span>⏱ Minuteur</span>'; b.title = 'Démarrer le minuteur'; return; }
  // changement de chant : le minuteur du chant repart de zéro
  if (o.songI !== t.i) { o.songI = t.i; o.songStart = stNow(o); o.songPaused = 0; stTimerSet(t.id, o); }
  const now = stNow(o), total = (now - o.start - (o.pausedTotal || 0)) / 1000, song = (now - o.songStart - (o.songPaused || 0)) / 1000;
  const it = its[t.i], dur = it ? +((songs.get(it.songId) || {}).dur || 0) : 0;
  const planned = its.reduce((n, x) => n + +((songs.get(x.songId) || {}).dur || 0), 0);
  const before = its.slice(0, t.i).map(x => +((songs.get(x.songId) || {}).dur || 0));
  // avance / retard : temps passé avant ce chant comparé aux durées prévues des chants précédents
  let drift = '';
  if (before.length && before.every(Boolean)) {
    const d = (total - song) - before.reduce((a, c) => a + c, 0);
    if (Math.abs(d) >= 30) drift = `<em class="${d > 0 ? 'late' : 'early'}">${d > 0 ? '+' + fmtT(d) + ' de retard' : fmtT(-d) + ' d\'avance'}</em>`;
  }
  const over = dur && song > dur, way = dur && song > dur + 30;
  b.className = 'sttimer' + (o.paused ? ' paused' : '') + (way ? ' way' : over ? ' over' : '');
  html(b, `<span class="tt"><small>Set</small><b>${fmtT(total)}</b>${planned ? `<small>/ ${fmtT(planned)}</small>` : ''}</span>${drift}<span class="ts"><small>Ce chant</small><b>${fmtT(song)}</b>${dur ? `<small>/ ${fmtT(dur)}</small>` : ''}</span>${o.paused ? '<i>⏸</i>' : ''}`);
  // petite vibration quand le chant dépasse sa durée prévue (une fois par chant)
  const k = t.id + ':' + t.i;
  if (over && !o.paused && stOverBuzz !== k) { stOverBuzz = k; try { navigator.vibrate && navigator.vibrate([30, 60, 30]); } catch (e) {} }
}
function stageTimerTick() { if (!stTimerT) stTimerT = setInterval(drawStageTimer, 1000); drawStageTimer(); }
$('#st-timer').onclick = () => {
  const t = topNav(); if (!t || t.v !== 'stage') return;
  const o = stTimerGet(t.id);
  if (!o) { const n = Date.now(); stTimerSet(t.id, { start: n, pausedTotal: 0, songI: t.i, songStart: n, songPaused: 0, paused: 0 }); haptic(); toast('Minuteur lancé'); drawStageTimer(); return; }
  const sh = sheet('<p>Minuteur</p><button class="ok tp"></button><button class="alt tsong">Repartir de zéro pour ce chant</button><button class="danger tz">Remettre le set à zéro</button><button class="alt toff">Arrêter le minuteur</button><small>Les durées prévues viennent du champ « Durée » de chaque fiche de chant.</small><button class="cancel">Fermer</button>');
  sh.querySelector('.tp').textContent = o.paused ? '▶ Reprendre' : '⏸ Pause';
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('cancel')) return;
    const n = Date.now();
    if (b.classList.contains('tp')) { if (o.paused) { o.pausedTotal += n - o.paused; o.songPaused = (o.songPaused || 0) + n - o.paused; o.paused = 0; } else o.paused = n; stTimerSet(t.id, o); }
    else if (b.classList.contains('tsong')) { o.songStart = stNow(o); o.songPaused = 0; stTimerSet(t.id, o); stOverBuzz = ''; }
    else if (b.classList.contains('tz')) stTimerSet(t.id, { start: n, pausedTotal: 0, songI: t.i, songStart: n, songPaused: 0, paused: 0 });
    else if (b.classList.contains('toff')) stTimerSet(t.id, null);
    else return;
    sh.remove(); haptic(); drawStageTimer();
  });
};
function stageGo(d, abs) {
  const t = topNav(); if (!t || t.v !== 'stage') return;
  const n = itemsOf(t.id).length; if (!n) return;
  const i = Math.max(0, Math.min(n - 1, abs != null ? abs : (t.i || 0) + d));
  if (i === t.i) return;
  t.i = i; stageScroll(false); stagePart = null;
  midiSendSong(t.id, i);
  const m = document.querySelector('.stmain'); m.classList.add('fade');
  setTimeout(() => { render(); m.classList.remove('fade'); m.scrollTop = 0; }, 120);
  if (stageLead && abs == null) stageSend();
}
$('#st-prev').onclick = () => stageGo(-1);
$('#st-prog').addEventListener('click', e => { const b = e.target.closest('[data-sti]'); if (b) { stageGo(0, +b.dataset.sti); if (stageLead) setTimeout(stageSend, 150); } });
$('#st-nextb').onclick = () => stageGo(1);
{
  let sx = null, sy = 0;
  $('#stage').addEventListener('touchstart', e => { if (e.target.closest('#st-doc, .stdiv')) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $('#stage').addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) stageGo(dx < 0 ? 1 : -1);
  });
}
document.addEventListener('keydown', e => {
  const t = topNav(); if (!t || t.v !== 'stage' || document.querySelector('.sheet:not(.ytminimode):not(.floatmini)')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); stageGo(1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); stageGo(-1); }
  else if (e.key === 'Escape') goBack();
});
// Peut diriger le mode scène : les responsables, et les membres choisis par un responsable
const canLead = set => !!(set && set.team && user && (canEdit(set.team) || (members || []).some(m => m.team_id === set.team && m.user_id === user.id && m.can_lead)));
// Diriger / suivre (diffusion en temps réel entre les membres de l'équipe en mode scène)
function stageJoin(set) {
  stageLeave();
  if (!sb || !user || !set.team) return;
  try {
    stageCh = sb.channel('stage-' + set.id, { config: { broadcast: { self: false } } })
      // repère du leader : affiché tout de suite (sans recalculer l'écran), puis accusé de réception
      .on('broadcast', { event: 'cue' }, ({ payload }) => {
        if (!payload || !payload.c) return;
        showCue(payload); midiCue(payload.c);
        try { stageCh.send({ type: 'broadcast', event: 'ack', payload: { id: payload.id, by: user.id } }); } catch (e) {}
      })
      .on('broadcast', { event: 'ack' }, ({ payload }) => { if (payload) cueAck(payload); })
      .on('broadcast', { event: 'part' }, ({ payload }) => { if (payload && stageFollow) showStagePart(payload.item, payload.k); })
      .on('broadcast', { event: 'pos' }, ({ payload }) => {
        const t = topNav(); if (!t || t.v !== 'stage' || t.id !== set.id || !payload) return;
        leaderSeen = { by: payload.by, at: Date.now() };
        if (stageLead && payload.by !== user.id) { stageLead = false; clearInterval(stageLeadT); } // un autre responsable a pris la main
        if (stageFollow && !stageLead) {
          const its = itemsOf(set.id), i = its.findIndex(x => x.id === payload.item);
          const target = i >= 0 ? i : payload.i;
          if (typeof target === 'number' && target !== t.i) { stageGo(0, target); return; }
        }
        render();
      })
      .subscribe();
  } catch (e) { stageCh = null; }
}
function stageLeave() {
  clearInterval(stageLeadT); stageLeadT = null; stageLead = false;
  if (stageCh) { try { sb.removeChannel(stageCh); } catch (e) {} stageCh = null; }
}
// ---------- Repères du leader (en direct) ----------
const CUES = [['again', '↺', 'Encore le refrain'], ['repeat', '×2', 'Encore une fois'], ['bridge', '⤴', 'Au pont'], ['verse', '↩', 'Au couplet'], ['up', '▲', 'On monte'], ['down', '▼', 'On redescend'], ['voices', '🎤', 'Que les voix'], ['slow', '🐢', 'On ralentit'], ['tag', '🏷', 'Tag'], ['end', '■', 'On finit']];
const cueSent = new Map(); let cueT = 0;
function drawCues() {
  const t = topNav(), set = t && sets.get(t.id);
  const on = !!(stageLead && stageCh && set && set.team);
  $('#st-cues').classList.toggle('hidden', !on);
  if (on && !$('#st-cues').children.length) $('#st-cues').innerHTML = CUES.map(([k, i, l]) => `<button type="button" data-cue="${k}"><b>${i}</b><span>${l}</span></button>`).join('') + '<small class="cuest"></small>';
}
function sendCue(k) {
  const c = CUES.find(x => x[0] === k); if (!c || !stageCh) return;
  midiCue(k);
  const id = uid(), t = topNav();
  cueSent.clear(); cueSent.set(id, { at: performance.now(), acks: new Map(), label: c[2] });
  const m = members.find(x => user && x.user_id === user.id && t && sets.get(t.id) && x.team_id === sets.get(t.id).team);
  try { const r = stageCh.send({ type: 'broadcast', event: 'cue', payload: { id, c: k, by: user.id, name: (m && m.name) || '' } }); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
  const b = $('#st-cues').querySelector(`[data-cue="${k}"]`); if (b) { b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 900); }
  $('#st-cues .cuest').textContent = '« ' + c[2] + ' » envoyé…';
  clearTimeout(cueT); cueT = setTimeout(() => { const s0 = cueSent.get(id); if (s0 && !s0.acks.size) $('#st-cues .cuest').textContent = '« ' + c[2] + ' » : personne n\'a encore reçu (en mode scène ?)'; }, 2500);
}
function cueAck(p) {
  const s0 = cueSent.get(p.id); if (!s0 || s0.acks.has(p.by)) return;
  s0.acks.set(p.by, performance.now() - s0.at);
  // aller-retour mesuré ; le repère met environ la moitié pour arriver
  const ms = [...s0.acks.values()].sort((a, b) => a - b), med = ms[Math.floor(ms.length / 2)];
  $('#st-cues .cuest').textContent = '« ' + s0.label + ' » reçu par ' + s0.acks.size + ' · ' + (med / 2000).toFixed(2).replace('.', ',') + ' s';
}
let cueHideT = 0;
function showCue(p) {
  const c = CUES.find(x => x[0] === p.c); if (!c) return;
  const el = $('#st-cue');
  el.innerHTML = `<b>${c[1]}</b><span>${esc(c[2])}</span><small>${esc(p.name || 'Le leader')} · à l'instant</small>`;
  el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
  try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) {}
  clearTimeout(cueHideT); cueHideT = setTimeout(() => el.classList.add('hidden'), 4500);
}
$('#st-cue').addEventListener('click', () => $('#st-cue').classList.add('hidden'));
// le repère part dès que le doigt touche le bouton (plus rapide que d'attendre le relâchement)
$('#st-cues').addEventListener('pointerdown', e => { const b = e.target.closest('[data-cue]'); if (!b) return; e.preventDefault(); sendCue(b.dataset.cue); });
function stageSend() {
  const t = topNav(); if (!stageCh || !t || t.v !== 'stage') return;
  const it = itemsOf(t.id)[t.i];
  try { const r = stageCh.send({ type: 'broadcast', event: 'pos', payload: { i: t.i, item: it && it.id, by: user.id } }); if (r && r.catch) r.catch(() => {}); } catch (e) {}
}
$('#st-lead').onclick = () => {
  stageLead = !stageLead;
  clearInterval(stageLeadT);
  if (stageLead) { stageSend(); stageLeadT = setInterval(stageSend, 4000); toast('Tu diriges : les membres en mode scène suivent ton défilement.'); }
  render();
};
$('#st-follow').onclick = () => {
  stageFollow = !stageFollow;
  render();
};
setInterval(() => { const t = topNav(); if (t && t.v === 'stage' && leaderSeen) render(); }, 5000);
$('#set-play').onclick = () => { const s = curSet(); if (s) openStage(s, 0); };

// =====================================================================
// =====================  Partage d'un set  ============================
// =====================================================================
// Texte du set à partager. wa = mise en forme WhatsApp (*gras*, _italique_) ; sinon texte simple.
function setText(set, wa = true) {
  const B = t => wa ? '*' + t + '*' : t, It = t => wa ? '_' + t + '_' : t;
  const its = itemsOf(set.id), d = dParse(set.date);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const sep = '━━━━━━━━━━━━━━';
  const L = ['🎵 ' + B((clean(set.name || '') || 'Set').toUpperCase())];
  if (d) L.push('📅 ' + cap(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })));
  L.push('🎶 ' + setSummary(set), sep, '');
  its.forEach((it, i) => {
    const song = songs.get(it.songId), k = itemKey(it), st = itemSt(it);
    if (i) L.push('');
    if (clean(it.sec || '')) L.push('▬▬ ' + B(clean(it.sec).toUpperCase()) + ' ▬▬', '');
    L.push(B((i + 1) + '. ' + itemTitle(it)));
    const keyTxt = k ? keyLabel(k) + (it.key && song && song.key && it.key !== song.key ? ' ' + It('(orig. ' + keyLabel(song.key) + ')') : '') : '';
    const meta = [keyTxt, song && song.bpm && song.bpm + ' BPM', song && song.sig, song && song.style].filter(Boolean).join(' · ');
    if (meta) L.push('♪ ' + meta);
    if (st.length) L.push('▸ ' + st.map(x => secLabel(x) + (x.x > 1 ? ' ×' + x.x : '') + (x.i ? ' ' + It('(' + x.i + ')') : '')).join(' → '));
    if (it.lead) L.push('• Lead : ' + it.lead);
    if (it.note) L.push('↳ ' + It(it.note));
  });
  if (!its.length) L.push(It('Aucun chant pour l\'instant.'));
  const yt = setYtIds(set);
  if (yt.length) L.push('', sep, '▶ ' + B('Playlist YouTube'), ytWatch(yt));
  if (clean(set.notes || '')) L.push('', sep, '✎ ' + B('Notes'), set.notes.trim());
  return L.join('\n');
}
function printSet(set, withCp) {
  const its = itemsOf(set.id), d = dParse(set.date);
  html($('#print'), `<h1>${esc(clean(set.name || '') || 'Set')}</h1><p class="sub">${esc([d && d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), setSummary(set)].filter(Boolean).join(' · '))}</p>`
    + its.map((it, i) => {
      const song = songs.get(it.songId), k = itemKey(it);
      const meta = [it.key && song && song.key && it.key !== song.key && 'orig. ' + keyLabel(song.key), song && song.bpm && song.bpm + ' BPM', song && song.sig, song && song.style, it.lead && 'Lead : ' + it.lead].filter(Boolean).join(' · ');
      return (clean(it.sec || '') ? `<h3 class="psec">${esc(it.sec)}</h3>` : '') + `<div class="it"><span class="n">${i + 1}</span><div class="b"><div><span class="t">${esc(itemTitle(it))}</span>${k ? `<span class="k">${esc(keyLabel(k))}</span>` : ''}</div>${meta ? `<div class="m">${esc(meta)}</div>` : ''}${pillsHTML(itemSt(it))}${it.note ? `<div class="m">↳ ${esc(it.note)}</div>` : ''}</div></div>`;
    }).join('') + (clean(set.notes || '') ? `<div class="notes"><b>Notes :</b> ${esc(set.notes.trim())}</div>` : '')
    // PDF complet : ensuite une page par chant, avec paroles et accords dans la tonalité du jour
    + (withCp ? its.map((it, i) => {
      const song = songs.get(it.songId); if (!song) return '';
      const st = cpState({ id: song.id, item: it.id }), k = itemKey(it);
      const dg = it.degs || {}, dparts = partsOf(itemSt(it)).filter(p => clean(dg[p] || ''));
      const meta = [song.artist, k && 'Tonalité : ' + keyLabel(k) + (song.key && k !== song.key ? ' (orig. ' + keyLabel(song.key) + ')' : ''), song.bpm && song.bpm + ' BPM', song.sig, it.lead && 'Lead : ' + it.lead].filter(Boolean).join(' · ');
      return `<section class="pcs">${secOf(its, i) ? `<p class="pm">${esc(secOf(its, i))}</p>` : ''}<h2><span>${i + 1}</span>${esc(itemTitle(it))}</h2>${meta ? `<p class="pm">${esc(meta)}</p>` : ''}${pillsHTML(itemSt(it)) || ''}`
        + (it.note ? `<p class="pn">↳ ${esc(it.note)}</p>` : '')
        + (dparts.length ? `<div class="pdg">${dparts.map(p => `<div><b>${esc(p)}</b> ${esc(dg[p])}${degsToNames(dg[p], k) ? ` <i>(${esc(degsToNames(dg[p], k))})</i>` : ''}</div>`).join('')}</div>` : '')
        + (clean(st.text) ? `<div class="cpout">${renderChordPro(st.text, { semis: st.semis, flats: st.flats, mode: 'lyrics', key: st.base })}</div>` : '<p class="pm">Pas encore de paroles ni d\'accords pour ce chant.</p>')
        + '</section>';
    }).join('') : ''));
  setTimeout(() => window.print(), 80);
}
// Envoi groupé des enregistrements d'un set (chant par chant), à cocher
function setRecsShare(set) {
  const chips = [];
  itemsOf(set.id).forEach((it, i) => {
    for (const r of recsOf(it.id).filter(x => !x.deleted)) chips.push({ dataset: { id: r.id, d: String(r.d || 0), title: (i + 1) + '. ' + (clean(r.title || '') || itemTitle(it)) } });
  });
  if (!chips.length) { toast('Aucun enregistrement dans ce set pour l\'instant.'); return; }
  bulkShare(chips, 'Envoyer les enregistrements du set');
}
$('#set-share').onclick = () => {
  const set = curSet(); if (!set) return;
  let wa = pref('shareFmt', 'wa') === 'wa';
  const sh = sheet('<p>Partager le set</p><div class="seg"><button data-f="wa">WhatsApp</button><button data-f="txt">Texte simple</button></div><pre class="preview"></pre><button class="ok send">Envoyer (WhatsApp, SMS…)</button><div class="mnu">'
    + mnuBtn('copy', ICO.copy, 'Copier le texte') + mnuBtn('recsall', ICO.mic, 'Envoyer des enregistrements', 'Les audios des chants du set, à cocher') + mnuBtn('pdf', ICO.doc, 'PDF : liste du set') + mnuBtn('pdfcp', ICO.doc, 'PDF : avec paroles et accords') + mnuBtn('sndb', SPK, 'Fiche pour le son', 'Qui joue, les entrées et le déroulé')
    + '</div><div class="rolink"></div><button class="cancel">Fermer</button>');
  drawRoLink(sh.querySelector('.rolink'), set);
  sh.querySelector('.recsall').onclick = () => { sh.remove(); setRecsShare(set); };
  const text = () => setText(set, wa);
  const draw = () => {
    sh.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', (x.dataset.f === 'wa') === wa));
    // Aperçu : le gras et l'italique sont montrés comme WhatsApp les affichera
    const t = esc(text());
    sh.querySelector('.preview').innerHTML = wa ? t.replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_/g, '$1<i>$2</i>') : t;
  };
  draw();
  sh.querySelector('.send').classList.toggle('hidden', !navigator.share);
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { wa = b.dataset.f === 'wa'; setPref('shareFmt', wa ? 'wa' : 'txt'); draw(); }
    else if (b.classList.contains('send')) navigator.share({ text: text() }).catch(() => {});
    else if (b.classList.contains('copy')) {
      try { await navigator.clipboard.writeText(text()); toast('Texte copié : colle-le dans WhatsApp ou un SMS.'); }
      catch (er) { const r = document.createRange(); r.selectNodeContents(sh.querySelector('.preview')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Texte sélectionné : copie-le.'); }
    } else if (b.classList.contains('pdf')) { sh.remove(); printSet(set); }
    else if (b.classList.contains('pdfcp')) { sh.remove(); printSet(set, true); }
    else if (b.classList.contains('sndb')) { sh.remove(); sndSheet(set); }
  });
};

// ---------- Lien de lecture (sans compte) ----------
// Le set reçoit un jeton secret ; la fonction « shared_set » du serveur ne renvoie le set qu'à
// qui connaît ce jeton. « Arrêter le partage » efface le jeton : l'ancien lien ne marche plus.
const roUrl = set => location.origin + location.pathname + '#lire=' + set.shareToken;
function newToken() { const a = new Uint8Array(24); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 56]).join(''); }
function drawRoLink(box, set) {
  const ed = canEdit(set.team), on = !!set.shareToken;
  box.innerHTML = '<h4>Lien de lecture (sans compte)</h4>' + (on
    ? `<div class="rourl"></div><div class="row2"><button class="alt rocopy">Copier le lien</button>${navigator.share ? '<button class="alt rosend">Envoyer</button>' : ''}</div>${ed ? '<button class="alt rostop">Arrêter le partage</button>' : ''}<small class="rohelp">Toute personne qui a ce lien voit le set (chants, tonalités, structures, paroles et accords), sans pouvoir le modifier ni écouter les enregistrements.</small>`
    : ed ? '<button class="alt romake">Créer un lien de lecture</button><small class="rohelp">Pour un musicien invité, un pasteur… : ils voient le set sans créer de compte.</small>' : '<small class="rohelp">Pas de lien de lecture pour ce set.</small>');
  if (on) box.querySelector('.rourl').textContent = roUrl(set);
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('romake')) {
      if (!user) { toast('Connecte-toi (Réglages) pour créer un lien : le set doit être en ligne.'); return; }
      edit('set', set, { shareToken: newToken() }); drawRoLink(box, set); syncSoon(50);
      toast('Lien créé : il fonctionne dès que le set est synchronisé (quelques secondes).');
    } else if (b.classList.contains('rocopy')) {
      try { await navigator.clipboard.writeText(roUrl(set)); toast('Lien copié.'); } catch (er) { const r = document.createRange(); r.selectNodeContents(box.querySelector('.rourl')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Lien sélectionné : copie-le.'); }
    } else if (b.classList.contains('rosend')) navigator.share({ title: clean(set.name || '') || 'Set', url: roUrl(set) }).catch(() => {});
    else if (b.classList.contains('rostop')) ask('Arrêter le partage ? L\'ancien lien ne fonctionnera plus.', () => { edit('set', set, { shareToken: '' }); drawRoLink(box, set); syncSoon(50); toast('Partage arrêté.'); }, 'Arrêter le partage');
  };
}
// Page de lecture ouverte depuis un lien #lire=…
function splashOff() { const sp = $('#splash'); if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 220); } }
async function openShared(token) {
  document.body.classList.add('rmode');
  const box = $('#shared'); box.classList.remove('hidden');
  html($('#sh-body'), '<p class="empty-st">Chargement du set…</p>'); splashOff();
  let d = null;
  try { const r = await sb.rpc('shared_set', { p_token: token }); if (r.error) throw r.error; d = typeof r.data === 'string' ? JSON.parse(r.data) : r.data; }
  catch (e) { html($('#sh-body'), '<p class="empty-st">Impossible de charger le set. Vérifie ta connexion Internet.</p>'); return; }
  if (!d || !d.set) { html($('#sh-body'), '<p class="empty-st">Ce lien n\'est plus valable : le partage a été arrêté ou le set supprimé.</p>'); return; }
  const st = d.set, dd = dParse(st.date);
  document.title = (clean(st.name || '') || 'Set') + ' – Sets & Notes';
  $('#sh-title').textContent = clean(st.name || '') || 'Set';
  $('#sh-meta').textContent = [dd && dLong(st.date), st.time && st.time.replace(':', 'h'), st.place].filter(Boolean).join(' · ');
  const its = d.items || [], sgs = d.songs || {};
  let mode = pref('roMode', 'lyrics');
  const draw = () => {
    html($('#sh-body'), (clean(st.notes || '') ? `<div class="shnotes">${esc(st.notes)}</div>` : '')
      + `<div class="seg small shmode"><button data-rm="lyrics" class="${mode === 'lyrics' ? 'on' : ''}">Paroles + accords</button><button data-rm="grid" class="${mode === 'grid' ? 'on' : ''}">Grille</button><button data-rm="deg" class="${degOn() ? 'on' : ''}">Degrés</button></div>`
      + its.map((it, i) => {
        const sg = sgs[it.songId] || {}, base = sg.key || '', k = it.key || base;
        const struct = it.struct || sg.struct || [];
        const text = clean(it.chordpro || '') ? it.chordpro : sg.chordpro || '';
        const semis = base && k && keyIdx(base) != null && keyIdx(k) != null ? (((keyIdx(k) - keyIdx(base)) % 12) + 18) % 12 - 6 : 0;
        const vids = (Array.isArray(sg.videos) ? sg.videos.map(v => v.id) : []).concat(String(sg.links || '').split('\n').map(ytId).filter(Boolean));
        const yt = it.video && vids.includes(it.video) ? it.video : vids[0];
        const degs = it.degs || {}, dparts = partsOf(struct).filter(p => clean(degs[p] || ''));
        return `<article class="shitem"><header><span class="num">${i + 1}</span><div><h3>${esc(clean(sg.title || it.title || '') || 'Chant')}</h3><p>${esc([sg.artist, sg.bpm && sg.bpm + ' BPM', sg.sig, it.lead && 'Lead : ' + it.lead].filter(Boolean).join(' · '))}</p></div>${k ? `<span class="key">${esc(keyLabel(k))}</span>` : ''}</header>`
          + (struct.length ? pillsHTML(struct) : '') + (it.note ? `<p class="shnote">↳ ${esc(it.note)}</p>` : '')
          + (dparts.length ? `<div class="shdegs">${dparts.map(p => { const nm = degsToNames(degs[p], k); return `<div><span class="pill" style="--c:${partColor(p)}">${esc(p)}</span><b>${esc(degs[p])}</b>${nm ? `<small>${esc(nm)}</small>` : ''}</div>`; }).join('')}</div>` : '')
          + `<div class="shbtns">${clean(text) ? `<button data-open="${i}">Paroles et accords</button>` : ''}${yt ? `<a href="${ytView(esc(yt))}" target="_blank" rel="noopener">▶ YouTube</a>` : ''}</div>`
          + (clean(text) ? `<div class="cpout shcp hidden" data-cp="${i}">${renderChordPro(text, { semis, flats: useFlats(k), mode: mode === 'grid' ? 'grid' : 'lyrics', key: base })}</div>` : '')
          + '</article>';
      }).join('') + '<p class="shfoot">Partagé avec Sets &amp; Notes · lecture seule</p>');
  };
  draw();
  $('#sh-body').onclick = e => {
    const o = e.target.closest('[data-open]');
    if (o) { const c = $('#sh-body').querySelector(`[data-cp="${o.dataset.open}"]`); c.classList.toggle('hidden'); o.classList.toggle('on', !c.classList.contains('hidden')); return; }
    const m = e.target.closest('[data-rm]'); if (!m) return;
    const opened = [...$('#sh-body').querySelectorAll('.shcp:not(.hidden)')].map(x => x.dataset.cp);
    if (m.dataset.rm === 'deg') setPref('cpDeg', degOn() ? '0' : '1'); else { mode = m.dataset.rm; setPref('roMode', mode); }
    draw(); for (const i of opened) { const c = $('#sh-body').querySelector(`[data-cp="${i}"]`); if (c) c.classList.remove('hidden'); const b = $('#sh-body').querySelector(`[data-open="${i}"]`); if (b) b.classList.add('on'); }
  };
}

// =====================================================================
// ==========  Fonctionnement sans Internet (service worker)  ==========
// =====================================================================
// L'app elle-même est gardée sur l'appareil : elle s'ouvre aussitôt, sans attendre le réseau (voir sw.js).
// Les modifications faites hors ligne sont envoyées au retour du réseau.
const SW = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol) ? navigator.serviceWorker : null;
if (SW) SW.register('sw.js').catch(e => console.warn('hors ligne indisponible', e));
const APP_V = +((document.querySelector('.ver') || {}).textContent || '').replace(/\D/g, '') || 0;
// Nouvelle version (déjà téléchargée en entier par sw.js) : si on n'a encore rien touché depuis l'ouverture,
// elle s'affiche toute seule ; sinon une barre la propose (l'app installée peut rester ouverte des jours).
let handled = false; // quelque chose a été touché depuis l'ouverture
for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, () => { handled = true; }, { once: true, capture: true, passive: true });
function newVersion(v, hard) {
  if (!(v > APP_V) || document.querySelector('.updbar')) return;
  let once = true; try { once = sessionStorage.getItem('autoUpd') !== String(v); if (once) sessionStorage.setItem('autoUpd', String(v)); } catch (e) { once = false; }
  if (once && !hard && !handled && !document.hidden && performance.now() < 20000 && !rec && !playing && !nav.length && !document.querySelector('.sheet')) { location.reload(); return; }
  const bar = document.createElement('div'); bar.className = 'updbar';
  bar.innerHTML = `<span>Nouvelle version disponible (v${v})</span><button type="button">Mettre à jour</button>`;
  bar.querySelector('button').onclick = async () => {
    await flush();
    if (hard) { try { for (const k of await caches.keys()) if (/^sets-v/.test(k)) await caches.delete(k); } catch (e) {} } // la copie gardée est restée ancienne : on repart du réseau
    location.reload();
  };
  document.body.append(bar);
}
if (SW) {
  SW.addEventListener('message', e => { if (e.data && e.data.type === 'version') newVersion(e.data.v); });
  setTimeout(() => { if (SW.controller) SW.controller.postMessage({ type: 'version?' }); }, 1500);
}
let lastCheck = 0;
async function checkUpdate() {
  if (!/^https?:$/.test(location.protocol) || !navigator.onLine || Date.now() - lastCheck < 60000 || document.querySelector('.updbar')) return;
  lastCheck = Date.now();
  try {
    const r = SW && await SW.getRegistration(); if (r) r.update().catch(() => {}); // sw.js a changé → il télécharge la nouvelle version, puis nous prévient
    const t = await (await fetch('index.html?check=' + Date.now(), { cache: 'no-store' })).text(), v = +((t.match(/· v(\d+)/) || [])[1] || 0);
    if (v > APP_V) { if (r && r.active) setTimeout(() => newVersion(v, true), 60000); else newVersion(v); } // pas prévenu au bout d'une minute : on la propose quand même
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkUpdate(); applySeason(); } });
addEventListener('online', checkUpdate);
setInterval(checkUpdate, 15 * 60000);
setTimeout(checkUpdate, 1200);


// =====================================================================
// =====================  Métronome  ===================================
// =====================================================================
// Son généré sur l'appareil (Web Audio) avec une programmation en avance des « clics » pour un
// tempo régulier. Premier temps de la mesure accentué. 6/8 et 12/8 : battue à la noire pointée.
const beatsOf = sig => ({ '3/4': 3, '2/4': 2, '6/8': 2, '12/8': 4 })[sig] || 4;
const M = { ctx: null, on: false, src: '', bpm: 100, beats: 4, beat: 0, next: 0, timer: null, onBeat: null };
function metroStart(bpm, beats, onBeat, src) {
  metroStop();
  // iPhone / iPad : jouer le son même si le bouton silencieux est activé
  if (!micBusy()) audioSess('playback');
  const AC = window.AudioContext || window.webkitAudioContext;
  try { if (AC && !M.ctx) M.ctx = new AC(); if (M.ctx && M.ctx.state !== 'running') M.ctx.resume(); } catch (e) { M.ctx = null; }
  Object.assign(M, { on: true, src, bpm, beats, beat: 0, onBeat, next: M.ctx ? M.ctx.currentTime + 0.08 : 0 });
  if (!M.ctx) { // pas de son possible : clignotement seul
    M.timer = setInterval(() => { onBeat && onBeat(M.beat); M.beat = (M.beat + 1) % M.beats; }, 60000 / bpm);
    return;
  }
  const tick = () => {
    if (!M.on) return;
    while (M.next < M.ctx.currentTime + 0.12) {
      const b = M.beat, t = M.next;
      metroClick(t, b === 0 && M.beats > 1);
      setTimeout(() => { if (M.on && M.onBeat === onBeat && onBeat) onBeat(b); }, Math.max(0, (t - M.ctx.currentTime) * 1000));
      M.next += 60 / M.bpm; M.beat = (M.beat + 1) % M.beats;
    }
  };
  tick(); M.timer = setInterval(tick, 25);
}
function metroClick(t, acc) {
  const c = M.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.value = acc ? 1760 : 1100;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(acc ? 0.9 : 0.5, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.08);
}
function metroStop() {
  clearInterval(M.timer); M.timer = null; M.on = false; M.onBeat = null; M.src = '';
  // moteur son mis en veille : il ne garde pas la sortie audio (écouteurs Bluetooth) occupée
  try { if (M.ctx && M.ctx.state === 'running') M.ctx.suspend(); } catch (e) {}
  document.querySelectorAll('.beats i, .stbeat i').forEach(i => i.classList.remove('on'));
  drawMetroBtns();
}
function drawBeats(el, n, b) {
  if (!el) return;
  if (el.children.length !== n) el.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === 0 && n > 1 ? 'acc' : ''}"></i>`).join('');
  [...el.children].forEach((x, i) => x.classList.toggle('on', i === b));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && M.on) { stageArmed = false; metroStop(); } });
function drawMetroBtns() {
  const lbl = s => `<b>Métronome</b>${s && s.bpm ? `<small>${esc(s.bpm)} BPM${s.sig ? ' · ' + esc(s.sig) : ''}</small>` : ''}`;
  const s = curSong(); if (s) html($('#s-metro'), lbl(s));
  const c = curItem(); if (c) html($('#it-metro'), lbl(c.song));
  const t = topNav();
  if (t && t.v === 'stage') {
    const sg = stageSong();
    $('#st-metro').classList.toggle('hidden', !(sg && +sg.bpm));
    $('#st-metro').classList.toggle('on', M.on && M.src === 'stage');
    $('#st-metro').textContent = '♩ ' + ((sg && sg.bpm) || '');
    if (!(M.on && M.src === 'stage')) $('#st-beat').innerHTML = '';
  }
}
function metroSheet(song) {
  if (!song) { toast('Ce chant n\'est plus dans la bibliothèque.'); return; }
  const ed = canEdit(song.team);
  let bpm = +song.bpm || 100;
  const beats = beatsOf(song.sig);
  const sh = sheet(`<p></p><div class="mtempo"><span class="v"></span><small>BPM · ${esc(song.sig || '4/4')}</small></div><div class="beats"></div>`
    + '<div class="mrow"><button data-d="-5">−5</button><button data-d="-1">−1</button><button class="tap">Taper</button><button data-d="1">+1</button><button data-d="5">+5</button></div>'
    + '<button class="ok mgo">Démarrer</button>' + (ed ? '<button class="alt save hidden">Enregistrer ce tempo dans la fiche</button>' : '') + '<button class="cancel">Fermer</button>');
  sh.querySelector('p').textContent = 'Métronome — ' + (clean(song.title || '') || 'Chant');
  const beatsEl = sh.querySelector('.beats');
  const upd = () => {
    sh.querySelector('.v').textContent = bpm;
    const sv = sh.querySelector('.save'); if (sv) sv.classList.toggle('hidden', String(bpm) === String(song.bpm || ''));
    sh.querySelector('.mgo').textContent = M.on && M.src === 'sheet' ? 'Arrêter' : 'Démarrer';
  };
  drawBeats(beatsEl, beats, -1); upd();
  let taps = [];
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.d) { bpm = Math.max(30, Math.min(300, bpm + +b.dataset.d)); M.bpm = bpm; }
    else if (b.classList.contains('tap')) {
      // Tempo au doigt : moyenne des derniers intervalles entre les touchers
      const now = performance.now(); taps = taps.filter(x => now - x < 2500); taps.push(now);
      if (taps.length >= 2) { const k = taps.slice(-5); bpm = Math.max(30, Math.min(300, Math.round(60000 * (k.length - 1) / (k[k.length - 1] - k[0])))); M.bpm = bpm; }
    }
    else if (b.classList.contains('mgo')) { if (M.on && M.src === 'sheet') metroStop(); else metroStart(bpm, beats, i => drawBeats(beatsEl, beats, i), 'sheet'); }
    else if (b.classList.contains('save')) { edit('song', song, { bpm: String(bpm) }); toast('Tempo enregistré : ' + bpm + ' BPM'); render(); }
    else return;
    upd();
  });
  // Fermer la fenêtre arrête le métronome
  const obs = new MutationObserver(() => { if (!sh.isConnected) { if (M.src === 'sheet') metroStop(); obs.disconnect(); } });
  obs.observe(document.body, { childList: true });
}
$('#s-metro').onclick = () => metroSheet(curSong());
$('#it-metro').onclick = () => { const c = curItem(); if (c) metroSheet(c.song); };
// Mode scène : le métronome suit le chant affiché
const stageSong = () => { const t = topNav(); if (!t || t.v !== 'stage') return null; const it = itemsOf(t.id)[t.i || 0]; return it ? songs.get(it.songId) : null; };
// stageArmed : le métronome a été lancé en mode scène et pas arrêté → il reprend au tempo de
// chaque chant (et se tait sur un chant sans tempo).
let stageArmed = false;
function stageMetroSync() {
  if (stageArmed) {
    const sg = stageSong(), bpm = sg && +sg.bpm, beats = beatsOf(sg && sg.sig);
    if (!bpm) { if (M.on && M.src === 'stage') metroStop(); }
    else if (!(M.on && M.src === 'stage') || bpm !== M.bpm || beats !== M.beats) metroStart(bpm, beats, i => drawBeats($('#st-beat'), beats, i), 'stage');
  }
  drawMetroBtns();
}
$('#st-metro').onclick = () => {
  if (M.on && M.src === 'stage') { stageArmed = false; metroStop(); }
  else { stageArmed = true; stageMetroSync(); }
  drawMetroBtns();
};

// =====================================================================
// =====================  Playlist YouTube  ============================
// =====================================================================
// YouTube crée une playlist temporaire à partir d'une liste de vidéos (sans compte ni clé).
// On prend le premier lien YouTube de la fiche de chaque chant, dans l'ordre du set.
// Lecture dans l'app : les liens YouTube s'ouvrent sur yout-ube.com (un « - » après le « t »).
// Les partages (WhatsApp, PDF, playlist copiée…) gardent les liens youtube.com normaux.
const ytView = id => 'https://www.yout-ube.com/watch?v=' + id;
function viewUrl(href) {
  const h = String(href || ''), id = /youtu\.?be/i.test(h) && !/yout-ube/i.test(h) ? ytId(h) : null; if (!id) return href;
  const t = (h.match(/[?&#](?:t|start)=(\d+[hms\d]*)/) || [])[1]; // moment de départ (« &t=30 ») conservé
  return ytView(id) + (t ? '&t=' + t : '');
}
function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)([\w-]{11})(?![\w-])/); return m ? m[1] : null; }
// Versions YouTube d'un chant : liste « videos » [{ id, label }] (la première = par défaut),
// plus les liens YouTube encore écrits dans « liens » (anciennes fiches).
function songVideos(song) {
  if (!song) return [];
  const out = [], seen = new Set();
  for (const v of Array.isArray(song.videos) ? song.videos : []) if (v && v.id && !seen.has(v.id)) { seen.add(v.id); out.push(Array.isArray(v.parts) && v.parts.length ? { id: v.id, label: v.label || '', parts: v.parts } : { id: v.id, label: v.label || '' }); }
  for (const line of String(song.links || '').split('\n')) { const id = ytId(line); if (id && !seen.has(id)) { seen.add(id); out.push({ id, label: clean(line.replace(/https?:\/\/\S+/g, '')) }); } }
  return out;
}
const songYt = song => (songVideos(song)[0] || {}).id || null;
// Version choisie pour un chant d'un set (sinon la version par défaut du chant)
const itemYt = it => { const song = songs.get(it.songId), vs = songVideos(song); return it.video && vs.some(v => v.id === it.video) ? it.video : (vs[0] || {}).id || null; };
const setYtIds = set => itemsOf(set.id).map(itemYt).filter(Boolean);
const vidName = (v, i) => clean(v.label || '') || 'Version ' + (i + 1);
// Enregistre la liste des versions ; les liens YouTube sortent du champ « liens »
function saveVideos(song, list) {
  edit('song', song, { videos: list.map(v => Array.isArray(v.parts) && v.parts.length ? { id: v.id, label: clean(v.label || ''), parts: v.parts } : { id: v.id, label: clean(v.label || '') }), links: String(song.links || '').split('\n').filter(l => !ytId(l)).join('\n').trim() });
  if (curSong() === song) { setV('#s-links', song.links); drawLinks(song); }
}
const ytWatch = ids => 'https://www.youtube.com/watch_videos?video_ids=' + ids.join(',');
// =====================================================================
// =====================  Écouter le set  ==============================
// =====================================================================
// Pour chaque chant : enregistrement de répétition (fait dans ce set), enregistrement de
// référence (fiche du chant) et/ou vidéo YouTube. La lecture enchaîne les chants dans l'ordre du
// set ; « Enregistrements » ou « YouTube » indique la version jouée en priorité.
// Les enregistrements sont lus depuis l'appareil : sans pub et même sans Internet.
const SRC_NAME = { off: '★ Officiel', rep: 'Répétition', ref: 'Fiche', yt: 'YouTube' };
function listenSheet(set) {
  let mode = pref('listenMode', 'rec');
  const sh = sheet('<p>Écouter le set</p><div class="seg"><button data-m="rec">Enregistrements</button><button data-m="yt">YouTube</button></div>'
    + '<div class="ytframe hidden"><div class="ytp"></div></div><div class="ytnav hidden"><span class="ytt"></span><button type="button" class="ytnext">Chant suivant ›</button><span class="ytbtns"><button type="button" class="ytmini" title="Réduire : la vidéo continue dans un coin pendant que tu utilises l\'app">⧉ Réduire</button>' + ('documentPictureInPicture' in window ? '<button type="button" class="ytpip" title="Fenêtre flottante, par-dessus les autres applications">⇱ Flottante</button>' : '') + '<button type="button" class="ytbig" aria-label="Agrandir">⤢</button><button type="button" class="ytx" aria-label="Fermer la vidéo">✕</button></span></div>'
    + '<div class="aplayer hidden"><button class="apl" type="button" aria-label="Lecture / pause"></button><div class="amid"><b class="at"></b><span class="abar"><i></i></span></div><span class="atime"></span></div>'
    + '<small class="ys"></small><div class="ytlist"></div><button class="alt open">Ouvrir la playlist dans YouTube</button><button class="alt copy">Copier le lien de la playlist YouTube</button><button class="cancel">Fermer</button>');
  const box = sh.querySelector('.ytframe'), ap = sh.querySelector('.aplayer');
  let cur = -1, curKind = null, player = null, ready = false, fallback = false, fbShown = null, pendingYt = null;
  const bad = new Set(), missing = new Set();
  const audio = new Audio(); audio.preload = 'auto';
  const entries = () => itemsOf(set.id).map(it => {
    const song = songs.get(it.songId), off = officialOf(it.songId);
    // Écoute : seulement les enregistrements du chant complet
    const lr = listenRecOf(it), rep = lr && lr !== off ? lr : null;
    const ref = song && !off ? fullRecs(song.id).slice(-1)[0] || null : null;
    return { it, song, off, rep, ref, yt: itemYt(it), vids: songVideos(song) };
  });
  // Versions jouables d'un chant, dans l'ordre de préférence : choix du set (« À écouter »),
  // sinon l'officiel d'abord ; « YouTube » en haut de la fenêtre met YouTube en premier.
  const sources = e => {
    const r = k => e[k] && !missing.has(e[k].id) && { k, rec: e[k] };
    const y = e.yt && !bad.has(e.yt) ? { k: 'yt', id: e.yt } : null;
    const order = mode === 'yt' || e.it.listen === 'yt' ? [y, r('off'), r('rep'), r('ref')] : e.it.listen === 'rep' ? [r('rep'), r('off'), r('ref'), y] : [r('off'), r('rep'), r('ref'), y];
    return order.filter(Boolean);
  };
  // Les enregistrements sont préparés dès l'ouverture (lecture immédiate au toucher)
  for (const e of entries()) for (const r of [e.off, e.rep, e.ref]) if (r) loadAudio(r.id);
  // la page yout-ube n'est pas pilotable : pour l'arrêter, on la vide
  const stopAll = () => { audio.pause(); try { if (player && ready) player.pauseVideo(); } catch (er) {} if (fbShown) { box.innerHTML = '<div class="ytp"></div>'; fbShown = null; } sh.querySelector('.ytnav').classList.add('hidden'); };
  function play(i, k, vid) {
    const es = entries();
    if (i < 0 || i >= es.length) { stopAll(); cur = -1; curKind = null; draw(); return; }
    const list = sources(es[i]);
    let src = (k && list.find(x => x.k === k)) || list[0];
    if (vid) src = { k: 'yt', id: vid }; // version YouTube choisie avec ▾
    if (!src) return play(i + 1, null); // rien à écouter pour ce chant : on passe au suivant
    cur = i; curKind = src.k; stopAll();
    if (src.k === 'yt') { ap.classList.add('hidden'); box.classList.remove('hidden'); ytPlay(src.id); }
    else {
      box.classList.add('hidden'); ap.classList.remove('hidden');
      const url = urls[src.rec.id];
      if (!url) {
        // Audio pas encore sur cet appareil : on le récupère, sinon on passe à la version suivante
        missing.add(src.rec.id); draw();
        if (user) wantAudio(src.rec.id).then(() => loadAudio(src.rec.id)).then(() => { if (urls[src.rec.id]) { missing.delete(src.rec.id); if (cur === i) play(i, src.k); } });
        return play(i, null);
      }
      audio.src = url; audio.currentTime = 0;
      mediaSess(audio, (i + 1) + '. ' + itemTitle(es[i].it), { next: () => next(), prev: i > 0 ? () => play(i - 1, null) : null, stop: () => stopAll() });
      audio.play().catch(() => { toast('Touche ▶ pour lancer la lecture.'); });
      sh.querySelector('.at').innerHTML = esc(itemTitle(es[i].it)) + ' <em>· ' + SRC_NAME[src.k] + '</em>';
    }
    draw();
  }
  const next = () => play(cur + 1, null);
  sh.querySelector('.ytnext').onclick = () => { haptic(); next(); };
  // Mini-lecteur : la fenêtre se réduit à la vidéo, dans un coin ; on continue d'utiliser l'app.
  // (la vidéo ne change pas de place dans la page : elle ne recommence pas)
  const mini = on => {
    sh.classList.toggle('ytminimode', on); haptic();
    const pane = sh.firstElementChild; if (!on) { pane.style.left = pane.style.top = pane.style.right = pane.style.bottom = ''; }
  };
  sh.querySelector('.ytmini').onclick = () => mini(true);
  sh.querySelector('.ytbig').onclick = () => mini(false);
  sh.querySelector('.ytx').onclick = () => { stopAll(); sh.remove(); };
  // déplacer le mini-lecteur en le faisant glisser par sa barre
  sh.querySelector('.ytnav').addEventListener('pointerdown', e => {
    if (!sh.classList.contains('ytminimode') || e.target.closest('button')) return;
    const pane = sh.firstElementChild, r = pane.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = ev => { pane.style.right = pane.style.bottom = 'auto'; pane.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, ev.clientX - dx)) + 'px'; pane.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, ev.clientY - dy)) + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  // Fenêtre flottante du système (ordinateur, Chrome / Edge) : la vidéo y est déplacée
  // (elle redémarre : le lecteur yout-ube ne peut pas être repris là où il en était)
  if (sh.querySelector('.ytpip')) sh.querySelector('.ytpip').onclick = async () => {
    try {
      const w = await documentPictureInPicture.requestWindow({ width: 480, height: 290 });
      w.document.body.style.cssText = 'margin:0;background:#000';
      const holder = box.parentNode, nextEl = box.nextSibling;
      box.style.cssText = 'height:100vh;margin:0;border-radius:0'; w.document.body.append(box);
      w.addEventListener('pagehide', () => { box.style.cssText = ''; holder.insertBefore(box, nextEl); });
    } catch (er) { toast('Fenêtre flottante indisponible ici : utilise « Réduire ».'); }
  };
  audio.addEventListener('ended', next);
  audio.addEventListener('play', () => drawAp()); audio.addEventListener('pause', () => drawAp());
  audio.addEventListener('timeupdate', () => drawAp());
  function drawAp() {
    sh.querySelector('.apl').innerHTML = audio.paused ? I.play : I.pause;
    const d = audio.duration || 0;
    if (sh.querySelector('.abar.scrub')) return;
    sh.querySelector('.abar i').style.width = d ? Math.min(100, audio.currentTime / d * 100) + '%' : '0';
    sh.querySelector('.atime').textContent = fmt(audio.currentTime) + (d && isFinite(d) ? ' / ' + fmt(d) : '');
  }
  sh.querySelector('.apl').onclick = () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); };
  sh.querySelector('.abar').addEventListener('pointerdown', e => scrub(e, e.currentTarget, (f, fin) => {
    const d = isFinite(audio.duration) ? audio.duration : 0; if (!d) return;
    sh.querySelector('.abar i').style.width = f * 100 + '%'; sh.querySelector('.atime').textContent = fmt(f * d) + ' / ' + fmt(d);
    if (fin) setTime(audio, f * d);
  }));
  // Lecteur YouTube piloté par l'app (interface officielle) ; lecteur simple si elle ne se charge pas
  function ytPlay(id) {
    // Vidéo affichée par yout-ube.com dans l'app. L'app ne peut pas savoir quand elle se termine :
    // on passe au chant suivant avec le bouton « Chant suivant ».
    box.classList.add('web');
    if (fbShown !== id) { fbShown = id; box.innerHTML = `<iframe src="${ytView(id)}" title="Vidéo (yout-ube)" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>`; }
    const es = entries(), nx = cur + 1 < es.length;
    sh.querySelector('.ytnav').classList.remove('hidden');
    sh.querySelector('.ytt').textContent = (cur + 1) + '. ' + itemTitle(es[cur].it);
    sh.querySelector('.ytnext').classList.toggle('hidden', !nx);
  }
  const draw = () => {
    sh.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === mode));
    const es = entries(), withRec = es.filter(e => e.rep || e.ref).length, withYt = es.filter(e => e.yt).length;
    sh.querySelector('.ys').textContent = !es.length ? 'Aucun chant dans ce set.'
      : es.length + (es.length > 1 ? ' chants · ' : ' chant · ') + withRec + ' avec enregistrement · ' + withYt + ' avec YouTube · touche un chant pour le lancer';
    const ytIds = setYtIds(set);
    sh.querySelector('.open').classList.toggle('hidden', !ytIds.length);
    sh.querySelector('.copy').classList.toggle('hidden', !ytIds.length);
    html(sh.querySelector('.ytlist'), es.map((e, i) => {
      const isCur = i === cur, title = itemTitle(e.it), q = encodeURIComponent([title, e.song && e.song.artist].filter(Boolean).join(' '));
      const btn = (k, ok, off) => ok ? `<button class="src${isCur && curKind === k ? ' on' : ''}${off ? ' off' : ''}" data-k="${k}" type="button">${isCur && curKind === k ? '▶ ' : ''}${SRC_NAME[k]}</button>` : '';
      const srcs = btn('off', e.off, e.off && missing.has(e.off.id)) + btn('rep', e.rep, e.rep && missing.has(e.rep.id)) + btn('ref', e.ref, e.ref && missing.has(e.ref.id)) + btn('yt', e.yt, e.yt && bad.has(e.yt))
        + (e.vids.length > 1 ? '<button class="src vsel" data-v="1" type="button" aria-label="Choisir la version YouTube">▾</button>' : '');
      const editable = e.song && canEdit(e.song.team);
      return `<div class="lrow${isCur ? ' cur' : ''}" data-i="${i}" data-song="${esc(e.song ? e.song.id : '')}"><b>${i + 1}. ${esc(title)}</b><span class="srcs">${srcs || '<span class="none">rien à écouter</span>'}`
        + (!e.yt ? `<a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Chercher sur YouTube</a>${editable ? '<button class="add" type="button">Coller un lien</button>' : ''}` : '')
        + '</span></div>';
    }).join(''));
  };
  // ▾ : choisir une version YouTube ; les responsables la retiennent pour ce set
  function versionPicker(i) {
    const e = entries()[i]; if (!e) return;
    const p = sheet('<p></p><div class="pick"></div><button class="cancel">Annuler</button>');
    p.querySelector('p').textContent = 'Versions YouTube — ' + itemTitle(e.it);
    p.querySelector('.pick').innerHTML = e.vids.map((v, j) => `<button data-vid="${v.id}" class="${v.id === e.yt ? 'on' : ''}"><b>${esc(vidName(v, j))}</b><em>${j ? '' : 'par défaut'}${v.id === e.yt ? (j ? '' : ' · ') + 'choisie pour ce set' : ''}</em></button>`).join('');
    p.addEventListener('click', ev => {
      const b = ev.target.closest('[data-vid]'); if (!b) return;
      p.remove();
      if (canEdit(e.it.team)) { edit('item', e.it, { video: b.dataset.vid === (e.vids[0] || {}).id ? null : b.dataset.vid }); toast('Version retenue pour ce set'); }
      play(i, 'yt', b.dataset.vid);
    });
  }
  draw();
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'), row = e.target.closest('.lrow');
    if (b && b.dataset.m) { mode = b.dataset.m; setPref('listenMode', mode); draw(); return; }
    if (b && b.dataset.k && row) { play(+row.dataset.i, b.dataset.k); return; }
    if (b && b.dataset.v && row) { versionPicker(+row.dataset.i); return; }
    if (row && !b && !e.target.closest('a,input')) { play(+row.dataset.i, null); return; }
    if (!b) return;
    const ids = setYtIds(set);
    if (b.classList.contains('open')) { stopAll(); window.open(ytWatch(ids), '_blank', 'noopener'); }
    else if (b.classList.contains('copy')) { try { await navigator.clipboard.writeText(ytWatch(ids)); toast('Lien de la playlist copié'); } catch (er) { toast(ytWatch(ids)); } }
    else if (b.classList.contains('add') && row) {
      if (row.querySelector('input')) return;
      const inp = document.createElement('input'); inp.placeholder = 'Colle le lien YouTube du chant'; inp.setAttribute('inputmode', 'url');
      row.append(inp); inp.focus();
      inp.addEventListener('change', () => {
        const song = songs.get(row.dataset.song), id = ytId(inp.value);
        if (!song) return;
        if (!id) { toast('Ce n\'est pas un lien YouTube.'); return; }
        const vs = songVideos(song); if (!vs.some(v => v.id === id)) vs.push({ id, label: '' });
        saveVideos(song, vs);
        html(sh.querySelector('.ytlist'), ''); draw();
        toast('Lien ajouté à la fiche du chant');
      });
    }
  });
  // Fermer la fenêtre arrête la lecture
  const obs = new MutationObserver(() => { if (!sh.isConnected) { audio.pause(); audio.removeAttribute('src'); try { player && player.destroy(); } catch (er) {} obs.disconnect(); } });
  obs.observe(document.body, { childList: true });
}
$('#set-yt').onclick = () => { const s = curSet(); if (s) listenSheet(s); };
$('#set-rep').onclick = () => { const s = curSet(); if (s) rehearsal(s); };
// =====================================================================
// ==========  Mode répétition : enchaîner les références, boucler une partie  ==========
// =====================================================================
// Pour chaque chant du set : l'enregistrement de référence (🎧 choisi, sinon ★ officiel, sinon
// le dernier) et les enregistrements par partie (I, C1, R…). On peut boucler une partie,
// un passage A-B, ralentir sans changer la tonalité, et enchaîner les chants.
$('#st-tune').onclick = () => tunerSheet();
// Filmer le chant affiché en mode scène : la vidéo est rangée avec ce chant du set (comme depuis sa fiche)
$('#st-vid').onclick = () => {
  const t = topNav(); if (!t || t.v !== 'stage') return;
  const set = sets.get(t.id); if (!set) return;
  const it = itemsOf(set.id)[t.i || 0]; if (!it) return;
  vidStart(it.id, it.team, itemRecTitles({ set, it })[1] || 'Vidéo', { set, item: it.id });
};
$('#set-cam').onclick = () => { const s = curSet(); if (!s) return; const it = itemsOf(s.id)[0]; if (!it) { toast('Ajoute d\'abord des chants au set.'); return; } vidStart(it.id, it.team, itemRecTitles({ set: s, it })[1] || 'Vidéo', { set: s, item: it.id }); };
// ---------- Fiche « séquence » d'un chant (Ableton) ----------
// Ce que joue la séquence : nom de la scène, clic, pads, décompte, durée, consigne. Visible en mode scène.
const seqSummary = s => { const q = s && s.abseq; if (!q) return ''; return [clean(q.name || ''), q.click && 'clic', q.pads && 'pads', q.count && 'décompte', q.guide && 'voix guide', clean(q.dur || '')].filter(Boolean).join(' · '); };
function seqSheet(song, done) {
  const q = song.abseq || {}, ed = canEdit(song.team);
  const sh = sheet(`<p>🎛 Séquence — ${esc(clean(song.title || '') || 'Chant')}</p><small>Ce que joue la séquence Ableton pour ce chant (visible par les musiciens en mode scène)</small>
    <label class="mlab">Nom de la scène / du fichier<input class="fld sqn" placeholder="Ex. Adonaï – Ab – 72" autocomplete="off"></label>
    <div class="chips sqf">${[['click', 'Clic'], ['pads', 'Pads'], ['count', 'Décompte'], ['guide', 'Voix guide']].map(([k, l]) => `<button type="button" data-f="${k}" class="${q[k] ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="row2"><label class="mlab">Durée<input class="fld sqd" placeholder="4:30" inputmode="numeric" autocomplete="off"></label><label class="mlab">Démarrage<select class="fld sqs"><option value="">—</option><option>Séquence seule</option><option>Avec le groupe</option><option>Après l'intro</option></select></label></div>
    <label class="mlab">Consigne<input class="fld sqx" placeholder="Ex. pas de clic dans les retours, fin coupée au 2e refrain" autocomplete="off"></label>
    ${ed ? '<button type="button" class="ok sqok">Enregistrer</button>' + (song.abseq ? '<button type="button" class="alt sqdel">Pas de séquence pour ce chant</button>' : '') : ''}<button class="cancel">${ed ? 'Annuler' : 'Fermer'}</button>`);
  sh.classList.add('seqsh');
  const $q = x => sh.querySelector(x), f = { click: !!q.click, pads: !!q.pads, count: !!q.count, guide: !!q.guide };
  $q('.sqn').value = q.name || ''; $q('.sqd').value = q.dur || ''; $q('.sqs').value = q.start || ''; $q('.sqx').value = q.note || '';
  sh.querySelectorAll('input,select').forEach(x => { x.disabled = !ed; });
  $q('.sqf').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b || !ed) return; f[b.dataset.f] = !f[b.dataset.f]; b.classList.toggle('on', f[b.dataset.f]); haptic(); });
  if (ed) {
    $q('.sqok').onclick = () => {
      const v = { name: clean($q('.sqn').value), dur: clean($q('.sqd').value).slice(0, 8), start: $q('.sqs').value, note: clean($q('.sqx').value), ...f };
      edit('song', song, { abseq: v }); sh.remove(); toast('🎛 Fiche séquence enregistrée'); refreshUI(true); done && done();
    };
    if ($q('.sqdel')) $q('.sqdel').onclick = () => { edit('song', song, { abseq: null }); sh.remove(); refreshUI(true); done && done(); };
  }
}
$('#s-seq').onclick = () => { const s = curSong(); if (s) seqSheet(s); };
// ---------- Ableton Live (MIDI, Chrome sur Mac) ----------
// Le Mac qui lance les séquences ouvre l'app dans Chrome, en mode scène. Chaque chant du set
// correspond à une scène Ableton (n° = place dans le set, ou n° choisi) et à une note MIDI
// (note de départ + n° − 1) sur le bus IAC du Mac.
//  • App → Ableton : changer de chant envoie la note ; dans Ableton, elle est assignée au lancement de la scène.
//  • Ableton → app : un clip MIDI au début de chaque scène renvoie la note ; le mode scène passe au bon chant
//    (et, si ce Mac « dirige », tous les musiciens suivent sur leurs appareils).
const MIDI = { acc: null, from: false, clk: [], bpm: 0 };
function midiOk() { return !!navigator.requestMIDIAccess; }
const midiCh = () => Math.max(1, Math.min(16, +pref('midiCh', '16') || 16));
const midiBase = () => Math.max(0, Math.min(120, +pref('midiBase', '36') || 36));
const midiNoteName = n => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][n % 12] + (Math.floor(n / 12) - 2); // noms d'Ableton (36 = C1)
const sceneOf = (it, k) => +it.abl > 0 ? +it.abl : k + 1;
function midiPort(kind) {
  if (!MIDI.acc) return null;
  const want = pref(kind === 'out' ? 'midiOutName' : 'midiInName', ''), ports = [...(kind === 'out' ? MIDI.acc.outputs : MIDI.acc.inputs).values()];
  return ports.find(p => p.name === want) || (!want ? ports.find(p => /IAC/i.test(p.name)) || ports[0] : null) || null;
}
async function midiInit() {
  if (!midiOk()) throw new Error('nomidi');
  if (!MIDI.acc) { try { MIDI.acc = await navigator.requestMIDIAccess({ sysex: true }); } catch (e) { MIDI.acc = await navigator.requestMIDIAccess({ sysex: false }); } MIDI.acc.onstatechange = () => { midiListen(); const sh = document.querySelector('.midish'); if (sh && sh.__draw) sh.__draw(); }; }
  midiListen(); liveHello(); return MIDI.acc;
}
function midiListen() {
  if (!MIDI.acc) return;
  for (const p of MIDI.acc.inputs.values()) p.onmidimessage = null;
  const inp = midiPort('in'); if (!inp) return;
  inp.onmidimessage = e => {
    const [st, n, v] = e.data;
    if (st === 0xF0) { liveRecv(e.data); return; }
    if (pref('midiFollow', '1') !== '1') return;
    if (st === 0xF8) { // horloge MIDI : 24 tops par noire → tempo d'Ableton
      const t = e.timeStamp; MIDI.clk.push(t); if (MIDI.clk.length > 49) MIDI.clk.shift();
      if (MIDI.clk.length === 49) { const b = Math.round(60000 / ((t - MIDI.clk[0]) / 2)); /* 48 tops = 2 noires */ if (b !== MIDI.bpm && b > 30 && b < 300) { MIDI.bpm = b; const x = document.querySelector('.midish .mtempo'); if (x) x.textContent = '♩ ' + b + ' BPM (Ableton)'; } }
      return;
    }
    if (st === 0xFC) { MIDI.clk = []; return; }
    if ((st & 0xF0) !== 0x90 || !v || (st & 0x0F) !== midiCh() - 1) return;
    const t = topNav(); if (!t || t.v !== 'stage') return;
    if (n >= midiPartBase()) { // début d'une partie de la structure (1re = note de départ des parties)
      const it = itemsOf(t.id)[t.i]; if (!it) return;
      const pk = n - midiPartBase(); if (pk >= itemSt(it).length) return;
      showStagePart(it.id, pk);
      if (stageCh) { try { const r = stageCh.send({ type: 'broadcast', event: 'part', payload: { item: it.id, k: pk, by: user && user.id } }); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
      MIDI.last = 'Reçu d\'Ableton : ' + midiNoteName(n) + ' → partie ' + (pk + 1) + ' (' + secLabel(itemSt(it)[pk]) + ')';
      const sl = document.querySelector('.midish .mlast'); if (sl) sl.textContent = MIDI.last;
      return;
    }
    const its = itemsOf(t.id), k = its.findIndex((it, j) => midiBase() + sceneOf(it, j) - 1 === n);
    if (k < 0 || k === t.i) return;
    MIDI.from = true; stageGo(0, k); MIDI.from = false;
    if (stageLead) setTimeout(stageSend, 150);
    MIDI.last = 'Reçu d\'Ableton : ' + midiNoteName(n) + ' → ' + itemTitle(its[k]);
    const sh = document.querySelector('.midish .mlast'); if (sh) sh.textContent = MIDI.last;
  };
}
// ---------- Liaison directe avec Ableton : script « SetsNotes » (ableton/SetsNotes) ----------
// Messages SysEx sur le bus IAC : F0 7D 53 4E <sens 1 app→Live | 2 Live→app> <n°> <morceau> <nb> <JSON ASCII> F7.
// Le script envoie l'état de Live (scènes, repères, pistes, tempo) ; l'app lance les chants par leur nom.
const LIVE = { ok: false, st: null, parts: {}, id: 0, seen: 0, cue: -1 };
function liveSend(o) {
  const out = midiPort('out'); if (!out) return false;
  const s = JSON.stringify(o).replace(/[\u0080-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  LIVE.id = (LIVE.id + 1) % 128; const n = Math.max(1, Math.ceil(s.length / 200));
  try { for (let k = 0; k < n; k++) out.send([0xF0, 0x7D, 0x53, 0x4E, 1, LIVE.id, k, n, ...[...s.slice(k * 200, k * 200 + 200)].map(c => c.charCodeAt(0)), 0xF7]); return true; } catch (e) { return false; }
}
function liveHello() { if (MIDI.acc && pref('midiOn', '') === '1') liveSend({ op: 'hello' }); }
function liveRecv(d) {
  if (d.length < 9 || d[1] !== 0x7D || d[2] !== 0x53 || d[3] !== 0x4E || d[4] !== 2) return;
  const mid = d[5], k = d[6], n = d[7];
  if (k === 0) LIVE.parts[mid] = {};
  const b = LIVE.parts[mid] || (LIVE.parts[mid] = {}); b[k] = String.fromCharCode(...d.slice(8, d.length - 1));
  if (Object.keys(b).length < n) return; delete LIVE.parts[mid];
  let m; try { m = JSON.parse(Array.from({ length: n }, (_, i) => b[i] || '').join('')); } catch (e) { return; }
  liveOn(m);
}
function liveOn(m) {
  const was = LIVE.ok; LIVE.ok = true; LIVE.seen = Date.now();
  if (m.op === 'hello' && !LIVE.st) liveSend({ op: 'state' });
  if (m.op === 'state') { LIVE.st = m; MIDI.bpm = Math.round(m.tempo); }
  const t = topNav(), stage = t && t.v === 'stage', follow = pref('midiFollow', '1') === '1';
  if (m.op === 'fired' && stage && follow) { // scène lancée dans Ableton → bon chant à l'écran
    const its = itemsOf(t.id), k = its.findIndex((it, j) => { const g = liveTarget(it, j); return g && g.k === 'scene' && g.i === m.i; });
    if (k >= 0 && k !== t.i) { MIDI.from = true; stageGo(0, k); MIDI.from = false; if (stageLead) setTimeout(stageSend, 150); }
  }
  if (m.op === 'pos' && LIVE.st && stage && follow) { // tête de lecture sur le repère d'un chant
    const cues = LIVE.st.cues || []; let ci = -1; cues.forEach((c, i) => { if (c.b <= m.b + .01) ci = i; });
    if (ci !== LIVE.cue) {
      LIVE.cue = ci;
      const its = itemsOf(t.id), k = ci < 0 ? -1 : its.findIndex((it, j) => { const g = liveTarget(it, j); return g && g.k === 'cue' && g.i === ci; });
      if (k >= 0 && k !== t.i) { MIDI.from = true; stageGo(0, k); MIDI.from = false; if (stageLead) setTimeout(stageSend, 150); }
    }
  }
  if (m.op === 'state' || !was) {
    drawMidiTransport();
    const sh = document.querySelector('.midish'), ae = document.activeElement; // pas pendant un choix en cours dans la fenêtre
    if (sh && sh.__draw && (!was || !(ae && sh.contains(ae) && ae.tagName === 'SELECT'))) sh.__draw();
  }
}
setInterval(() => { // le script répond-il toujours ? (Live fermé, surface de contrôle retirée…)
  if (!MIDI.acc || pref('midiOn', '') !== '1') return;
  if (LIVE.ok && Date.now() - LIVE.seen > 12000) { LIVE.ok = false; LIVE.st = null; drawMidiTransport(); const sh = document.querySelector('.midish'); if (sh && sh.__draw) sh.__draw(); }
  liveSend({ op: 'ping' });
}, 5000);
// Nom de scène ou de repère → chant : « Adonaï », « 03 - Adonaï 72 BPM », « ADONAÏ (4/4) »…
const liveNorm = v => fold(v).replace(/\b\d{2,3}(\.\d+)?\s*bpm\b/g, ' ').replace(/\b\d+\/\d+\b/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/^\s*\d+\s*[-.):]\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
function liveTarget(it, k) {
  const st = LIVE.st; if (!st) return null;
  const sc = st.scenes || [], cu = st.cues || [];
  const at = (kind, i) => kind === 'scene' ? { k: 'scene', i, n: sc[i].n, t: sc[i].t || 0 } : { k: 'cue', i, n: cu[i].n, t: 0 };
  if (it.ablT) { // choix fait à la main : « s:Nom » ou « c:Nom » (« - » = aucun)
    if (it.ablT === '-') return null;
    const kind = it.ablT[0] === 'c' ? 'cue' : 'scene', nm = it.ablT.slice(2), l = kind === 'scene' ? sc : cu, i = l.findIndex(x => x.n === nm);
    if (i >= 0) return at(kind, i);
  }
  const sg = songs.get(it.songId), want = [sg && sg.title, itemTitle(it)].filter(Boolean).map(liveNorm).filter(Boolean);
  for (const [kind, l] of [['scene', sc], ['cue', cu]]) {
    let i = l.findIndex(x => want.includes(liveNorm(x.n)));
    if (i < 0) i = l.findIndex(x => { const n = liveNorm(x.n); return n && want.some(w => w.length >= 4 && (n.startsWith(w + ' ') || n.endsWith(' ' + w) || n.includes(' ' + w + ' '))); });
    if (i >= 0) return at(kind, i);
  }
  if (+it.abl > 0 && sc[+it.abl - 1]) return at('scene', +it.abl - 1);
  return null;
}
const liveBpm = it => { const sg = songs.get(it.songId); return Math.round(parseFloat(sg && sg.bpm) || 0); };
function liveOpts(it, tg) {
  const st = LIVE.st || {}, cur = it.ablT || '';
  const o = (v, l) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
  return o('', 'Auto' + (tg && !cur ? ' : ' + tg.n : ' (par le nom)')) + o('-', 'Aucun (ne rien lancer)')
    + (st.scenes || []).map((x, i) => o('s:' + x.n, 'Scène ' + (i + 1) + ' : ' + (x.n || '(sans nom)'))).join('')
    + (st.cues || []).map(x => o('c:' + x.n, 'Repère : ' + (x.n || '(sans nom)'))).join('');
}
function liveLaunch(it, k) {
  const tg = liveTarget(it, k);
  if (!tg) { toast('« ' + itemTitle(it) + ' » introuvable dans Ableton : nomme une scène ou un repère comme le chant.'); return false; }
  const o = { op: tg.k, i: tg.i }, b = liveBpm(it);
  if (b && !tg.t && pref('liveTempo', '1') === '1') o.tempo = b; // une scène qui a son propre tempo garde le sien
  return liveSend(o);
}
function liveDrawBox(sh) {
  const box = sh.querySelector('.mlive'); if (!box) return;
  const st = LIVE.st;
  html(box, LIVE.ok ? `<div class="mlok"><b>✓ Ableton relié directement</b><small>${st ? [(st.scenes || []).length + ' scène' + ((st.scenes || []).length > 1 ? 's' : ''), (st.cues || []).length + ' repère' + ((st.cues || []).length > 1 ? 's' : ''), '♩ ' + Math.round(st.tempo) + ' BPM', st.playing ? '▶ en lecture' : '■ à l\'arrêt'].join(' · ') : 'lecture de l\'état…'}</small></div>
    <label class="rhauto"><input type="checkbox" class="mltempo"${pref('liveTempo', '1') === '1' ? ' checked' : ''}> Lancer un chant règle aussi le tempo de sa fiche (sauf scène qui a son propre tempo)</label>
    ${st && (st.tracks || []).length ? `<small>Pistes (toucher pour couper / remettre)</small><div class="mltr">${st.tracks.map((x, i) => `<button type="button" data-mute="${i}" class="${x.m ? 'off' : ''}">${x.m ? '🔇' : '🔊'} ${esc(x.n)}</button>`).join('')}</div>` : ''}`
    : `<div class="mlno"><b>Liaison directe : script non détecté</b><small>Avec le petit script « SetsNotes » installé dans Ableton, l'app lance les chants par leur nom (scène ou repère), règle le tempo et suit Ableton, sans rien assigner à la main.</small>
    <details class="hdet"><summary>Installer le script (une seule fois)</summary><ol class="mhelp">
      <li><a href="ableton/SetsNotes.zip" download>Télécharge le script</a> et ouvre le fichier pour obtenir le dossier « SetsNotes ».</li>
      <li>Dans le Finder : Musique › Ableton › User Library › <b>Remote Scripts</b> (crée ce dossier s'il n'existe pas), et glisse-y le dossier « SetsNotes ».</li>
      <li>Redémarre Ableton. Réglages › Link, Tempo et MIDI › Surface de contrôle : choisis <b>SetsNotes</b>, Entrée et Sortie : <b>Gestionnaire IAC (Bus 1)</b>.</li>
      <li>Nomme chaque scène (ou repère, en vue Arrangement) comme le chant : « Adonaï », ou « Adonaï 72 BPM » pour qu'Ableton règle le tempo tout seul.</li>
      <li>Reviens ici et touche « Chercher à nouveau ».</li></ol></details>
    <button type="button" class="mlref">Chercher à nouveau</button></div>`);
  const c = box.querySelector('.mltempo'); if (c) c.onchange = e => setPref('liveTempo', e.target.checked ? '1' : '0');
  box.onclick = e => { const b = e.target.closest('[data-mute]'); if (!b || !LIVE.st) return; const i = +b.dataset.mute, x = LIVE.st.tracks[i]; x.m = !x.m; liveSend({ op: 'mute', i, v: x.m }); liveDrawBox(sh); };
}
function midiNote(n) {
  const out = midiPort('out'); if (!out) return false;
  const ch = midiCh() - 1;
  try { out.send([0x90 | ch, n, 100]); out.send([0x80 | ch, n, 0], performance.now() + 120); return true; } catch (e) { return false; }
}
const midiPartBase = () => Math.max(midiBase() + 1, Math.min(127, +pref('midiPartBase', '96') || 96));
// Commandes envoyées en CC (valeur 127) : à assigner une fois dans Ableton (Cmd+M)
const MIDI_CC = { play: 102, stop: 103, stopclips: 104 }, cueCC = k => 105 + Math.max(0, CUES.findIndex(x => x[0] === k));
function midiCC(cc) {
  const out = midiPort('out'); if (!out) return false;
  const ch = midiCh() - 1;
  try { out.send([0xB0 | ch, cc, 127]); out.send([0xB0 | ch, cc, 0], performance.now() + 80); return true; } catch (e) { return false; }
}
function midiCue(k) { if (MIDI.acc && pref('midiOn', '') === '1' && pref('midiCues', '1') === '1' && CUES.some(x => x[0] === k)) midiCC(cueCC(k)); }
function midiTransport(what) {
  if (!MIDI.acc || pref('midiOn', '') !== '1') { midiSheet(); return; }
  if (LIVE.ok) {
    if (what === 't-' || what === 't+') { const v = Math.round((LIVE.st && LIVE.st.tempo || 120) + (what === 't+' ? 1 : -1)); liveSend({ op: 'tempo', v }); if (LIVE.st) LIVE.st.tempo = v; drawMidiTransport(); return; }
    if (what === 'tsong') { const t = topNav(), it = t && t.v === 'stage' && itemsOf(t.id)[t.i], b = it && liveBpm(it); if (!b) { toast('Pas de tempo sur la fiche de ce chant.'); return; } liveSend({ op: 'tempo', v: b }); toast('♩ ' + b + ' BPM envoyé à Ableton'); return; }
    liveSend({ op: what }); haptic(); toast({ play: '▶ Lecture', stop: '■ Stop', stopclips: '⏹ Clips arrêtés' }[what] + ' (Ableton)'); return;
  }
  if (what[0] === 't') return;
  if (!midiCC(MIDI_CC[what])) { toast('Aucune sortie MIDI : vérifie le bus IAC du Mac.'); return; }
  haptic(); toast({ play: '▶ Lecture envoyée à Ableton', stop: '■ Stop envoyé à Ableton', stopclips: '⏹ Clips arrêtés dans Ableton' }[what]);
}
// Partie en cours (envoyée par Ableton) : la pastille s'allume chez tous
let stagePart = null;
function showStagePart(itemId, k) { stagePart = { item: itemId, k, at: Date.now() }; markStagePart(); }
function markStagePart() {
  const t = topNav(); if (!t || t.v !== 'stage') return;
  const it = itemsOf(t.id)[t.i], on = stagePart && it && stagePart.item === it.id;
  $('#st-pills').querySelectorAll('.pill').forEach(p => p.classList.toggle('now', !!on && +p.dataset.i === stagePart.k));
  const cur = on && $('#st-pills').querySelector('.pill.now');
  if (cur) try { cur.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) {}
}
// Transport Ableton dans le mode scène (sur le Mac relié)
function drawMidiTransport() {
  const on = !!(MIDI.acc && pref('midiOn', '') === '1');
  $('#st-tr').classList.toggle('hidden', !on);
  $('#st-tr .sttempo').classList.toggle('hidden', !LIVE.ok);
  if (LIVE.ok && LIVE.st) $('#st-bpm').textContent = '♩ ' + Math.round(LIVE.st.tempo);
}
$('#st-tr').addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (b) midiTransport(b.dataset.tr); });
function midiSendSong(setId, i) {
  if (MIDI.from || !MIDI.acc || pref('midiOn', '') !== '1' || pref('midiSend', '1') !== '1') return;
  const it = itemsOf(setId)[i]; if (!it) return;
  if (LIVE.ok) liveLaunch(it, i); else midiNote(midiBase() + sceneOf(it, i) - 1);
}
async function midiSheet() {
  const t = topNav(), set = t && t.v === 'stage' ? sets.get(t.id) : null;
  if (!midiOk()) {
    sheet('<p>Ableton (MIDI)</p><small class="calsum">Cet appareil ne permet pas le MIDI depuis l\'app. Ouvre l\'app dans <b>Google Chrome</b> sur le Mac qui fait tourner Ableton (Safari, iPhone et iPad ne le permettent pas). Les musiciens, eux, suivent le mode scène normalement sur leur iPad ou téléphone.</small><button class="cancel">Fermer</button>');
    return;
  }
  const sh = sheet(`<p>Ableton Live (MIDI)</p>
    <label class="rhauto"><input type="checkbox" class="mon"> Relier le mode scène à Ableton</label>
    <div class="mbody"><div class="mlive"></div><div class="row2"><label class="mlab">Vers Ableton<select class="fld mout"></select></label><label class="mlab">Depuis Ableton<select class="fld min"></select></label></div>
    <div class="row2"><label class="mlab">Canal<select class="fld mch">${Array.from({ length: 16 }, (_, k) => `<option value="${k + 1}">${k + 1}</option>`).join('')}</select></label><label class="mlab">Scène 1 =<select class="fld mbase">${Array.from({ length: 97 }, (_, k) => `<option value="${k + 24}">${midiNoteName(k + 24)} (${k + 24})</option>`).join('')}</select></label></div>
    <label class="rhauto"><input type="checkbox" class="msend"> Changer de chant lance la scène dans Ableton</label>
    <label class="rhauto"><input type="checkbox" class="mfol"> Suivre Ableton (un clip MIDI au début de chaque scène fait passer au bon chant)</label>
    <label class="rhauto"><input type="checkbox" class="mcues"> Envoyer aussi les repères du leader à Ableton (« Encore le refrain »…)</label>
    <div class="row2"><label class="mlab">Partie 1 de la structure =<select class="fld mpbase"></select></label></div>
    <small>Commandes à assigner dans Ableton (Cmd+M, clique la commande dans Ableton, puis touche le bouton ici)</small>
    <div class="mcc">${[['play', '▶ Lecture'], ['stop', '■ Stop'], ['stopclips', '⏹ Arrêter les clips']].map(([k, l]) => `<button type="button" data-cc="${MIDI_CC[k]}">${l} <small>CC ${MIDI_CC[k]}</small></button>`).join('')}${CUES.map(([k, ic, l]) => `<button type="button" data-cc="${cueCC(k)}">${ic} ${esc(l)} <small>CC ${cueCC(k)}</small></button>`).join('')}</div>
    <small class="mtempo"></small><small class="mlast"></small>
    ${set ? '<small>Chants du set → scène Ableton (touche « Envoyer » en mode MIDI Map d\'Ableton pour assigner)</small><div class="mlist"></div>' : ''}
    <details class="hdet"><summary>Préparer le Mac et Ableton (une seule fois)</summary><ol class="mhelp">
      <li>Mac : ouvre « Configuration audio et MIDI » › Fenêtre › Afficher le studio MIDI › double-clic sur « Gestionnaire IAC » › coche « Le gestionnaire est en ligne ».</li>
      <li>Ableton › Réglages › Link, Tempo et MIDI : pour « IAC Bus 1 », en entrée active <b>Piste</b> et <b>Télécommande</b> ; en sortie active <b>Piste</b> (et <b>Sync</b> pour envoyer le tempo à l'app).</li>
      <li>App → Ableton : dans Ableton, Cmd+M (MIDI Map), clique sur le bouton de lancement d'une scène, puis touche « Envoyer » du chant ici. Recommence pour chaque scène, puis Cmd+M.</li>
      <li>Ableton → app : crée une piste MIDI sortant vers « IAC Bus 1 », canal ${'<span class="mchn"></span>'} ; dans chaque scène, un petit clip avec la note indiquée ici au tout début.</li>
      <li>Lecture, Stop et repères : en mode MIDI Map, clique le bouton Lecture d'Ableton (ou un clip, un repère…), puis touche la commande correspondante ici.</li>
      <li>Partie en cours : dans chaque scène, ajoute sur la piste MIDI une note au début de chaque partie de la structure (partie 1 = la note indiquée, partie 2 = la suivante…). La pastille s'allume chez tous les musiciens.</li>
      <li>Pour que les musiciens suivent sur leurs appareils : sur ce Mac, touche « Diriger » en mode scène. Si la personne n\'est pas responsable, un responsable l\'autorise dans Membres › sa fiche › « Peut diriger le mode scène ».</li></ol></details></div>
    <button class="cancel">Fermer</button>`);
  sh.classList.add('midish');
  const $m = q => sh.querySelector(q);
  $m('.mon').checked = pref('midiOn', '') === '1'; $m('.msend').checked = pref('midiSend', '1') === '1'; $m('.mfol').checked = pref('midiFollow', '1') === '1';
  $m('.mch').value = midiCh(); $m('.mbase').value = midiBase();
  $m('.mcues').checked = pref('midiCues', '1') === '1';
  $m('.mcues').onchange = e => setPref('midiCues', e.target.checked ? '1' : '0');
  const drawPb = () => { html($m('.mpbase'), Array.from({ length: 128 - midiBase() - 1 }, (_, k) => k + midiBase() + 1).map(n => `<option value="${n}">${midiNoteName(n)} (${n})</option>`).join('')); $m('.mpbase').value = midiPartBase(); };
  drawPb();
  $m('.mpbase').onchange = e => setPref('midiPartBase', e.target.value);
  sh.querySelector('.mcc').addEventListener('click', e => { const b = e.target.closest('[data-cc]'); if (!b) return; if (!MIDI.acc) { toast('Active d\'abord « Relier le mode scène à Ableton ».'); return; } toast(midiCC(+b.dataset.cc) ? 'Envoyé : CC ' + b.dataset.cc + ' (canal ' + midiCh() + ')' : 'Aucune sortie MIDI : active le bus IAC du Mac.'); });
  const draw = sh.__draw = () => {
    const on = $m('.mon').checked; $m('.mbody').classList.toggle('off', !on); drawMidiTransport();
    $m('.mchn').textContent = midiCh();
    if (MIDI.acc) {
      const op = midiPort('out'), ip = midiPort('in'), opts = (l, cur) => [...l.values()].map(p => `<option${cur && p.id === cur.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('') || '<option value="">Aucun port MIDI</option>';
      html($m('.mout'), opts(MIDI.acc.outputs, op)); html($m('.min'), opts(MIDI.acc.inputs, ip));
    }
    liveDrawBox(sh);
    if (set && LIVE.ok) html($m('.mlist'), itemsOf(set.id).map((it, k) => { const tg = liveTarget(it, k); return `<div class="mrowi live" data-it="${esc(it.id)}"><b>${k + 1}. ${esc(itemTitle(it))}</b><select class="fld mtg"${canEdit(it.team) ? '' : ' disabled'}>${liveOpts(it, tg)}</select><em>${tg ? (tg.k === 'scene' ? 'Scène ' + (tg.i + 1) : 'Repère') + (liveBpm(it) && !tg.t ? ' · ♩ ' + liveBpm(it) : tg.t ? ' · ♩ ' + Math.round(tg.t) : '') : '⚠ introuvable'}</em><button type="button" class="mgo">Lancer</button></div>`; }).join(''));
    else if (set) html($m('.mlist'), itemsOf(set.id).map((it, k) => { const sc = sceneOf(it, k); return `<div class="mrowi" data-it="${esc(it.id)}"><b>${k + 1}. ${esc(itemTitle(it))}</b><label>Scène <input type="number" class="fld mabl" min="1" max="96" value="${sc}"${canEdit(it.team) ? '' : ' disabled'}></label><em>${midiNoteName(midiBase() + sc - 1)}</em><button type="button" class="mgo">Envoyer</button></div>${songs.get(it.songId) ? `<button type="button" class="mseq" data-song="${esc(it.songId)}">🎛 ${esc(seqSummary(songs.get(it.songId)) || '+ Fiche séquence')}</button>` : ''}`; }).join(''));
  };
  const start = () => midiInit().then(draw).catch(() => { toast('MIDI refusé : autorise-le dans Chrome (icône à gauche de l\'adresse).'); $m('.mon').checked = false; setPref('midiOn', ''); draw(); });
  $m('.mon').onchange = e => { setPref('midiOn', e.target.checked ? '1' : ''); if (e.target.checked) start(); else draw(); };
  $m('.msend').onchange = e => setPref('midiSend', e.target.checked ? '1' : '0');
  $m('.mfol').onchange = e => { setPref('midiFollow', e.target.checked ? '1' : '0'); midiListen(); };
  $m('.mch').onchange = e => { setPref('midiCh', e.target.value); draw(); };
  $m('.mbase').onchange = e => { setPref('midiBase', e.target.value); draw(); drawPb(); };
  $m('.mout').onchange = e => setPref('midiOutName', e.target.value);
  $m('.min').onchange = e => { setPref('midiInName', e.target.value); midiListen(); };
  sh.addEventListener('change', e => {
    if (e.target.classList.contains('mtg')) { const it = items.get(e.target.closest('.mrowi').dataset.it); if (it) edit('item', it, { ablT: e.target.value || null }); draw(); return; }
    if (!e.target.classList.contains('mabl')) return;
    const it = items.get(e.target.closest('.mrowi').dataset.it), k = set ? itemsOf(set.id).indexOf(it) : -1; if (!it) return;
    const v = parseInt(e.target.value, 10); edit('item', it, { abl: v > 0 && v !== k + 1 ? v : null }); draw();
  });
  sh.addEventListener('click', e => {
    const sq = e.target.closest('.mseq'); if (sq) { const sg = songs.get(sq.dataset.song); if (sg) seqSheet(sg, draw); return; }
    const b = e.target.closest('.mgo'); if (!b) return;
    const it = items.get(b.closest('.mrowi').dataset.it), k = itemsOf(set.id).indexOf(it), n = midiBase() + sceneOf(it, k) - 1;
    if (!MIDI.acc) { toast('Active d\'abord « Relier le mode scène à Ableton ».'); return; }
    if (LIVE.ok) { if (liveLaunch(it, k)) toast('Lancé dans Ableton : ' + itemTitle(it)); return; }
    toast(midiNote(n) ? 'Envoyé : ' + midiNoteName(n) + ' (canal ' + midiCh() + ')' : 'Aucune sortie MIDI : active le bus IAC du Mac.');
  });
  $m('.mtempo').textContent = MIDI.bpm ? '♩ ' + MIDI.bpm + ' BPM (Ableton)' : ''; $m('.mlast').textContent = MIDI.last || '';
  sh.addEventListener('click', e => { if (e.target.closest('.mlref')) { liveHello(); toast('Recherche du script dans Ableton…'); } });
  draw(); if ($m('.mon').checked) start();
}
$('#st-midi').onclick = () => midiSheet();
// Bouton Ableton du mode scène : seulement pour la personne qui gère Ableton (réglage de l'appareil ;
// déjà activé si Ableton a été relié sur cet appareil). iPad, iPhone, Safari : pas de MIDI.
function ablMe() { return midiOk() && pref('ablMe', pref('midiOn', '') === '1' ? '1' : '0') === '1'; }
const drawAblBtn = () => $('#st-midi').classList.toggle('hidden', !ablMe());
drawAblBtn();
// ---------- Composer son écran de mode scène ----------
// Chaque personne choisit, sur son appareil, ce que montre le mode scène (rien n'est supprimé :
// un élément masqué se réaffiche d'un geste). « cp » (paroles/accords) et « abl » (Ableton)
// réutilisent leurs réglages existants ; les autres sont dans la liste stHide.
const STAGE_EL = [
  ['Barre du haut', [['set', 'Nom du set et n° du chant', '.stset>*'], ['prog', 'Barre de progression', '#st-prog'], ['timer', 'Minuteur', '#st-timer'], ['cpbtn', 'Bouton « Accords »', '#st-cpbtn'], ['metro', 'Bouton métronome', '#st-metro'], ['tune', 'Accordeur 🎚', '#st-tune'], ['doc', 'Bouton 📄 Documents (écran partagé)', '#st-docb'], ['abl', 'Ableton (je gère les séquences)'], ['team', 'Diriger / Suivre (équipe)', '#st-lead,#st-follow,#st-leader']]],
  ['Le chant', [['title', 'Titre', '#st-title'], ['key', 'Tonalité', '#st-key'], ['orig', 'Version, ton d\'origine, mon instrument', '#st-orig'], ['meta', 'Tempo, mesure, style, séquence', '#st-meta'], ['beat', 'Pulsation du métronome', '#st-beat'], ['pills', 'Structure (C1, R…)', '#st-pills'], ['degs', 'Grilles en degrés', '#st-degs'], ['my', 'Ma ligne d\'arrangement', '#st-arr .stmy'], ['curve', 'Courbe d\'intensité', '#st-arr .stcurve'], ['lead', 'Lead (qui chante)', '#st-lead-name'], ['note', 'Note du set', '#st-note'], ['pnote', 'Mes notes perso', '#st-pnote']]],
  ['Paroles et accords', [['cp', 'Afficher les paroles / accords'], ['cptools', 'Outils (mode, taille, défilement)', '#st-cptools']]],
  ['Bas de l\'écran', [['vid', 'Filmer une vidéo (REC)', '#st-vid'], ['cues', 'Repères du leader', '#st-cues'], ['next', 'Chant suivant (les flèches restent)', '#st-next']]]];
const STAGE_PRESETS = { all: [], singer: ['degs', 'beat', 'metro', 'tune', 'curve', 'meta', 'orig'], min: ['prog', 'timer', 'metro', 'tune', 'vid', 'orig', 'meta', 'beat', 'degs', 'my', 'curve', 'lead', 'cptools'] };
function stHide() { try { return new Set(JSON.parse(pref('stHide', '[]'))); } catch (e) { return new Set(); } }
(() => { const st = document.createElement('style'); st.textContent = STAGE_EL.flatMap(g => g[1]).filter(e => e[2]).map(([k, , sel]) => sel.split(',').map(s => `#stage.h-${k} ${s}`).join(',') + '{display:none!important}').join('\n'); document.head.append(st); })();
function applyStageLayout() {
  const h = stHide(), el = $('#stage');
  for (const g of STAGE_EL) for (const [k, , sel] of g[1]) if (sel) el.classList.toggle('h-' + k, h.has(k));
}
applyStageLayout();
const stShown = k => k === 'cp' ? pref('stageCp', '1') === '1' : k === 'abl' ? ablMe() : !stHide().has(k);
function stageLayoutSheet() {
  const sh = sheet(`<p>Mon écran de scène</p><small class="rqh">Choisis ce que tu vois en mode scène. Réglage personnel, sur cet appareil : chacun compose le sien. Rien n'est supprimé.</small>
    <small>Partir d'un modèle</small><div class="seg stpre"><button data-pre="all">Tout</button><button data-pre="singer">Chant</button><button data-pre="min">Essentiel</button></div>
    ${STAGE_EL.map(([g, els]) => `<small>${esc(g)}</small><div class="stlay">${els.filter(([k]) => k !== 'abl' || midiOk()).map(([k, l]) => `<label class="chk"><input type="checkbox" data-sl="${k}"> ${esc(l)}</label>`).join('')}</div>`).join('')}
    <button class="cancel">OK</button>`);
  const mark = () => sh.querySelectorAll('[data-sl]').forEach(c => { c.checked = stShown(c.dataset.sl); });
  const refresh = () => { applyStageLayout(); drawAblBtn(); mark(); if (curView() === 'stage') render(); };
  mark();
  sh.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.sl; if (!k) return;
    if (k === 'cp') setPref('stageCp', e.target.checked ? '1' : '0');
    else if (k === 'abl') setPref('ablMe', e.target.checked ? '1' : '0');
    else { const h = stHide(); e.target.checked ? h.delete(k) : h.add(k); setPref('stHide', JSON.stringify([...h])); }
    haptic(); refresh();
  });
  sh.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { setPref('stHide', JSON.stringify(STAGE_PRESETS[b.dataset.pre])); setPref('stageCp', '1'); haptic(); refresh(); });
  return sh;
}
$('#stage .stset').addEventListener('click', () => stageLayoutSheet());

// ---------- Documents de l'évènement (programme, textes, plan… : PDF ou images joints au set) ----------
// Plusieurs documents par set, ajoutés par un responsable : chacun est envoyé dans le cloud (Cloudflare
// R2, même stockage que les enregistrements : <auteur>/<id du fichier>) pour que toute l'équipe les voie,
// et gardé sur l'appareil pour le hors-ligne. En mode scène, le bouton 📄 partage l'écran en deux : le
// chant d'un côté, le document de l'autre ; ‹ › (ou le nom du document) pour passer de l'un à l'autre.
// Ancien format (un seul « programme » : set.prog) : lu comme une liste d'un document.
const PROG_MAX = 30 * 1048576, PDFV = '3.11.174';
function docsOf(set) {
  if (!set || set.template) return [];
  if (Array.isArray(set.docs)) return set.docs.filter(d => d && d.f && d.n);
  const p = set.prog; return p && p.n ? [{ ...p, f: p.f || set.id }] : [];
}
const docKey = d => 'pg-' + d.f;
const docIsPdf = d => /pdf/i.test(d.t || '') || /\.pdf$/i.test(d.n || '');
const docIsImg = d => /^image\//.test(d.t || '') && !/hei[cf]|tiff/i.test(d.t);
const docIsTxt = d => /^text\/plain/.test(d.t || '') || /\.(txt|cho|chopro|md)$/i.test(d.n || '');
const docKind = d => docIsPdf(d) ? 'PDF' : docIsImg(d) ? 'Image' : (((d.n || '').match(/\.([a-z0-9]{1,5})$/i) || [])[1] || 'Fichier').toUpperCase();
const docName = d => (d.n || 'Document').replace(/\.(pdf|png|jpe?g|webp|gif)$/i, '');
const moTxt = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(b / 1024)) + ' Ko';
function setDocs(set, list) { edit('set', set, set.prog ? { docs: list, prog: null } : { docs: list }); }
let pdfLibP = null;
function pdfLib() {
  if (!pdfLibP) pdfLibP = new Promise((res, rej) => {
    if (window.pdfjsLib) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js?v=' + PDFV; res(window.pdfjsLib); return; }
    const sc = document.createElement('script'); sc.src = 'vendor/pdf.min.js?v=' + PDFV;
    sc.onload = () => { const L = window.pdfjsLib; if (!L) { pdfLibP = null; rej(new Error('Lecteur PDF indisponible')); return; } L.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js?v=' + PDFV; res(L); };
    sc.onerror = () => { pdfLibP = null; sc.remove(); rej(new Error('Lecteur PDF pas encore téléchargé : ouvre le document une fois avec Internet.')); };
    document.head.append(sc);
  });
  return pdfLibP;
}
// Photo très lourde : réduite (2400 px, JPEG) pour s'afficher vite et prendre peu de place
async function progShrink(file) {
  if (!/^image\/(jpeg|png|webp)/.test(file.type) || file.size < 1.5e6 || !window.createImageBitmap) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
    return b && b.size < file.size ? b : file;
  } catch (e) { return file; }
}
let progBusy = '';
function progPick(set, after) {
  if (!canEdit(set.team)) return;
  const inp = $('#prog-file'); inp.value = '';
  inp.onchange = async () => { const fs = [...(inp.files || [])]; if (fs.length) { await progUpload(set, fs); if (after) after(); } };
  inp.click();
}
async function progUpload(set, files) {
  if (!canEdit(set.team) || progBusy) return;
  progBusy = set.id; drawProgRow(set);
  let ok = 0; const errs = [];
  try {
    for (const file of files) {
      const pdf = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name || '');
      if (!pdf && !/^image\//.test(file.type)) { errs.push((file.name || 'fichier') + ' : choisis un PDF ou une image'); continue; }
      if (/hei[cf]/i.test(file.type)) { errs.push((file.name || 'photo') + ' : format HEIC non lisible, envoie une capture ou un PDF'); continue; }
      if (file.size > PROG_MAX) { errs.push((file.name || 'fichier') + ' : trop lourd (' + moTxt(file.size) + ', 30 Mo max.)'); continue; }
      try {
        const blob = pdf ? file : await progShrink(file), type = pdf ? 'application/pdf' : (blob.type || file.type);
        const f = uid(), v = Date.now(), d = { f, n: (file.name || (pdf ? 'Document.pdf' : 'Document')).slice(0, 80), t: type, s: blob.size, v, o: '' };
        if (sb && user) {
          if (!navigator.onLine) throw new Error('pas de connexion Internet');
          if (await r2On()) {
            const { url } = await r2Call({ op: 'put', id: f, why: 'doc' });
            const r = await fetch(url, { method: 'PUT', body: blob, headers: { 'Content-Type': type } });
            if (!r.ok) throw new Error('Cloudflare : erreur ' + r.status);
          } else {
            const { error } = await sb.storage.from('audio').upload(user.id + '/' + f, blob, { upsert: true, contentType: type });
            if (error) throw error;
          }
          d.o = user.id;
        } else if (set.team) throw new Error('connecte-toi pour le partager avec l\'équipe');
        await putAudio({ id: docKey(d), blob, prog: 1, v, up: !!d.o });
        progMem.set(d.f, { v, blob });
        setDocs(set, [...docsOf(set), d]);
        ok++;
      } catch (e) { errs.push((file.name || 'fichier') + ' : ' + errText(e)); }
    }
  } finally { progBusy = ''; drawProgRow(set); if (curView() === 'stage') render(); }
  if (ok) toast('📄 ' + (ok > 1 ? ok + ' documents ajoutés' : 'Document ajouté') + (set.team ? ' : l\'équipe les verra en mode scène' : '') + ' ✓' + (errs.length ? ' · ' + errs.length + ' non envoyé' + (errs.length > 1 ? 's' : '') : ''));
  if (errs.length) setTimeout(() => toast('Non envoyé : ' + errs.join(' · ')), ok ? 2600 : 0);
}
function docRemove(set, d) {
  if (!canEdit(set.team)) return;
  setDocs(set, docsOf(set).filter(x => x.f !== d.f));
  progMem.delete(d.f);
  // le fichier est effacé un peu plus tard (le temps de pouvoir annuler)
  setTimeout(() => {
    const s = sets.get(set.id); if (s && docsOf(s).some(x => x.f === d.f && x.v === d.v)) return;
    delAudio(docKey(d)).catch(() => {});
    if (sb && user && d.o === user.id) { r2Call({ op: 'delete', id: d.f }).catch(() => {}); sb.storage.from('audio').remove([d.o + '/' + d.f]).catch(() => {}); }
  }, 30000);
  toast('Document retiré');
}
function docMove(set, d, k) {
  const l = docsOf(set), i = l.findIndex(x => x.f === d.f), j = i + k; if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]]; setDocs(set, l);
}
// Le fichier : mémoire, puis appareil, puis cloud (et on le garde sur l'appareil)
const progMem = new Map(), progLoading = new Map();
function docBlob(set, d) {
  const m = progMem.get(d.f); if (m && m.v === d.v) return Promise.resolve(m.blob);
  const k = d.f + ':' + d.v; if (progLoading.has(k)) return progLoading.get(k);
  const pr = (async () => {
    const a = await getAudio(docKey(d)).catch(() => null);
    if (a && a.blob && a.v === d.v) { progMem.set(d.f, { v: d.v, blob: a.blob }); return a.blob; }
    if (!d.o) throw new Error('Ce document est seulement sur l\'appareil qui l\'a ajouté.');
    if (!sb || !user) throw new Error('Connecte-toi pour récupérer le document.');
    if (!navigator.onLine) throw new Error('Document pas encore téléchargé sur cet appareil : ouvre-le une fois avec Internet.');
    let data = null;
    if (await r2On()) { try { const { url } = await r2Call({ op: 'get', id: d.f, owner: d.o, set: set.id }); const r = await fetch(url); if (r.ok) data = await r.blob(); } catch (e) {} }
    if (!data) { const res = await sb.storage.from('audio').download(d.o + '/' + d.f); if (res.error || !res.data) throw new Error('Document introuvable dans le cloud : demande à ' + (set.team ? 'la personne qui l\'a ajouté' : 'l\'appareil qui l\'a ajouté') + ' de le renvoyer.'); data = res.data; }
    const blob = new Blob([await data.arrayBuffer()], { type: d.t || data.type });
    await putAudio({ id: docKey(d), blob, prog: 1, v: d.v, up: true }).catch(() => {});
    progMem.set(d.f, { v: d.v, blob });
    return blob;
  })().finally(() => progLoading.delete(k));
  progLoading.set(k, pr);
  return pr;
}
// Téléchargés à l'avance (set ouvert, sets à venir) pour les avoir en mode scène même sans réseau
async function progPrefetch(set) {
  let pdf = false;
  for (const d of docsOf(set)) { try { await docBlob(set, d); if (docIsPdf(d)) pdf = true; } catch (e) {} }
  if (pdf) { pdfLib().catch(() => {}); fetch('vendor/pdf.worker.min.js?v=' + PDFV).catch(() => {}); }
}
// Afficheur (PDF page par page, ou image) avec zoom et passage d'un document à l'autre ;
// utilisé en mode scène et en plein écran. pick(set) / choose(set, f) : document affiché.
function docView(root, pick, choose, opt = {}) {
  const pane = root.querySelector('.stdpages'), st = { key: '', set: null, pdf: null, tok: 0, url: '', w: 0, zoom: Math.min(3, Math.max(1, +pref('stDocZ', '1') || 1)) };
  let paintT = 0;
  const msg = (t, retry) => { pane.innerHTML = `<p class="stdmsg">${esc(t)}</p>${retry ? '<button type="button" class="stdretry" data-dretry>Réessayer</button>' : ''}`; };
  function clear() { st.key = ''; st.set = null; st.tok++; if (st.pdf) { try { st.pdf.destroy(); } catch (e) {} st.pdf = null; } if (st.url) { URL.revokeObjectURL(st.url); st.url = ''; } pane.innerHTML = ''; }
  async function paint() {
    if (!st.pdf) return;
    const tok = ++st.tok, w = pane.clientWidth - 16; if (w < 40) return;
    const keep = pane.scrollHeight > pane.clientHeight ? pane.scrollTop / pane.scrollHeight : 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cssW = Math.round(w * st.zoom);
    for (const c of pane.querySelectorAll('canvas.stdpg')) {
      const pg = await st.pdf.getPage(+c.dataset.pg); if (tok !== st.tok) return;
      const v1 = pg.getViewport({ scale: 1 }); let scale = cssW / v1.width * dpr;
      const px = v1.width * v1.height * scale * scale; if (px > 9e6) scale *= Math.sqrt(9e6 / px); // mémoire du téléphone
      const vp = pg.getViewport({ scale }), tmp = document.createElement('canvas');
      tmp.width = Math.floor(vp.width); tmp.height = Math.floor(vp.height);
      await pg.render({ canvasContext: tmp.getContext('2d'), viewport: vp }).promise; if (tok !== st.tok) return;
      c.width = tmp.width; c.height = tmp.height; c.getContext('2d').drawImage(tmp, 0, 0);
      c.style.width = cssW + 'px'; c.style.height = Math.round(cssW * v1.height / v1.width) + 'px';
    }
    if (keep) pane.scrollTop = keep * pane.scrollHeight;
  }
  const repaint = () => { clearTimeout(paintT); paintT = setTimeout(paint, 180); };
  function applyZoom() { const im = pane.querySelector('img.stdimg'); const tx = pane.querySelector('.stdtxt'); if (im) im.style.width = st.zoom * 100 + '%'; else if (tx) tx.style.fontSize = 15 * st.zoom + 'px'; else repaint(); root.querySelector('[data-dz="-1"]').disabled = st.zoom <= 1; root.querySelector('[data-dz="1"]').disabled = st.zoom >= 3; }
  const curDoc = set => { const l = docsOf(set), f = pick(set); return l.find(x => x.f === f) || l[0] || null; };
  function drawBar(set, d) {
    const l = docsOf(set), i = d ? l.findIndex(x => x.f === d.f) : -1, many = l.length > 1;
    root.querySelector('.stdn').textContent = d ? (many ? (i + 1) + '/' + l.length + ' · ' : '📄 ') + docName(d) : '';
    root.querySelector('.stdn').classList.toggle('many', many);
    root.querySelector('[data-dp]').classList.toggle('hidden', !many); root.querySelector('[data-dn]').classList.toggle('hidden', !many);
    root.querySelector('[data-dp]').disabled = i <= 0; root.querySelector('[data-dn]').disabled = i >= l.length - 1;
  }
  async function show(set) {
    const d = curDoc(set); drawBar(set, d); st.set = set;
    if (!d) { clear(); st.set = set; return; }
    const key = d.f + ':' + d.v; if (st.key === key) return;
    clear(); st.key = key; st.set = set; const tok = st.tok;
    msg('Chargement de « ' + docName(d) + ' »…');
    try {
      const blob = await docBlob(set, d); if (st.key !== key || tok !== st.tok) return;
      if (docIsPdf(d)) {
        const L = await pdfLib();
        const doc = await L.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
        if (st.key !== key || tok !== st.tok) { doc.destroy(); return; }
        st.pdf = doc; pane.innerHTML = '';
        for (let i = 1; i <= doc.numPages; i++) { const c = document.createElement('canvas'); c.className = 'stdpg'; c.dataset.pg = i; c.setAttribute('aria-label', 'Page ' + i); pane.append(c); }
        st.w = pane.clientWidth; await paint();
      } else if (docIsTxt(d)) {
        const pre = document.createElement('pre'); pre.className = 'stdtxt'; pre.textContent = (await blob.text()).slice(0, 400000); if (st.key !== key || tok !== st.tok) return;
        pane.innerHTML = ''; pane.append(pre);
      } else if (!docIsImg(d) && opt.list) {
        pane.innerHTML = `<div class="stdmsg"><p>« ${esc(d.n || 'Fichier')} » ne s'affiche pas dans l'app.</p><button type="button" class="stdretry" data-dsend>Ouvrir ou envoyer</button></div>`;
        pane.querySelector('[data-dsend]').onclick = () => docSend(set, d);
      } else {
        st.url = URL.createObjectURL(blob); pane.innerHTML = '';
        const im = new Image(); im.className = 'stdimg'; im.alt = docName(d); im.src = st.url; pane.append(im);
      }
      applyZoom(); pane.scrollTop = 0;
    } catch (e) { if (st.key === key) { msg(errText(e), true); st.key = 'err:' + key; } }
  }
  const go = k => { const s = st.set; if (!s) return; const l = docsOf(s), d = curDoc(s), i = d ? l.findIndex(x => x.f === d.f) : -1, n = l[i + k]; if (!n) return; choose(s, n.f); haptic(); show(s); };
  function listSheet() {
    const s = st.set; if (!s) return; if (opt.list) { opt.list(s); return; } const l = docsOf(s), d = curDoc(s), ed = canEdit(s.team);
    const sh = sheet(`<p>Documents de l'évènement</p><div class="dlist">${l.map((x, i) => `<button type="button" class="dlpick${d && x.f === d.f ? ' on' : ''}" data-f="${esc(x.f)}"><i>${i + 1}</i><span>${esc(docName(x))}</span><small>${docIsPdf(x) ? 'PDF' : 'Image'}</small></button>`).join('')}</div>${ed ? '<button type="button" class="alt dladd">+ Ajouter des documents</button>' : ''}<button type="button" class="cancel">Fermer</button>`);
    sh.addEventListener('click', e => {
      const b = e.target.closest('[data-f]'); if (b) { sh.remove(); choose(s, b.dataset.f); show(s); return; }
      if (e.target.closest('.dladd')) { sh.remove(); progPick(s, () => { const nl = docsOf(sets.get(s.id) || s); if (nl.length) choose(s, nl[nl.length - 1].f); show(sets.get(s.id) || s); }); }
    });
  }
  root.addEventListener('click', e => {
    const z = e.target.closest('[data-dz]'); if (z) { st.zoom = Math.min(3, Math.max(1, st.zoom + +z.dataset.dz * .25)); setPref('stDocZ', String(st.zoom)); applyZoom(); haptic(); return; }
    if (e.target.closest('[data-dp]')) { go(-1); return; }
    if (e.target.closest('[data-dn]')) { go(1); return; }
    if (e.target.closest('.stdn')) { listSheet(); return; }
    if (e.target.closest('[data-dretry]') && st.set) { const s = st.set; st.key = ''; show(s); }
  });
  if (window.ResizeObserver) new ResizeObserver(() => { const w = pane.clientWidth; if (w && Math.abs(w - st.w) > 24) { st.w = w; repaint(); } }).observe(pane);
  return { show, clear, go };
}
const DOCBAR = '<div class="stdbar"><button type="button" class="stdnav" data-dp aria-label="Document précédent">‹</button><b class="stdn" role="button" tabindex="0" title="Choisir un document"></b><button type="button" class="stdnav" data-dn aria-label="Document suivant">›</button><button type="button" data-dz="-1" aria-label="Dézoomer">−</button><button type="button" data-dz="1" aria-label="Zoomer">+</button><button type="button" class="stdx" data-dx aria-label="Fermer">✕</button></div><div class="stdpages"></div>';
// Mode scène : document affiché retenu par set (sur cet appareil)
const stDocPick = set => pref('stDocF:' + set.id, ''), stDocChoose = (set, f) => setPref('stDocF:' + set.id, f);
let stDocV = null;
const stDocView = () => stDocV || (stDocV = docView($('#st-doc'), stDocPick, stDocChoose));
function drawStageDoc(set) {
  const l = docsOf(set), b = $('#st-docb'), on = !!l.length && pref('stDoc', '0') === '1';
  b.classList.toggle('hidden', !l.length && !canEdit(set.team));
  b.classList.toggle('on', on); b.classList.toggle('add', !l.length);
  b.querySelector('.stbl').textContent = l.length > 1 ? ' Documents (' + l.length + ')' : ' Programme';
  b.title = l.length ? (on ? 'Masquer les documents' : 'Afficher les documents (écran partagé)') : 'Ajouter le programme ou des documents (PDF, image)';
  $('#stage').classList.toggle('withdoc', on);
  if (on) stDocView().show(set);
}
$('#st-docb').onclick = () => {
  const t = topNav(), set = t && sets.get(t.id); if (!set) return;
  if (!docsOf(set).length) { progPick(set); setPref('stDoc', '1'); return; }
  setPref('stDoc', pref('stDoc', '0') === '1' ? '0' : '1'); haptic(); drawStageDoc(set);
};
$('#st-doc [data-dx]').onclick = () => { setPref('stDoc', '0'); const t = topNav(), set = t && sets.get(t.id); if (set) drawStageDoc(set); };
// Séparation : glisser pour changer la part du document (25 % à 75 %), double-toucher = moitié-moitié
function docSplit(sp, dv, key) {
  const setR = r => sp.style.setProperty('--stdr', String(Math.round(Math.max(.25, Math.min(.75, r)) * 1000) / 1000));
  setR(+pref(key, '.5') || .5);
  dv.addEventListener('pointerdown', e => {
    e.preventDefault(); try { dv.setPointerCapture(e.pointerId); } catch (er) {}
    const r = sp.getBoundingClientRect(), row = getComputedStyle(sp).flexDirection === 'row';
    const mv = ev => setR(row ? (r.right - ev.clientX) / r.width : (r.bottom - ev.clientY) / r.height);
    const up = () => { dv.removeEventListener('pointermove', mv); dv.removeEventListener('pointerup', up); dv.removeEventListener('pointercancel', up); setPref(key, sp.style.getPropertyValue('--stdr')); };
    dv.addEventListener('pointermove', mv); dv.addEventListener('pointerup', up); dv.addEventListener('pointercancel', up);
  });
  dv.addEventListener('dblclick', () => { setR(.5); setPref(key, '.5'); });
}
docSplit($('#stage .stsplit'), $('#stage .stdiv'), 'stDocR');
// Page du set : ligne « Programme / Documents »
function drawProgRow(set) {
  const b = $('#set-progb'); if (!b || !set) return;
  const l = docsOf(set), ed = canEdit(set.team);
  b.classList.toggle('hidden', !!set.template || (!l.length && !ed));
  b.classList.toggle('add', !l.length);
  b.querySelector('span').textContent = progBusy === set.id ? 'Envoi des documents…' : l.length > 1 ? 'Documents (' + l.length + ') : ' + l.map(docName).join(', ') : l.length ? 'Programme : ' + docName(l[0]) : 'Programme, PDF, photo…';
  b.querySelector('em').textContent = l.length ? 'Voir' : 'Ajouter';
  if (l.length) setTimeout(() => progPrefetch(set), 400);
}
$('#set-progb').onclick = () => { const s = curSet(); if (!s || progBusy) return; if (!docsOf(s).length) progPick(s); else docsSheet(s); };
function docsSheet(set) {
  const ed = canEdit(set.team), sh = sheet('<div class="dsbody"></div>');
  const draw = () => {
    const s = sets.get(set.id) || set, l = docsOf(s);
    if (!l.length) { sh.remove(); return; }
    sh.querySelector('.dsbody').innerHTML = `<p>Documents de l'évènement</p><small>${set.team ? 'Visibles par toute l\'équipe en mode scène. ' : ''}Touche un document pour l'ouvrir.</small><div class="dlist">${l.map((x, i) => `<div class="dlrow"><button type="button" class="dlpick" data-open="${esc(x.f)}"><i>${i + 1}</i><span>${esc(docName(x))}</span><small>${docIsPdf(x) ? 'PDF' : 'Image'} · ${moTxt(x.s || 0)}</small></button>${ed ? `<button type="button" class="dlb" data-up="${esc(x.f)}" aria-label="Monter"${i ? '' : ' disabled'}>↑</button><button type="button" class="dlb" data-down="${esc(x.f)}" aria-label="Descendre"${i < l.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="dlb del" data-del="${esc(x.f)}" aria-label="Retirer">✕</button>` : ''}</div>`).join('')}</div><button type="button" class="ok dlstage">Mode scène avec les documents</button>${ed ? '<button type="button" class="alt dladd">+ Ajouter des documents</button>' : ''}<button type="button" class="cancel">Fermer</button>`;
  };
  draw();
  sh.addEventListener('click', e => {
    const s = sets.get(set.id) || set, l = docsOf(s), by = a => l.find(x => x.f === e.target.closest('[' + a + ']').getAttribute(a));
    if (e.target.closest('[data-open]')) { const d = by('data-open'); sh.remove(); progViewer(s, d.f); return; }
    if (e.target.closest('[data-up]')) { docMove(s, by('data-up'), -1); draw(); drawProgRow(s); return; }
    if (e.target.closest('[data-down]')) { docMove(s, by('data-down'), 1); draw(); drawProgRow(s); return; }
    if (e.target.closest('[data-del]')) { const d = by('data-del'); ask('Retirer « ' + docName(d) + ' » de ce set ?' + (s.team ? ' L\'équipe ne le verra plus.' : ''), () => { docRemove(s, d); draw(); drawProgRow(s); }, 'Retirer'); return; }
    if (e.target.closest('.dlstage')) { sh.remove(); setPref('stDoc', '1'); openStage(s, 0); return; }
    if (e.target.closest('.dladd')) { progPick(s, () => { draw(); drawProgRow(sets.get(s.id) || s); }); }
  });
}
function progViewer(set, f, opt) {
  const ov = document.createElement('div'); ov.className = 'progview';
  ov.innerHTML = '<div class="stdoc">' + DOCBAR + '</div>';
  document.body.append(ov);
  let cur = f || '';
  const v = docView(ov.querySelector('.stdoc'), () => cur, (s, x) => { cur = x; }, opt); v.show(set);
  ov.querySelector('[data-dx]').onclick = () => { v.clear(); ov.remove(); };
}

// ---------- Documents joints à une note (photos, images, PDF, autres fichiers) ----------
// Même principe que les documents d'un set : { f: fichier, n: nom, t: type, s: taille, v: version, o: auteur }.
// Le fichier est d'abord gardé sur l'appareil (marche hors ligne), puis envoyé dans le cloud (o = '' tant
// qu'il n'y est pas) ; il compte dans la place du compte, comme les enregistrements.
let noteDocV = null, noteDocF = '';
const noteDocOpt = { list: n => noteDocsSheet(n) };
const noteObj = async id => { if (cur && cur.id === id) return cur; const p = pend.get('note:' + id), n = (p && p[1]) || await get('notes', id); return cur && cur.id === id ? cur : n; };
function setNoteDocs(n, docs, quiet) {
  if (cur === n) captureNote();
  edit('note', n, quiet ? { docs } : { docs, edited: Date.now() });
  if (cur === n) drawNoteDocs();
}
function noteDocClose() { noteDocF = ''; $('#editor').classList.remove('withdoc'); if (noteDocV) noteDocV.clear(); }
function noteDocOpen(f) {
  if (!cur) return; noteDocF = f; hideSugg(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  $('#editor').classList.add('withdoc');
  if (!noteDocV) {
    const box = $('#n-docv'); box.innerHTML = DOCBAR.replace('<button type="button" class="stdx"', '<button type="button" data-dfull aria-label="Plein écran" title="Plein écran">⛶</button><button type="button" class="stdx"');
    noteDocV = docView(box, () => noteDocF, (n, x) => { noteDocF = x; drawNoteDocs(); }, noteDocOpt);
    box.querySelector('[data-dx]').onclick = () => { noteDocClose(); drawNoteDocs(); };
    box.querySelector('[data-dfull]').onclick = () => { if (cur) progViewer(cur, noteDocF, noteDocOpt); };
    docSplit($('#editor .stsplit'), $('#editor .stdiv'), 'nDocR');
  }
  noteDocV.show(cur); drawNoteDocs();
}
// Vignettes sous le titre (petites images, gardées en mémoire)
const docThumbs = new Map();
async function docThumb(n, d) {
  if (docThumbs.has(d.f)) return docThumbs.get(d.f);
  const a = await getAudio(docKey(d)).catch(() => null), had = progMem.has(d.f), blob = (a && a.blob) || (d.o ? await docBlob(n, d).catch(() => null) : null); if (!had && noteDocF !== d.f) progMem.delete(d.f);
  if (!blob) return '';
  const u = URL.createObjectURL(blob);
  try {
    const im = new Image(); im.src = u; await im.decode();
    const k = Math.max(168 / im.naturalWidth, 168 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k, c = document.createElement('canvas'); c.width = c.height = 168;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 168, 168); g.drawImage(im, (168 - w) / 2, (168 - h) / 2, w, h);
    const t = c.toDataURL('image/jpeg', .75); docThumbs.set(d.f, t); return t;
  } catch (e) { return ''; } finally { URL.revokeObjectURL(u); }
}
function drawNoteDocs() {
  const box = $('#n-docs'), n = cur, l = docsOf(n); if (!box) return;
  box.classList.toggle('hidden', !l.length);
  html(box, l.length ? l.map(d => `<button type="button" class="ndoc${d.f === noteDocF ? ' on' : ''}" data-f="${esc(d.f)}" title="${esc(d.n || '')}"><span class="ndt">${docIsImg(d) ? (docThumbs.has(d.f) ? `<img src="${docThumbs.get(d.f)}" alt="">` : '🖼') : `<b>${esc(docKind(d))}</b>`}</span><small>${user && !d.o ? '⏳ ' : ''}${esc(docName(d))}</small></button>`).join('') + '<button type="button" class="ndoc ndm" data-ndm aria-label="Gérer les documents"><span class="ndt">⋯</span><small>Gérer</small></button>' : '');
  for (const d of l) if (docIsImg(d) && !docThumbs.has(d.f)) docThumb(n, d).then(t => { const sp = t && cur === n && box.querySelector('[data-f="' + CSS.escape(d.f) + '"] .ndt'); if (sp && !sp.querySelector('img')) drawNoteDocs(); });
  if (noteDocF) { if (!l.some(d => d.f === noteDocF)) { noteDocClose(); drawNoteDocs(); } else noteDocV.show(n); }
}
$('#n-docs').addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (b) { if (b.dataset.f === noteDocF) { noteDocClose(); drawNoteDocs(); } else noteDocOpen(b.dataset.f); haptic(); return; }
  if (e.target.closest('[data-ndm]') && cur) noteDocsSheet(cur);
});
$('#n-doc').onclick = () => noteDocAdd();
function noteDocAdd() {
  const n = cur; if (!n) return;
  const sh = sheet('<p>Ajouter à la note</p><button type="button" class="alt" data-k="cam">📷 Prendre une photo</button><button type="button" class="alt" data-k="img">🖼 Choisir des images</button><button type="button" class="alt" data-k="file">📄 PDF ou autre fichier</button><button type="button" class="cancel">Annuler</button>');
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const inp = $('#n-in-' + b.dataset.k); inp.value = ''; inp.onchange = () => { const fs = [...(inp.files || [])]; if (fs.length) noteAttach(n, fs); };
    inp.click(); sh.remove();
  });
}
// Photo d'iPhone (HEIC) : convertie en JPEG si cet appareil sait la lire
async function heicJpeg(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('conversion')), 'image/jpeg', .86));
}
async function noteAttach(n, files) {
  const id = n.id, add = [], errs = []; toast('Ajout en cours…');
  for (const file of files) {
    let name = (file.name || 'Document').slice(-90), type = file.type || (/\.pdf$/i.test(name) ? 'application/pdf' : 'application/octet-stream');
    if (file.size > PROG_MAX) { errs.push(name + ' : trop lourd (' + moTxt(file.size) + ', 30 Mo max.)'); continue; }
    if (!file.size) { errs.push(name + ' : fichier vide'); continue; }
    try {
      let b = file;
      if (/hei[cf]/i.test(type) || /\.hei[cf]$/i.test(name)) { try { b = await heicJpeg(file); name = name.replace(/\.hei[cf]$/i, '') + '.jpg'; type = 'image/jpeg'; } catch (e) {} }
      else if (/^image\//.test(type)) { b = await progShrink(file); if (b !== file) { type = b.type; name = name.replace(/\.(png|webp|jpe?g)$/i, '') + '.jpg'; } }
      const blob = new Blob([await b.arrayBuffer()], { type }), d = { f: uid(), n: name, t: type, s: blob.size, v: Date.now(), o: '' };
      await putAudio({ id: docKey(d), blob, prog: 1, v: d.v, up: false }); add.push(d);
    } catch (e) { errs.push(name + ' : ' + (e && e.name === 'QuotaExceededError' ? 'plus de place sur l\'appareil' : errText(e))); }
  }
  if (add.length) {
    const o = await noteObj(id) || n; if (o.deleted) return;
    setNoteDocs(o, [...docsOf(o), ...add]); if (cur !== o) flush();
    if (add.some(docIsPdf)) { pdfLib().catch(() => {}); fetch('vendor/pdf.worker.min.js?v=' + PDFV).catch(() => {}); }
    toast('📎 ' + (add.length > 1 ? add.length + ' documents ajoutés' : 'Document ajouté') + ' ✓'); noteDocsSoon(100); if (typeof durable === 'function') durable().catch(() => {});
  }
  if (errs.length) setTimeout(() => toast('Non ajouté : ' + errs.join(' · ')), add.length ? 2600 : 0);
}
// Envoi des documents pas encore dans le cloud, puis récupération de ceux des notes récentes (hors ligne)
let ndT = 0, ndRun = false, ndAgain = false;
function noteDocsSoon(ms = 1500) { clearTimeout(ndT); ndT = setTimeout(noteDocsSync, ms); }
async function noteDocsSync() {
  if (!linked() || !navigator.onLine) return; if (ndRun) { ndAgain = true; return; }
  ndRun = true; const me = user.id, qk = 'docQuotaAt-' + me;
  try {
    for (const x of await allNotes()) {
      if (x.deleted || !docsOf(x).length) continue;
      for (const d of docsOf(await noteObj(x.id) || x)) {
        if (!linked() || user.id !== me) return;
        const a = await getAudio(docKey(d)).catch(() => null);
        if (d.o) { if (!(a && a.blob) && (cur && cur.id === x.id || (x.edited || 0) > Date.now() - 30 * DAY) && !evicted().has(docKey(d))) { try { await docBlob(x, d); if (noteDocF !== d.f) progMem.delete(d.f); } catch (e) {} } continue; }
        if (!a || !a.blob || Date.now() - +pref(qk, '0') < 6 * 3600000) continue;
        try {
          if (await r2On()) {
            const { url } = await r2Call({ op: 'put', id: d.f, size: a.blob.size }), r = await fetch(url, { method: 'PUT', body: a.blob, headers: { 'Content-Type': d.t || 'application/octet-stream' } });
            if (!r.ok) throw new Error('Cloudflare : erreur ' + r.status);
          } else { const { error } = await sb.storage.from('audio').upload(me + '/' + d.f, a.blob, { upsert: true, contentType: d.t || 'application/octet-stream' }); if (error) throw error; }
        } catch (e) { if (isQuota(e)) { setPref(qk, String(Date.now())); toast('Ta place dans le cloud est pleine : ce document reste sur cet appareil.'); } else console.warn('document de note', e); continue; }
        await putAudio({ ...a, up: true });
        const o = await noteObj(x.id), l = docsOf(o);
        if (o && !o.deleted && l.some(y => y.f === d.f)) { setNoteDocs(o, l.map(y => y.f === d.f ? { ...y, o: me } : y), true); }
        else if (!o || !o.deleted) cloudRemove([d.f]); // retiré pendant l'envoi
      }
    }
  } catch (e) { console.warn('documents des notes', e); } finally { ndRun = false; if (ndAgain) { ndAgain = false; noteDocsSoon(300); } }
}
addEventListener('online', () => noteDocsSoon(3000));
// Ouvrir avec une autre app, envoyer (WhatsApp, e-mail…) ou, à défaut, enregistrer dans les Téléchargements
async function docSend(n, d) {
  let f; try { f = new File([await docBlob(n, d)], (d.n || 'Document').replace(/[\\/:*?"<>|]/g, '-'), { type: d.t || 'application/octet-stream' }); } catch (e) { toast(errText(e)); return; }
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  download(f); toast('Enregistré dans tes Téléchargements');
}
async function noteDocRemove(id, d) {
  const n = await noteObj(id); if (!n) return;
  setNoteDocs(n, docsOf(n).filter(x => x.f !== d.f)); progMem.delete(d.f); docThumbs.delete(d.f); toast('Document retiré');
  delAudio(docKey(d)).catch(() => {}); if (user && d.o === user.id) cloudRemove([d.f]);
}
function noteDocsSheet(n) {
  const sh = sheet('<div class="dsbody"></div>'), N = () => cur && cur.id === n.id ? cur : n;
  const draw = () => {
    const l = docsOf(N()); if (!l.length) { sh.remove(); return; }
    sh.querySelector('.dsbody').innerHTML = `<p>Documents de la note</p><div class="dlist">${l.map((x, i) => `<div class="dlrow"><button type="button" class="dlpick${x.f === noteDocF ? ' on' : ''}" data-open="${esc(x.f)}"><i>${i + 1}</i><span>${esc(docName(x))}</span><small>${esc(docKind(x))} · ${moTxt(x.s || 0)}</small></button><button type="button" class="dlb" data-m="${esc(x.f)}" aria-label="Options du document">⋯</button></div>`).join('')}</div><button type="button" class="alt nadd">+ Ajouter</button><button type="button" class="cancel">Fermer</button>`;
  };
  draw();
  sh.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) { sh.remove(); const ov = document.querySelector('.progview'); if (ov) ov.querySelector('[data-dx]').click(); noteDocOpen(o.dataset.open); return; }
    if (e.target.closest('.nadd')) { sh.remove(); noteDocAdd(); return; }
    const m = e.target.closest('[data-m]'); if (!m) return;
    const l = docsOf(N()), i = l.findIndex(x => x.f === m.dataset.m), d = l[i]; if (!d) return;
    const s2 = sheet(`<p>${esc(docName(d))}</p><button type="button" class="alt" data-a="send">Ouvrir ailleurs ou envoyer</button><button type="button" class="alt" data-a="name">Renommer</button>${i ? '<button type="button" class="alt" data-a="up">Monter</button>' : ''}${i < l.length - 1 ? '<button type="button" class="alt" data-a="down">Descendre</button>' : ''}<button type="button" class="alt danger" data-a="del">Retirer de la note</button><button type="button" class="cancel">Annuler</button>`);
    s2.addEventListener('click', ev => {
      const a = ev.target.closest('[data-a]'); if (!a) return; s2.remove();
      const k = a.dataset.a, L = docsOf(N()).slice(), j = L.findIndex(x => x.f === d.f); if (j < 0) return;
      if (k === 'send') docSend(N(), d);
      else if (k === 'up' || k === 'down') { const t = j + (k === 'up' ? -1 : 1); [L[j], L[t]] = [L[t], L[j]]; setNoteDocs(N(), L); draw(); }
      else if (k === 'del') ask('Retirer « ' + docName(d) + ' » de la note ? Le fichier sera effacé.', async () => { await noteDocRemove(n.id, d); draw(); }, 'Retirer');
      else {
        const s3 = sheet('<p>Nom du document</p><input class="fld ndn" type="text" maxlength="80" autocomplete="off" enterkeyhint="done"><button type="button" class="ok ndgo">Renommer</button><button type="button" class="cancel">Annuler</button>'), inp = s3.querySelector('.ndn'); inp.value = docName(d); setTimeout(() => inp.focus(), 60);
        const ok = () => { const v = clean(inp.value); if (!v) return; s3.remove(); const ext = docName(d) !== d.n ? (d.n.match(/\.[a-z0-9]+$/i) || [''])[0] : ((d.n || '').match(/\.[a-z0-9]{1,5}$/i) || [''])[0]; setNoteDocs(N(), docsOf(N()).map(x => x.f === d.f ? { ...x, n: ext && !v.toLowerCase().endsWith(ext.toLowerCase()) ? v + ext : v } : x)); draw(); };
        s3.querySelector('.ndgo').onclick = ok; inp.addEventListener('keydown', ev2 => { if (ev2.key === 'Enter') { ev2.preventDefault(); ok(); } });
      }
    });
  });
}
// Coller ou déposer un fichier dans la note
body.addEventListener('paste', e => { const c = e.clipboardData, fs = c ? [...c.files] : []; if (!fs.length || !cur || (c.getData('text/plain') || '').trim()) return; e.preventDefault(); noteAttach(cur, fs); });
$('#editor').addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
$('#editor').addEventListener('drop', e => { const fs = e.dataTransfer ? [...e.dataTransfer.files] : []; if (!fs.length || !cur) return; e.preventDefault(); noteAttach(cur, fs); });


// ---------- Pense-bête de répétition (privé) ----------
// Un par set : chants « à retravailler » avec une note, notes générales, enregistrements du jour.
const recapId = set => 'rp-' + (user ? user.id : 'local') + '-' + set.id;
const recapOf = set => { const o = pnotes.get(recapId(set)); return o && !o.deleted && o.type === 'recap' ? o : null; };
// ---------- Fiche pour le son ----------
// Qui joue quoi sur ce set → liste des entrées de la console, besoins en retours et déroulé
// (lead et séquence par chant), en texte à envoyer à la personne au son. Rangé dans set.snd.
const SND_IN = [[/^(lead|chant)$/i, 'micro chant'], [/chœur|chori/i, 'micro chant'], [/piano|clavier/i, '2 DI (stéréo)'], [/basse/i, 'DI'],
  [/guitare électrique/i, 'micro ampli (ou DI)'], [/guitare/i, 'DI (ou micro)'], [/batterie/i, 'micros batterie (grosse caisse, caisse claire, overheads)'],
  [/percu/i, 'micro percussions'], [/sax|trompette|violon|flûte|clarinette/i, 'micro instrument'], [/direction/i, 'micro d\'ordre (pour parler à l\'équipe)']];
// Icône « enceinte de studio » (caisson, tweeter, boomer)
const SPK = '<svg class="spk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.2"/><circle cx="12" cy="7.2" r="1.9"/><circle cx="12" cy="14.8" r="4.2"/><circle cx="12" cy="14.8" r="1.3"/></svg>';
const SND_NEEDS = ['micro chant', 'micro chant sans fil', 'micro casque', 'DI (mono)', '2 DI (stéréo)', 'micro ampli', 'micro ampli (ou DI)', 'micro instrument', 'micros batterie (grosse caisse, caisse claire, overheads)', 'micro grosse caisse + 1 overhead', 'sa propre console (1 sortie)', 'pas d\'entrée'];
const sndNeed = w => clean(w.need || '') || (SND_IN.find(([re]) => re.test(w.r || '')) || [])[1] || 'à voir';
function sndText(set) {
  const o = set.snd || {}, who = (o.who || []).filter(w => !/^(son|projection)$/i.test(w.r || '')), its = itemsOf(set.id);
  const rank = w => { const k = SND_IN.findIndex(([re]) => re.test(w.r || '')); return k < 0 ? 99 : k; };
  const L = ['🔊 *Fiche son · ' + (clean(set.name || '') || 'Set') + '*', [set.date && dLong(set.date), set.time && set.time.replace(':', 'h'), set.place].filter(Boolean).join(' · '), ''];
  let n = 0;
  if (who.length) { L.push('*Entrées*'); [...who].sort((a, b) => rank(a) - rank(b)).forEach(w => L.push(++n + '. ' + (w.r || '?') + ' – ' + (w.n || '?') + ' : ' + sndNeed(w))); }
  const seq = its.filter(it => (songs.get(it.songId) || {}).abseq);
  if (seq.length) L.push(++n + '. Séquences (Ableton) : 2 DI (stéréo)' + (seq.some(it => songs.get(it.songId).abseq.click) ? ' · clic à envoyer dans les retours' : ''));
  L.push('', '*Retours* : ' + (who.length ? who.length + ' musicien' + (who.length > 1 ? 's' : '') : 'à préciser'));
  if (clean(o.notes || '')) L.push('', '*Notes* : ' + o.notes.trim());
  L.push('', '*Déroulé*');
  its.forEach((it, i) => { const sq = (songs.get(it.songId) || {}).abseq; if (clean(it.sec || '')) L.push('— ' + it.sec + ' —'); L.push((i + 1) + '. ' + itemTitle(it) + [it.lead && 'lead : ' + it.lead, sq && 'séquence' + (sq.click ? ' + clic' : '')].filter(Boolean).map(x => ' · ' + x).join('')); });
  return L.join('\n');
}
function sndSheet(set) {
  const ed = canEdit(set.team);
  if (!set.snd && ed) { const leads = [...new Set(itemsOf(set.id).map(it => clean(it.lead || '')).filter(Boolean))]; if (leads.length) edit('set', set, { snd: { who: leads.map(n => ({ n, r: 'Lead' })), notes: '' } }); }
  const team = set.team ? members.filter(m => m.team_id === set.team && m.name) : [];
  const sh = sheet(`<p>${SPK}Fiche pour le son</p><small>Qui joue sur ce set : la liste des entrées et le déroulé sont prêts à envoyer à la personne au son.</small>
    <div class="sndwho"></div>${ed ? `${team.length ? `<small>Ajouter depuis l'équipe :</small><div class="chips sndteam">${team.map(m => `<button type="button" data-n="${esc(m.name)}" data-r="${esc((m.tags || []).find(t => !/^(son|projection)$/i.test(t)) || '')}">${esc(m.name)}</button>`).join('')}</div>` : ''}<button type="button" class="alt sndadd">+ Ajouter quelqu'un</button>
    <textarea class="fld sndnotes" rows="2" placeholder="Notes pour le son (micro sans fil pour le pasteur, retour en plus…)"></textarea>` : ''}
    <pre class="preview sndprev"></pre><button class="ok sndsend">Envoyer</button><button class="alt sndcopy">Copier le texte</button><button class="cancel">Fermer</button>`);
  sh.classList.add('sndsh');
  const who = () => ((set.snd || {}).who || []);
  const save = w => { edit('set', set, { snd: { ...(set.snd || {}), who: w } }); draw(); };
  const draw = () => {
    html(sh.querySelector('.sndwho'), who().map((w, i) => `<div class="sndrow"><b>${esc(w.n)}</b><button type="button" class="sndrole" data-i="${i}"${ed ? '' : ' disabled'}>${esc(w.r || 'Rôle ?')}</button>${ed ? `<button type="button" class="sndx" data-i="${i}" aria-label="Retirer">✕</button>` : ''}<button type="button" class="sndneed${w.need ? ' own' : ''}" data-i="${i}"${ed ? '' : ' disabled'}>🔌 ${esc(sndNeed(w))}${ed ? ' <i>Modifier</i>' : ''}</button></div>`).join('') || '<small class="rqh">Personne pour l\'instant.</small>');
    sh.querySelector('.sndprev').textContent = sndText(set);
  };
  const pickRole = (title, done) => { const r = sheet(`<p>${esc(title)}</p><div class="chips">${ROLES.filter(x => !/^(son|projection)$/i.test(x)).map(x => `<button type="button" data-r="${esc(x)}">${esc(x)}</button>`).join('')}</div><button class="cancel">Annuler</button>`); r.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { r.remove(); done(b.dataset.r); } }); };
  draw();
  if (ed) { const ta = sh.querySelector('.sndnotes'); ta.value = (set.snd || {}).notes || ''; ta.addEventListener('change', () => { edit('set', set, { snd: { ...(set.snd || { who: [] }), notes: ta.value } }); draw(); }); }
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('sndsend')) { shareText(sndText(set)); return; }
    if (b.classList.contains('sndcopy')) { navigator.clipboard.writeText(sndText(set)).then(() => toast('Fiche copiée'), () => {}); return; }
    if (!ed) return;
    if (b.classList.contains('sndx')) { const w = who().slice(); w.splice(+b.dataset.i, 1); save(w); }
    else if (b.classList.contains('sndneed')) {
      const i = +b.dataset.i, w0 = who()[i], def = (SND_IN.find(([re]) => re.test(w0.r || '')) || [])[1] || '';
      valueSheet('Besoin de ' + w0.n + (w0.r ? ' (' + w0.r + ')' : ''), w0.need || '', { placeholder: def || 'ex. DI (mono)', sugg: SND_NEEDS, clear: 'Revenir au besoin habituel' + (def ? ' (' + def + ')' : '') }, v => save(who().map((x, k) => k === i ? { ...x, need: v || undefined } : x)));
    }
    else if (b.classList.contains('sndrole')) pickRole('Rôle de ' + who()[+b.dataset.i].n, r => { const w = who().map((x, k) => k === +b.dataset.i ? { ...x, r } : x); save(w); });
    else if (b.dataset.n != null) { const add = r => save([...who(), { n: b.dataset.n, r }]); if (b.dataset.r) add(b.dataset.r); else pickRole('Rôle de ' + b.dataset.n, add); }
    else if (b.classList.contains('sndadd')) valueSheet('Nom', '', { placeholder: 'ex. Yanis' }, n => { if (n) pickRole('Rôle de ' + n, r => save([...who(), { n, r }])); });
  });
}
const shareText = async t => { try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copié : à coller dans WhatsApp'); } } catch (x) {} };
function saveRecap(set, f) {
  const id = recapId(set);
  let o = pnotes.get(id);
  if (!o) { o = { id, parentId: set.id, type: 'recap', team: null, _ts: {}, ver: 0, seq: 0 }; pnotes.set(id, o); }
  edit('pnote', o, { ...f, type: 'recap', parentId: set.id });
}
const recapText = (set, o) => {
  const ws = itemsOf(set.id).filter(it => o.work && o.work[it.id]);
  return ['📝 Pense-bête – ' + (clean(set.name || '') || 'Set') + (o.at ? ' (' + dLong(o.at) + ')' : ''),
    ws.length ? '\nÀ retravailler :\n' + ws.map(it => '• ' + itemTitle(it) + (o.work[it.id].n ? ' : ' + o.work[it.id].n : '')).join('\n') : '',
    clean(o.text || '') ? '\n' + o.text.trim() : ''].filter(Boolean).join('\n');
};
function drawRecapCard(set) {
  const box = $('#set-recap'); if (!box) return;
  const o = recapOf(set), n = o ? Object.keys(o.work || {}).filter(k => items.get(k)).length : 0;
  html(box, o ? `<button type="button" class="recapcard"><span>📝</span><span><b>Pense-bête de répétition</b><small>${n ? n + ' chant' + (n > 1 ? 's' : '') + ' à retravailler' : 'Notes'}${o.at ? ' · ' + esc(dLong(o.at)) : ''}</small></span></button>` : '');
  const b = box.querySelector('.recapcard'); if (b) b.onclick = () => recapSheet(set);
}
function recapSheet(set, sess, auto) {
  if (document.querySelector('.sheet.recapsh')) return;
  const o = recapOf(set) || {}, work = { ...(o.work || {}) }, its = itemsOf(set.id);
  const sessRecs = sess ? [...sess.recs].map(id => recDocs.get(id)).filter(Boolean) : [];
  const sh = sheet(`<p>📝 Pense-bête — ${esc(clean(set.name || '') || 'Set')}</p><small class="rcsum">${auto ? 'Fin de répétition : coche ce qu\'il faut retravailler.' : 'Visible par toi seul. Coche ce qu\'il faut retravailler.'}${sessRecs.length ? ' ' + sessRecs.length + ' enregistrement' + (sessRecs.length > 1 ? 's' : '') + ' aujourd\'hui.' : ''}</small>`
    + '<div class="rclist">' + its.map(it => `<div class="rcrow${work[it.id] ? ' w' : ''}" data-it="${esc(it.id)}"><label><input type="checkbox"${work[it.id] ? ' checked' : ''}> ${esc(itemTitle(it))}</label><input class="fld rcn" placeholder="Quoi ? (ex. transition pont → refrain)" value="${esc((work[it.id] || {}).n || '')}" enterkeyhint="done"><div class="recs"></div></div>`).join('') + '</div>'
    + '<small>Notes générales</small><textarea class="fld rct" rows="3" placeholder="Ex. mieux se caler sur le clic, revoir les fins…"></textarea>'
    + '<label class="rhauto"><input type="checkbox" class="rcauto"> Proposer à la fin de chaque répétition</label>'
    + '<button type="button" class="ok rcok">Enregistrer</button><button type="button" class="alt rcsh">Partager (texte)</button>' + (o.type ? '<button type="button" class="alt rcdel">Effacer le pense-bête</button>' : '') + '<button class="cancel">Fermer</button>');
  sh.classList.add('recapsh');
  sh.querySelector('.rct').value = o.text || '';
  sh.querySelector('.rcauto').checked = pref('recapAuto', '1') === '1';
  sh.querySelector('.rcauto').onchange = e => setPref('recapAuto', e.target.checked ? '1' : '0');
  // les enregistrements faits pendant la répétition, sous leur chant
  for (const r of sessRecs) { const row = sh.querySelector(`.rcrow[data-it="${CSS.escape(r.parentId)}"] .recs`); if (row) { loadAudio(r.id); row.append(chip(r.id, r.d || 0, r.title)); } }
  sh.querySelector('.rclist').addEventListener('change', e => {
    const row = e.target.closest('.rcrow'); if (!row || e.target.type !== 'checkbox') return;
    row.classList.toggle('w', e.target.checked);
    if (e.target.checked) { work[row.dataset.it] = work[row.dataset.it] || { n: '' }; setTimeout(() => row.querySelector('.rcn').focus(), 30); } else delete work[row.dataset.it];
  });
  sh.querySelector('.rclist').addEventListener('input', e => { const row = e.target.closest('.rcrow'); if (row && e.target.classList.contains('rcn')) work[row.dataset.it] = { n: e.target.value }; });
  sh.querySelector('.rclist').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('rcn')) { e.preventDefault(); e.target.blur(); } });
  const collect = () => { const w = {}; for (const k in work) w[k] = { n: clean(work[k].n || '') }; return { work: w, text: sh.querySelector('.rct').value.trim(), at: todayISO() }; };
  sh.querySelector('.rcok').onclick = () => { saveRecap(set, collect()); sh.remove(); haptic(); toast('📝 Pense-bête enregistré (sur la page du set)'); if (curSet() === set) drawRecapCard(set); };
  sh.querySelector('.rcsh').onclick = () => { const f = collect(); saveRecap(set, f); if (curSet() === set) drawRecapCard(set); shareText(recapText(set, f)); };
  const del = sh.querySelector('.rcdel');
  if (del) del.onclick = () => { const x = pnotes.get(recapId(set)); if (x) edit('pnote', x, { type: 'recap0', work: {}, text: '' }); sh.remove(); if (curSet() === set) drawRecapCard(set); toast('Pense-bête effacé'); };
}
function rehearsal(set) {
  let its = itemsOf(set.id);
  const sess = { t0: Date.now(), recs: new Set(), noRecap: false }; if (!its.length) { toast('Ajoute des chants au set pour répéter.'); return; }
  const fullOf = it => listenRecOf(it) || officialOf(it.songId) || fullRecs(it.songId).slice(-1)[0] || null;
  let voice = '';
  const partRecOf = (it, p, v = voice) => { let all = [...recsOf(it.id), ...recsOf(it.songId)].filter(r => r.part && partList(r.part).includes(p)); if (v) all = all.filter(r => r.voice === v); return all.filter(r => r.part === p).slice(-1)[0] || all.slice(-1)[0] || null; };
  const voicesOf = (it, p) => [...new Set([...recsOf(it.id), ...recsOf(it.songId)].filter(r => r.voice && (!p || (r.part && partList(r.part).includes(p)))).map(r => r.voice))];
  const sh = sheet('<p class="rhtitle"></p><div class="rhtools"><button type="button" class="rord">⇅ Ordre</button><button type="button" class="rtun">🎚 Accordeur</button><button type="button" class="rrecap">📝 Pense-bête</button></div><div class="rhnav"><button class="rprev" type="button" aria-label="Chant précédent">‹</button><div class="rhsong"><b></b><span></span></div><button class="rnext" type="button" aria-label="Chant suivant">›</button></div><div class="rhquick"></div><div class="rhyt"></div>'
    + '<div class="rhparts"></div><div class="rhinfo"></div>'
    + '<div class="rhplayer"><div class="wkbar rhbar"><span class="wkab"></span><span class="wkfill"></span><span class="wkm wka">A</span><span class="wkm wkb">B</span></div><div class="wktime"><span class="cur">0:00</span><span class="st"></span><span class="dur"></span></div><div class="rhmarks"></div>'
    + '<div class="rhctl"><button class="m5" type="button">−5 s</button><button class="rpl" type="button" aria-label="Lecture / pause"></button><button class="p5" type="button">+5 s</button></div>'
    + '<div class="rhopts"><button class="lp" type="button">↻ Boucle</button><button class="sa" type="button">A</button><button class="sb" type="button">B</button><button class="clr" type="button">Effacer A-B</button></div>'
    + '<small>Vitesse (la tonalité ne change pas)</small><div class="seg speeds">' + [0.7, 0.85, 1, 1.1].map(v => `<button data-sp="${v}">${Math.round(v * 100)} %</button>`).join('') + '</div>'
    + '<label class="rhauto"><input type="checkbox" class="chain"> Enchaîner automatiquement les chants</label></div>'
    + '<button class="rrec" type="button"><span class="rdot"></span><span class="rlbl">Enregistrer</span></button>'
    + '<button class="alt rwild hidden" type="button"></button>'
    + '<details class="rhst" open><summary>Structure et notes</summary><div class="seg rhwho"><button type="button" data-who="team">Pour l\'équipe</button><button type="button" data-who="me">Pour moi</button></div><div class="rhmine"><small class="rhhelp">Visible par toi seul. Touche une partie pour y ajouter ton commentaire.</small><div class="rhmp"></div></div><div class="rhteam"><small class="rhhelp">Touche une section pour l\'ajouter. Touche une pastille pour un commentaire (doux, fort…), appui long pour la déplacer.</small><div class="rhsted"></div></div><input class="fld rhnote" placeholder="Note pour ce chant (ex. démarrer piano seul)" autocomplete="off" enterkeyhint="done"></details>'
    + '<details class="rhst rharr"><summary>Arrangement</summary><div class="rharrb"></div></details>'
    + '<details class="rhst rhsetn"><summary>Notes du set</summary><textarea class="fld rhsn" rows="3" placeholder="Infos générales, horaires, consignes…"></textarea></details>'
    + '<button class="alt cpb">Paroles et accords de ce chant</button><button class="cancel">Fermer</button>');
  sh.querySelector('.rhtitle').textContent = 'Répétition — ' + (clean(set.name || '') || 'Set');
  { const sn = sh.querySelector('.rhsn'); sn.value = set.notes || ''; sn.disabled = !canEdit(set.team);
    if (clean(set.notes || '')) sh.querySelector('.rhsetn').open = true;
    sn.addEventListener('input', () => { if (!canEdit(set.team)) return; edit('set', set, { notes: sn.value }); if (curSet() === set) $('#set-notes').value = sn.value; }); }
  const a = new Audio(); a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true;
  let i = 0, part = '', A = null, B = null, loop = false, raf = 0, speed = +pref('repSpeed', '1');
  sh.querySelector('.chain').checked = pref('repChain', '1') === '1';
  sh.querySelector('.chain').onchange = e => setPref('repChain', e.target.checked ? '1' : '0');
  for (const it of its) { const f = fullOf(it); if (f) loadAudio(f.id); }
  const dur = () => (isFinite(a.duration) && a.duration) || (cur && cur.d) || 0;
  let cur = null; // enregistrement en cours
  const drawMarks = marksUI(sh.querySelector('.rhmarks'), sh.querySelector('.rhbar'), () => cur && urls[cur.id] ? cur.id : null, a, () => dur());
  const src = () => { const it = its[i]; return part ? partRecOf(it, part) : fullOf(it); };
  function load(autoplay) {
    cancelAnimationFrame(raf); a.pause(); A = B = null;
    cur = src();
    const it = its[i], song = songs.get(it.songId), k = itemKey(it);
    sh.querySelector('.rhsong b').textContent = (i + 1) + '. ' + itemTitle(it);
    sh.querySelector('.rhsong span').textContent = (i + 1) + ' / ' + its.length + (secOf(its, i) ? ' · ' + secOf(its, i) : '');
    drawQuick(); drawYt();
    sh.querySelector('.rprev').disabled = i === 0; sh.querySelector('.rnext').disabled = i === its.length - 1;
    drawParts();
    sh.querySelector('.rhst').classList.toggle('ro', !canEdit(it.team));
    stReadMode(sh.querySelector('.rhsted'), it.id); stEd.draw(); drawWho(); rhArr.draw();
    if (!cur) { a.removeAttribute('src'); sh.querySelector('.st').textContent = part ? 'Pas encore d\'enregistrement pour ' + part + ' : touche Enregistrer' : 'Pas d\'enregistrement pour ce chant'; draw(); return; }
    const go = () => { a.src = urls[cur.id]; a.playbackRate = speed; mediaSess(a, (i + 1) + '. ' + itemTitle(its[i]) + (part ? ' – ' + part : ''), { next: i < its.length - 1 ? () => sh.querySelector('.rnext').click() : null, prev: i > 0 ? () => sh.querySelector('.rprev').click() : null }); sh.querySelector('.st').textContent = (cur.part ? partLabel(cur.part) + ' · ' : '') + (clean(cur.title || '') || ''); if (autoplay) a.play().catch(() => {}); draw(); };
    if (urls[cur.id]) go();
    else {
      sh.querySelector('.st').textContent = 'Téléchargement…'; draw();
      const want = cur;
      loadAudio(want.id).then(() => urls[want.id] ? null : (user ? wantAudio(want.id).then(() => loadAudio(want.id)) : null)).then(() => { if (cur !== want) return; if (urls[want.id]) go(); else sh.querySelector('.st').textContent = 'Audio pas encore disponible sur cet appareil'; });
    }
  }
  // parties : « Chant complet » + les parties de la structure (un point = déjà enregistrée).
  // Une partie sans enregistrement reste sélectionnable pour pouvoir l'enregistrer.
  function drawParts() {
    const it = its[i], parts = partsOf(itemSt(it));
    if (part && !parts.includes(part)) part = '';
    html(sh.querySelector('.rhparts'), `<button data-part="" class="${part ? '' : 'on'}">Chant complet</button>` + parts.map(p => `<button data-part="${esc(p)}" style="--c:${partColor(p)}" class="pp${part === p ? ' on' : ''}${partRecOf(it, p) ? ' has' : ''}">${esc(p)}</button>`).join(''));
    const dg = it.degs || {}, dp = parts.filter(p => clean(dg[p] || ''));
    // voix guides disponibles pour la partie choisie
    const vs = voicesOf(it, part); if (voice && !vs.includes(voice)) voice = '';
    html(sh.querySelector('.rhinfo'), (vs.length ? `<div class="rhvoices"><button type="button" data-rv="" class="${voice ? '' : 'on'}">Toutes les voix</button>${vs.map(v => `<button type="button" data-rv="${esc(v)}" class="${voice === v ? 'on' : ''}">${esc(v)}</button>`).join('')}</div>` : '') + (dp.length ? '<p class="rhdg">' + dp.map(p => `<b>${esc(p)}</b> ${esc(dg[p])}`).join(' · ') + '</p>' : ''));
  }
  // Infos du chant modifiables d'un toucher : tonalité du jour, tempo, lead, version
  function drawQuick() {
    const it = its[i], song = songs.get(it.songId), k = itemKey(it), ed = canEdit(it.team), sed = song && canEdit(song.team), vs = (song && song.versions) || [], v = itemVer(it);
    const chip = (q, label, can) => `<button type="button" class="rq${can ? '' : ' ro'}" data-q="${q}"${can ? '' : ' disabled'}>${label}</button>`;
    html(sh.querySelector('.rhquick'), chip('key', k ? 'Ton <b>' + esc(keyLabel(k)) + '</b>' + (it.key && song && song.key && it.key !== song.key ? ' <s>orig. ' + esc(keyLabel(song.key)) + '</s>' : '') : '+ Tonalité', ed)
      + (song ? chip('bpm', song.bpm ? '♩ <b>' + esc(song.bpm) + '</b> BPM' : '+ Tempo', sed) : '')
      + chip('lead', it.lead ? 'Lead <b>' + esc(it.lead) + '</b>' : '+ Lead', ed)
      + (vs.length ? chip('ver', 'Version <b>' + esc(v ? v.name || 'Version' : 'originale') + '</b>', ed) : ''));
  }
  // Passages YouTube du chant (fiche du chant) : un toucher et on y est, en boucle
  function drawYt() {
    const it = its[i], song = songs.get(it.songId), vid = itemYt(it), box = sh.querySelector('.rhyt');
    if (!song || !vid) { html(box, ''); return; }
    const ps = ytParts(song, vid), ed = canEdit(song.team);
    html(box, '<span class="rhyl">YouTube</span><button type="button" class="rhy" data-ry="">▶ Vidéo</button>' + ps.map(p => `<button type="button" class="rhy" data-ry="${esc(p.id)}">✂ ${esc(ypName(p))} <em>${ypRange(p)}</em></button>`).join('') + (ed ? '<button type="button" class="rhy rhynew" data-ry="new">＋ Passage</button>' : ''));
  }
  sh.querySelector('.rhyt').addEventListener('click', e => {
    const b = e.target.closest('[data-ry]'); if (!b) return; e.stopPropagation();
    const it = its[i], song = songs.get(it.songId), vid = itemYt(it); if (!song || !vid) return;
    a.pause(); ytPassSheet(song, vid, b.dataset.ry || '', () => { if (sh.isConnected) drawYt(); });
  });
  sh.querySelector('.rhquick').addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (!b || b.disabled) return;
    const it = its[i], song = songs.get(it.songId), q = b.dataset.q;
    if (q === 'key') itemKeyPick(it, drawQuick);
    else if (q === 'bpm' && song) valueSheet('Tempo de « ' + itemTitle(it) + ' »', song.bpm || '', { type: 'number', placeholder: 'Ex. 72', tap: true }, v => { const n = parseInt(v, 10); edit('song', song, { bpm: n >= 20 && n <= 300 ? String(n) : '' }); drawQuick(); });
    else if (q === 'lead') {
      const names = [...new Set([...(members || []).filter(m => m.team_id === it.team && m.name).map(m => clean(m.name)), ...itemsOf(set.id).map(x => clean(x.lead || '')).filter(Boolean)])].sort((a2, b2) => a2.localeCompare(b2, 'fr'));
      valueSheet('Qui chante « ' + itemTitle(it) + ' » ?', it.lead || '', { placeholder: 'Prénom', sugg: names, clear: 'Personne' }, v => { edit('item', it, { lead: v }); drawQuick(); });
    } else if (q === 'ver' && song) {
      const vs = song.versions || [];
      const s2 = sheet(`<p>Version jouée</p><div class="chips vssug"><button type="button" data-vid="" class="${it.vid ? '' : 'on'}">Originale</button>${vs.map(x => `<button type="button" data-vid="${esc(x.id)}" class="${it.vid === x.id ? 'on' : ''}">${esc(x.name || 'Version')}${x.key ? ' · ' + esc(keyLabel(x.key)) : ''}</button>`).join('')}</div><button class="cancel">Annuler</button>`);
      s2.addEventListener('click', ev => { const vb = ev.target.closest('[data-vid]'); if (!vb) return; edit('item', it, { vid: vb.dataset.vid || null }); s2.remove(); load(false); });
    }
  });
  const stEd = structEditor(sh.querySelector('.rhsted'), () => itemSt(its[i]), st => {
    const it = its[i]; if (!canEdit(it.team)) return;
    edit('item', it, { struct: st }); drawParts(); draw(); rhArr.draw();
  }, { compact: true });
  const rhArr = arrEditor(sh.querySelector('.rharrb'), () => { const it = its[i], song = songs.get(it.songId); return song ? { song, ver: itemVer(it), st: itemSt(it), ed: canEdit(song.team) } : {}; });
  // « Pour l'équipe » : structure et note partagées ; « Pour moi » : notes perso (moi seul)
  let who = pref('repWho', 'team');
  const canMine = it => !!(user && it.team);
  function drawWho() {
    const it = its[i], mineOk = canMine(it), me = who === 'me' && mineOk;
    sh.querySelector('.rhwho').classList.toggle('hidden', !mineOk);
    sh.querySelectorAll('.rhwho button').forEach(b => b.classList.toggle('on', (b.dataset.who === 'me') === me));
    sh.querySelector('.rhmine').classList.toggle('hidden', !me); sh.querySelector('.rhteam').classList.toggle('hidden', me);
    sh.querySelector('.rhst').classList.toggle('me', me);
    if (me) html(sh.querySelector('.rhmp'), myPartsHTML(itemSt(it), it));
    const nt = sh.querySelector('.rhnote');
    if (document.activeElement !== nt) nt.value = me ? (pnoteOf(it.id) || {}).text || '' : it.note || '';
    nt.placeholder = me ? 'Mes notes perso (visibles par moi seul)' : 'Note pour l\'équipe (ex. démarrer piano seul)';
    nt.disabled = !me && !canEdit(it.team);
  }
  sh.__rh = () => { drawWho(); drawYt(); }; // chant ou notes perso arrivés par la synchro
  sh.querySelector('.rhwho').addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (!b) return; who = b.dataset.who; setPref('repWho', who); sh.querySelector('.rhnote').blur(); drawWho(); });
  sh.querySelector('.rhmp').addEventListener('click', e => { const b = e.target.closest('[data-mypart]'); if (b) myPartSheet(its[i], b.dataset.mypart, drawWho); });
  sh.querySelector('.rhnote').addEventListener('input', e => {
    const it = its[i];
    if (who === 'me' && canMine(it)) setMyPnote(it, { text: e.target.value });
    else if (canEdit(it.team)) edit('item', it, { note: e.target.value });
  });
  sh.querySelector('.rhnote').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  function draw() {
    const d = dur(), pct = t => d ? Math.max(0, Math.min(100, t / d * 100)) : 0;
    if (!sh.querySelector('.rhbar.scrub')) sh.querySelector('.wkfill').style.width = pct(a.currentTime) + '%';
    sh.querySelector('.cur').textContent = fmt(a.currentTime || 0); sh.querySelector('.dur').textContent = d ? fmt(d) : '';
    const wa = sh.querySelector('.wka'), wb = sh.querySelector('.wkb'), ab = sh.querySelector('.wkab');
    wa.classList.toggle('hidden', A == null); wb.classList.toggle('hidden', B == null);
    if (A != null) wa.style.left = pct(A) + '%'; if (B != null) wb.style.left = pct(B) + '%';
    ab.classList.toggle('hidden', !loop || !d); ab.style.left = pct(A || 0) + '%'; ab.style.width = Math.max(0, pct(B != null ? B : d) - pct(A || 0)) + '%';
    sh.querySelector('.rpl').innerHTML = a.paused ? I.play : I.pause;
    drawMarks();
    sh.querySelector('.lp').classList.toggle('on', loop);
    sh.querySelector('.sa').classList.toggle('on', A != null); sh.querySelector('.sb').classList.toggle('on', B != null);
    sh.querySelector('.clr').classList.toggle('hidden', A == null && B == null);
    sh.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', +x.dataset.sp === speed));
    sh.querySelector('.rlbl').textContent = rec ? 'Arrêter l\'enregistrement' : 'Enregistrer ' + (part ? 'la partie ' + part : 'ce chant');
    const nw = inboxRecs().length, wildB = sh.querySelector('.rwild');
    wildB.classList.toggle('hidden', !nw); if (nw) wildB.textContent = '🎙 ' + nw + ' enregistrement' + (nw > 1 ? 's' : '') + ' sauvage' + (nw > 1 ? 's' : '') + ' : en mettre dans ce chant';
    sh.querySelector('.rrec').classList.toggle('on', !!rec);
  }
  // Verser un enregistrement sauvage dans le chant en cours (chant complet ou une partie)
  function wildToItem() {
    const it = its[i], c = { set, it }, ws = inboxRecs(); if (!ws.length) return;
    const s2 = sheet(`<p>Enregistrements sauvages</p><small>Choisis celui à mettre dans « ${esc(itemTitle(it))} ».</small><div class="recs inbox wild"></div><button class="cancel">Fermer</button>`);
    const box = s2.querySelector('.wild');
    for (const [k, r] of ws.entries()) { const ch = chip(r.id, r.d || 0, r.title); if (k < 6) loadAudio(r.id); const w = document.createElement('div'); w.className = 'inbitem'; w.append(ch); w.insertAdjacentHTML('beforeend', `<div class="inbact"><button type="button" class="ok wput" data-id="${esc(r.id)}">Mettre dans « ${esc(itemTitle(it))} »</button></div>`); box.append(w); }
    box.addEventListener('click', e => {
      const b = e.target.closest('.wput'); if (!b) return;
      const r = recDocs.get(b.dataset.id); if (!r) return;
      partSheet(itemSt(it), 'Cet enregistrement est…', (p, v) => {
        if (playing) stopPlay();
        if (it.team && r.team !== it.team) r.team = it.team; // il rejoint l'espace du set
        const f = { parentId: it.id, title: withVoice(withPart(itemRecTitles(c)[0], p), v), part: p || null };
        if (v) f.voice = v;
        edit('rec', r, f); sess.recs.add(r.id);
        s2.remove(); haptic(); refreshUI(true);
        part = p || ''; load(false); // il devient la référence affichée, prêt à réécouter
        toast('Ajouté à « ' + itemTitle(it) + ' »' + (p ? ' (' + p + ')' : ''));
      });
    });
  }
  // Enregistrer depuis la répétition : la partie choisie (ou le chant complet, ou au choix)
  function recordHere() {
    if (rec) { stopRec(); return; }
    const it = its[i], c = { set, it };
    const start = (p, v = voice) => {
      a.pause();
      recToggle(withVoice(withPart(itemRecTitles(c)[0], p), v), (id, d, t) => {
        newRec(it.id, it.team, '', p, v)(id, d, t); sess.recs.add(id);
        if (!sh.isConnected) return;
        part = p || ''; load(false); // le nouvel enregistrement devient la référence affichée
        toast('Enregistré : prêt à réécouter.');
      });
      setTimeout(draw, 300);
    };
    if (part) start(part);
    else partSheet(itemSt(it), 'Que vas-tu enregistrer ?', (p, v) => start(p, v), undefined, voice);
  }
  const watch = () => {
    if (loop) { const end = B != null ? B : dur(), st = A != null ? A : 0; if (end && a.currentTime >= end - 0.04) a.currentTime = st; }
    draw(); if (!a.paused) raf = requestAnimationFrame(watch);
  };
  a.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(watch); draw(); });
  a.addEventListener('pause', draw);
  a.addEventListener('ended', () => {
    if (loop) { a.currentTime = A || 0; a.play().catch(() => {}); return; }
    if (!part && sh.querySelector('.chain').checked && i < its.length - 1) { i++; load(true); } else draw();
  });
  const seek = t => { setTime(a, Math.max(0, Math.min(dur() || 0, t))); draw(); };
  sh.querySelector('.rhbar').addEventListener('pointerdown', e => { if (e.target.closest('.wkm')) return; scrub(e, sh.querySelector('.rhbar'), f => { if (dur()) seek(f * dur()); }); });
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('.rhmarks')) return;
    if (b.classList.contains('rtun')) { a.pause(); tunerSheet(); return; }
    if (b.classList.contains('rrecap')) { recapSheet(set, sess); return; }
    if (b.classList.contains('rord')) { orderSheet(); return; }
    if (b.dataset.rv != null) { voice = b.dataset.rv; load(true); return; }
    if (b.dataset.part != null && !b.disabled && b.closest('.rhparts')) { part = b.dataset.part; loop = !!part || loop; load(true); return; }
    if (b.dataset.sp) { speed = +b.dataset.sp; a.playbackRate = speed; setPref('repSpeed', String(speed)); draw(); return; }
    const c = b.classList;
    if (c.contains('rpl')) { if (!cur) return; a.paused ? a.play().catch(() => {}) : a.pause(); }
    else if (c.contains('rprev') && i > 0) { i--; part = ''; load(!a.paused); }
    else if (c.contains('rnext') && i < its.length - 1) { i++; part = ''; load(!a.paused); }
    else if (c.contains('m5')) seek(a.currentTime - 5);
    else if (c.contains('p5')) seek(a.currentTime + 5);
    else if (c.contains('lp')) { loop = !loop; draw(); }
    else if (c.contains('sa')) { A = a.currentTime; if (B != null && B <= A) B = null; loop = true; draw(); }
    else if (c.contains('sb')) { B = a.currentTime; if (A != null && A >= B) A = null; loop = true; if (A == null) A = 0; draw(); }
    else if (c.contains('clr')) { A = B = null; draw(); }
    else if (c.contains('rrec')) { recordHere(); return; }
    else if (c.contains('rwild')) { wildToItem(); return; }
    else if (c.contains('cpb')) { const it = its[i]; if (!songs.get(it.songId)) return; a.pause(); sess.noRecap = true; sh.remove(); go('chords', { id: it.songId, item: it.id }); }
    else return;
    try { navigator.vibrate && navigator.vibrate(6); } catch (er) {}
  });
  // fermer la fenêtre arrête la lecture
  // … et propose le pense-bête si la répétition a duré ou si on a enregistré
  new MutationObserver((m, o) => { if (!sh.isConnected) { a.pause(); cancelAnimationFrame(raf); o.disconnect();
    if (!sess.noRecap && pref('recapAuto', '1') === '1' && (sess.recs.size || Date.now() - sess.t0 > 10 * 60000)) setTimeout(() => recapSheet(set, sess, true), 250); } }).observe(document.body, { childList: true });
  // Changer l'ordre des chants pendant la répétition (glisser), en restant sur le chant en cours
  function orderSheet() {
    if (!canEdit(set.team)) { toast('Seuls les responsables changent l\'ordre du set.'); return; }
    const s2 = sheet('<p>Ordre des chants</p><small>Fais glisser un chant pour le déplacer.</small><div class="ordlist"></div><button class="ok cancel">Terminé</button>');
    const box = s2.querySelector('.ordlist'), curId = () => its[i] && its[i].id;
    const fill = () => { box.innerHTML = itemsOf(set.id).map((it, k) => (clean(it.sec || '') ? `<div class="ordsec">${esc(it.sec)}</div>` : '') + `<div class="ordrow${it.id === curId() ? ' curr' : ''}" data-it="${esc(it.id)}"><span class="gr">≡</span><b>${k + 1}. ${esc(itemTitle(it))}</b>${itemKey(it) ? '<small>' + esc(keyLabel(itemKey(it))) + '</small>' : ''}</div>`).join(''); };
    fill();
    sortable(box, '.ordrow', (from, to, el) => {
      const keep = curId(); moveItemTo(set, el.dataset.it, to);
      its = itemsOf(set.id); i = Math.max(0, its.findIndex(x => x.id === keep));
      fill(); sh.querySelector('.rhsong b').textContent = (i + 1) + '. ' + itemTitle(its[i]);
      sh.querySelector('.rhsong span').textContent = (i + 1) + ' / ' + its.length;
      sh.querySelector('.rprev').disabled = i === 0; sh.querySelector('.rnext').disabled = i === its.length - 1;
      haptic();
    }, { axis: 'y' });
  }
  // balayer la fenêtre : chant suivant / précédent
  swipeNav(sh.firstElementChild, dx => {
    const b = sh.querySelector(dx < 0 ? '.rnext' : '.rprev');
    return b && !b.disabled && sh === [...document.querySelectorAll('.sheet:not(.ytminimode):not(.floatmini)')].pop() ? { run: () => { if (document.activeElement && sh.contains(document.activeElement)) document.activeElement.blur(); b.click(); } } : null;
  }, () => sh.firstElementChild, () => true,
  // ici on peut aussi balayer depuis la note et la structure (seules les barres de lecture sont exclues)
  '.wkbar,.abar,.rhbar,.dragging,.nodrag,.noswipe,input[type=range],input[type=checkbox]');
  // le bouton suit l'état de l'enregistrement (aussi s'il est arrêté depuis la carte d'enregistrement)
  const recWatch = setInterval(() => { if (!sh.isConnected) { clearInterval(recWatch); return; } draw(); }, 500);
  load(false);
}

// ---------- Versions YouTube dans la fiche du chant ----------
function drawVideos(s) {
  const vs = songVideos(s), ed = canEdit(s.team);
  const box = $('#s-vids');
  const sig = JSON.stringify([vs, ed]);
  if (box.__sig === sig) return;
  box.__sig = sig;
  box.innerHTML = vs.length ? vs.map((v, i) => `<div class="vrow" data-id="${v.id}"><button class="vdef${i ? '' : ' on'}" type="button" title="${i ? 'Définir par défaut' : 'Version par défaut'}"${ed ? '' : ' disabled'}>${i ? '☆' : '★'}</button><input class="vl" value="${esc(v.label || '')}" placeholder="${esc(vidName(v, i))}"${ed ? '' : ' disabled'}>${i ? '' : '<small>par défaut</small>'}<a href="${ytView(v.id)}" target="_blank" rel="noopener">Voir</a>${ed ? '<button class="vx" type="button" aria-label="Retirer">✕</button>' : ''}${ytPassChips(v, ed)}</div>`).join('')
    : '<span class="empty-st">Aucune vidéo pour l\'instant.</span>';
}
sortable($('#s-vids'), '.vrow', (from, to) => {
  const s = curSong(); if (!s) return;
  const vs = songVideos(s);
  if (from !== to && from >= 0 && to >= 0) { const [v] = vs.splice(from, 1); vs.splice(to, 0, v); saveVideos(s, vs); if (to === 0 || from === 0) toast('« ' + vidName(vs[0], 0) + ' » est la version par défaut'); }
  $('#s-vids').__sig = null; drawVideos(s);
}, { axis: 'y', enabled: () => { const s = curSong(); return !!s && canEdit(s.team); } });
$('#s-vids').addEventListener('click', e => {
  const s = curSong(), row = e.target.closest('.vrow');
  const yp = e.target.closest('[data-yp]'); if (s && row && yp) { ytPassSheet(s, row.dataset.id, yp.dataset.yp); return; }
  if (!s || !row || !canEdit(s.team)) return;
  const vs = songVideos(s), i = vs.findIndex(v => v.id === row.dataset.id); if (i < 0) return;
  if (e.target.closest('.vdef') && i > 0) { const [v] = vs.splice(i, 1); vs.unshift(v); saveVideos(s, vs); drawVideos(s); toast('« ' + vidName(v, 0) + ' » est la version par défaut'); }
  else if (e.target.closest('.vx')) { vs.splice(i, 1); saveVideos(s, vs); drawVideos(s); }
});
$('#s-vids').addEventListener('change', e => {
  const s = curSong(), row = e.target.closest('.vrow'); if (!s || !row || !e.target.classList.contains('vl')) return;
  const vs = songVideos(s), v = vs.find(x => x.id === row.dataset.id); if (!v) return;
  v.label = e.target.value; saveVideos(s, vs);
});
$('#s-vadd').onclick = () => {
  const s = curSong(); if (!s) return;
  const id = ytId($('#s-vurl').value);
  if (!id) { toast('Colle un lien YouTube valide.'); return; }
  const vs = songVideos(s);
  if (vs.some(v => v.id === id)) { toast('Cette vidéo est déjà dans les versions.'); return; }
  vs.push({ id, label: clean($('#s-vlabel').value) });
  saveVideos(s, vs); $('#s-vurl').value = ''; $('#s-vlabel').value = ''; drawVideos(s);
  toast(vs.length === 1 ? 'Vidéo ajoutée (version par défaut)' : 'Version ajoutée');
};

// ---------- Passages YouTube : un morceau précis d'une vidéo (ex. le riff du pont) ----------
// Gardés dans la fiche du chant, sur la version YouTube : videos[k].parts = [{ id, n, a, b }]
// (début / fin en secondes). Toute l'équipe les retrouve, aussi en mode répétition.
const ytParts = (song, vid) => ((songVideos(song).find(v => v.id === vid) || {}).parts || []).slice().sort((x, y) => x.a - y.a);
const ypRange = p => fmt(p.a) + (p.b != null ? '–' + fmt(p.b) : '');
const ypName = p => clean(p.n || '') || 'Passage ' + fmt(p.a);
// « 1:32 », « 92 », « 1:02:05 », « 1m32 » → secondes (null si illisible)
function tParse(v) {
  const lk = tFromLink(v); if (lk != null) return lk;
  const s = String(v == null ? '' : v).trim().replace(',', '.').replace(/m/i, ':').replace(/s$/i, '');
  if (!s) return null;
  if (/^\d{3,6}$/.test(s)) { const sec = +s.slice(-2), mn = +s.slice(0, -2); return sec < 60 ? mn * 60 + sec : null; } // « 132 » = 1:32
  const ps = s.split(':'); if (ps.length > 3 || ps.some(x => !/^\d+(\.\d+)?$/.test(x))) return null;
  return Math.round(ps.reduce((t, x) => t * 60 + +x, 0) * 10) / 10;
}
// Minutage d'un lien YouTube copié (« …?t=92 », « &t=1m32s », « #t=1:32 ») ; null s'il n'y en a pas
function tFromLink(v) {
  const m = String(v || '').match(/[?&#](?:t|start)=((?:\d+h)?(?:\d+m)?\d+s?|\d+:\d{2}(?::\d{2})?)/); if (!m) return null;
  const x = m[1]; if (x.includes(':')) return x.split(':').reduce((t, y) => t * 60 + +y, 0);
  const g = x.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?/); return (+(g[1] || 0)) * 3600 + (+(g[2] || 0)) * 60 + (+(g[3] || 0));
}
// Saisie à la main : on tape seulement des chiffres, les « : » se placent tout seuls (1 3 2 → 1:32)
function tMask(inp) {
  const v = inp.value, lk = tFromLink(v);
  if (lk != null) { inp.value = fmt(lk); return; }
  const d = v.replace(/\D/g, '').replace(/^0+(?=\d{3})/, '').slice(0, 6);
  inp.value = d.length <= 2 ? d : d.slice(0, -2) + ':' + d.slice(-2);
}
function ytPassChips(v, ed) {
  const ps = (v.parts || []).slice().sort((x, y) => x.a - y.a);
  if (!ps.length && !ed) return '';
  return '<div class="vps">' + ps.map(p => `<button type="button" class="ypc" data-yp="${esc(p.id)}">✂ ${esc(ypName(p))} <em>${ypRange(p)}</em></button>`).join('') + (ed ? '<button type="button" class="ypc ypnew" data-yp="new">＋ Passage</button>' : '') + '</div>';
}
function saveYtPart(song, vid, p, remove) {
  const vs = songVideos(song), v = vs.find(x => x.id === vid); if (!v) return;
  const ps = (v.parts || []).filter(x => x.id !== p.id); if (!remove) ps.push({ id: p.id, n: clean(p.n || ''), a: p.a, ...(p.b != null ? { b: p.b } : {}) });
  v.parts = ps.sort((x, y) => x.a - y.a); saveVideos(song, vs);
  if (curSong() === song) { $('#s-vids').__sig = null; drawVideos(song); }
}
// Lecteur YouTube normal (avec pub possible), piloté par l’interface officielle : boucle, « Prendre », vitesse.
// Au choix, le lecteur sans pub (yout-ube) : un toucher sur un passage y va directement, minutage à la main.
let ytApiP = null;
function ytApi() {
  if (window.YT && YT.Player) return Promise.resolve(window.YT);
  if (ytApiP) return ytApiP;
  return ytApiP = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { try { prev && prev(); } catch (e) {} res(window.YT); };
    const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true;
    sc.onerror = () => { ytApiP = null; rej(new Error('YouTube indisponible')); };
    document.head.append(sc);
    setTimeout(() => { if (!(window.YT && YT.Player)) { ytApiP = null; rej(new Error('YouTube ne répond pas')); } }, 12000);
  });
}
// Fenêtre « Passages » : lecture d'un passage en boucle, création et réglage des passages
function ytPassSheet(song, vid, pid, onDone) {
  const vs = songVideos(song), vi = vs.findIndex(v => v.id === vid); if (vi < 0) return;
  const ed = canEdit(song.team);
  const sh = sheet(`<p>✂ Passages — ${esc(clean(song.title || '') || 'Chant')}</p><small class="ypv">${esc(vidName(vs[vi], vi))}</small>`
    + '<div class="ytframe ypf"><div class="ytp"></div></div>'
    + '<div class="ypnow"><span class="cur">0:00</span><span class="st"></span></div>'
    + '<div class="rhctl ypctl"><button type="button" class="ym5">−5 s</button><button type="button" class="rpl ypl" aria-label="Lecture / pause"></button><button type="button" class="yp5">+5 s</button></div>'
    + '<div class="rhopts ypopts"><button type="button" class="lp ylp">↻ Boucle</button></div>'
    + '<div class="seg speeds ysp">' + [0.5, 0.75, 1].map(v => `<button type="button" data-ysp="${v}">${Math.round(v * 100)} %</button>`).join('') + '</div>'
    + '<div class="chips yplist"></div>'
    + (ed ? '<div class="ypedit"><input class="fld ypn" placeholder="Nom (ex. Pont – riff guitare)" autocomplete="off" enterkeyhint="done"><div class="yptimes"><div class="ypt"><small>Début</small><div class="yprow"><button type="button" class="ystep" data-f="a" data-st="-1" aria-label="−1 seconde">−</button><input class="fld ypa" inputmode="numeric" placeholder="0:00" autocomplete="off" enterkeyhint="done"><button type="button" class="ystep" data-f="a" data-st="1" aria-label="+1 seconde">+</button></div><button type="button" class="yph" data-h="a"><span class="yhl">⏱ Prendre</span> <b class="ynow">0:00</b></button></div><div class="ypt"><small>Fin</small><div class="yprow"><button type="button" class="ystep" data-f="b" data-st="-1" aria-label="−1 seconde">−</button><input class="fld ypb" inputmode="numeric" placeholder="0:00" autocomplete="off" enterkeyhint="done"><button type="button" class="ystep" data-f="b" data-st="1" aria-label="+1 seconde">+</button></div><button type="button" class="yph" data-h="b"><span class="yhl">⏱ Prendre</span> <b class="ynow">0:00</b></button></div><small class="ypthelp">Touche « Prendre » pendant la lecture : le minutage se copie tout seul. À la main : tape juste les chiffres (1 3 2 = 1:32), ou ajuste avec − / +.</small></div><button type="button" class="ok ypsave">Enregistrer le passage</button><button type="button" class="alt ypdel hidden">Supprimer ce passage</button></div>' : '')
    + '<small class="ypmsg"></small><button type="button" class="alt ypfree">Lecteur sans pub (yout-ube)</button><button class="cancel">Fermer</button>');
  sh.classList.add('ypsh');
  const box = sh.querySelector('.ypf'), msg = sh.querySelector('.ypmsg');
  let player = null, ok = false, free = false, sel = pid && pid !== 'new' ? pid : '', loop = true, rate = 1, editing = pid === 'new' ? null : sel || null;
  const parts = () => ytParts(song, vid), selP = () => parts().find(p => p.id === sel) || null;
  const now = () => { try { return ok ? player.getCurrentTime() || 0 : 0; } catch (e) { return 0; } };
  const playing = () => { try { return ok && player.getPlayerState() === 1; } catch (e) { return false; } };
  const seek = t => { try { if (ok) { player.seekTo(Math.max(0, t), true); } } catch (e) {} };
  function drawList() {
    const ps = parts();
    html(sh.querySelector('.yplist'), `<button type="button" data-yq="" class="${sel ? '' : 'on'}">Vidéo entière</button>` + ps.map(p => `<button type="button" data-yq="${esc(p.id)}" class="${sel === p.id ? 'on' : ''}">✂ ${esc(ypName(p))} <em>${ypRange(p)}</em></button>`).join('') + (ed ? `<button type="button" data-yq="new" class="ypnew${editing === null && !sel ? ' on2' : ''}">＋ Nouveau passage</button>` : ''));
  }
  function fillEdit() {
    if (!ed) return;
    const p = editing ? parts().find(x => x.id === editing) : null;
    sh.querySelector('.ypn').value = p ? p.n || '' : '';
    sh.querySelector('.ypa').value = p ? fmt(p.a) : '';
    sh.querySelector('.ypb').value = p && p.b != null ? fmt(p.b) : '';
    sh.querySelector('.ypdel').classList.toggle('hidden', !p);
    sh.querySelector('.ypsave').textContent = p ? 'Enregistrer les changements' : 'Enregistrer le passage';
  }
  function draw() {
    const t = now(), p = selP();
    sh.querySelector('.cur').textContent = fmt(t);
    sh.querySelector('.st').textContent = p ? ypName(p) + ' · ' + ypRange(p) + (loop && p.b != null ? ' · en boucle' : '') : '';
    sh.querySelector('.ypl').innerHTML = playing() ? I.pause : I.play;
    sh.querySelector('.ylp').classList.toggle('on', loop);
    sh.querySelectorAll('[data-ysp]').forEach(x => x.classList.toggle('on', +x.dataset.ysp === rate));
    for (const c of ['.ypnow', '.ypctl', '.ypopts', '.ysp']) sh.querySelector(c).classList.toggle('hidden', free);
    sh.querySelectorAll('.yph').forEach(x => { x.querySelector('.yhl').textContent = free ? '📋 Coller un lien YouTube' : '⏱ Prendre'; x.querySelector('.ynow').textContent = free ? '' : fmt(now()); });
    const th = sh.querySelector('.ypthelp'); if (th) th.textContent = free ? 'Lecteur sans pub : l\'app ne voit pas le minutage. Copie le lien de la vidéo « au moment actuel » sur YouTube puis « Coller », ou tape juste les chiffres (1 3 2 = 1:32), ou ajuste avec − / +.' : 'Touche « Prendre » pendant la lecture : le minutage se copie tout seul. À la main : tape juste les chiffres (1 3 2 = 1:32), ou ajuste avec − / +.';
    sh.querySelector('.ypfree').textContent = free ? 'Lecteur YouTube (boucle, « Prendre »)' : 'Lecteur sans pub (yout-ube)';
  }
  // Lecteur simple (yout-ube) : pas de pub, mais l'app ne peut ni lire le temps ni boucler
  function goFree(t) {
    free = true; ok = false; try { player && player.destroy(); } catch (e) {} player = null;
    box.classList.add('web');
    box.innerHTML = `<iframe src="${ytView(vid)}${t ? '&t=' + Math.floor(t) + 's' : ''}" title="Vidéo (yout-ube)" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
    msg.textContent = 'Lecteur sans pub : touche un passage pour y aller directement. « Prendre » et la boucle marchent avec le lecteur YouTube.';
    draw();
  }
  let loading = false, pendT = 0;
  function goApi(t) {
    pendT = t || 0; free = false; draw();
    if (loading) return; // déjà en route : il partira du dernier moment demandé
    loading = true; box.classList.remove('web'); box.innerHTML = '<div class="ytp"></div>'; msg.textContent = 'Chargement de la vidéo…';
    ytApi().then(Y => {
      loading = false; t = pendT;
      if (!sh.isConnected || free) return;
      player = new Y.Player(box.querySelector('.ytp'), {
        videoId: vid,
        playerVars: { start: Math.floor(t || 0), autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => { ok = true; msg.textContent = ''; try { player.setPlaybackRate(rate); if (t) player.seekTo(t, true); player.playVideo(); } catch (e) {} draw(); },
          onStateChange: () => draw(),
          onError: ev => {
            if (!sh.isConnected || free) return;
            const code = ev && ev.data;
            // 100 : vidéo introuvable ; 101 / 150 : son propriétaire interdit la lecture hors de YouTube
            // (yout-ube ne peut pas la lire non plus)
            if (code === 100 || code === 101 || code === 150) {
              ok = false; box.classList.add('web');
              const at = Math.floor((selP() || {}).a || 0);
              box.innerHTML = `<div class="ypblk"><p>${code === 100 ? 'Cette vidéo n\'existe plus sur YouTube.' : 'Le propriétaire de cette vidéo interdit sa lecture en dehors de YouTube.'}</p>${code === 100 ? '' : `<a href="https://www.youtube.com/watch?v=${vid}${at ? '&t=' + at + 's' : ''}" target="_blank" rel="noopener">Ouvrir dans YouTube${at ? ' à ' + fmt(at) : ''}</a>`}<small>Astuce : ajoute une autre version de ce chant (Versions YouTube) qui accepte la lecture ici.</small></div>`;
              msg.textContent = ''; draw(); return;
            }
            goFree(t);
          }
        }
      });
    }).catch(() => { loading = false; if (sh.isConnected && !free) goFree(pendT); });
  }
  // aller au passage choisi (ou au début de la vidéo)
  function pick(id) {
    sel = id; editing = id || null; const p = selP();
    if (p) loop = p.b != null ? true : loop;
    fillEdit(); drawList();
    const t = p ? p.a : 0;
    if (free) goFree(t); else if (ok) { seek(t); try { player.playVideo(); } catch (e) {} } else goApi(t);
    draw();
  }
  // boucle : revient au début du passage à sa fin
  const tick = setInterval(() => {
    if (!sh.isConnected) { clearInterval(tick); try { player && player.destroy(); } catch (e) {} onDone && onDone(); return; }
    if (!ok) return;
    const p = selP(), t = now();
    if (p && p.b != null && t >= p.b - 0.05) { if (loop) seek(p.a); else try { player.pauseVideo(); } catch (e) {} }
    draw();
  }, 200);
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.yq != null) {
      if (b.dataset.yq === 'new') { editing = null; sel = ''; fillEdit(); drawList(); draw(); const a = sh.querySelector('.ypa'); if (ok) a.value = fmt(now()); sh.querySelector('.ypn').focus(); return; }
      pick(b.dataset.yq); return;
    }
    if (b.dataset.ysp) { rate = +b.dataset.ysp; try { ok && player.setPlaybackRate(rate); } catch (er) {} draw(); return; }
    if (b.dataset.h) {
      const inp = sh.querySelector('.yp' + b.dataset.h);
      if (!free && !ok) { toast('La vidéo se charge… réessaie dans un instant.'); return; }
      if (free) { // pas de minutage lisible : on le prend dans un lien copié
        (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then(tx => {
          const t = tParse(String(tx || '').trim()); if (t == null) { toast('Rien d\'utilisable dans le presse-papiers : copie le lien YouTube « au moment actuel », ou tape les chiffres.'); return; }
          inp.value = fmt(t); haptic(); toast('Minutage collé : ' + fmt(t));
        }).catch(() => { inp.focus(); toast('Colle le lien dans la case (appui long › Coller).'); });
        return;
      }
      inp.value = fmt(now()); haptic(); flash(inp); return;
    }
    if (b.dataset.st) return; // − / + : géré à l'appui (maintenir pour aller vite)
    const c = b.classList;
    if (c.contains('ypl')) { try { playing() ? player.pauseVideo() : player.playVideo(); } catch (er) {} setTimeout(draw, 100); }
    else if (c.contains('ym5')) seek(now() - 5);
    else if (c.contains('yp5')) seek(now() + 5);
    else if (c.contains('ylp')) { loop = !loop; draw(); }
    else if (c.contains('ypfree')) { const t = selP() ? selP().a : now(); free ? goApi(t) : goFree(t); setPref('ypFree', free ? '1' : '0'); } // choix retenu pour la prochaine fois
    else if (c.contains('ypsave')) {
      const a = tParse(sh.querySelector('.ypa').value), bb = tParse(sh.querySelector('.ypb').value);
      if (a == null) { toast('Indique le début (ex. 1:32), ou touche « Ici » pendant la lecture.'); return; }
      if (bb != null && bb <= a + 0.5) { toast('La fin doit être après le début.'); return; }
      const id = editing || uid();
      saveYtPart(song, vid, { id, n: sh.querySelector('.ypn').value, a, b: bb }); haptic();
      toast(editing ? 'Passage modifié' : 'Passage enregistré dans la fiche du chant');
      editing = id; sel = id; loop = bb != null; fillEdit(); drawList(); seek(a); draw();
    } else if (c.contains('ypdel')) {
      const p = parts().find(x => x.id === editing); if (!p) return;
      saveYtPart(song, vid, p, true); toast('Passage supprimé'); sel = ''; editing = null; fillEdit(); drawList(); draw();
    }
  });
  sh.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ypedit input')) { e.preventDefault(); e.target.blur(); } });
  const flash = el => { el.classList.remove('ypfl'); void el.offsetWidth; el.classList.add('ypfl'); };
  sh.addEventListener('input', e => { if (e.target.matches('.ypa,.ypb')) tMask(e.target); });
  // Aperçu : après un réglage, la vidéo part du début du passage (ou juste avant la fin)
  let pvT = 0;
  const preview = f => { clearTimeout(pvT); pvT = setTimeout(() => {
    if (!ok) return; const a = tParse(sh.querySelector('.ypa').value), bb = tParse(sh.querySelector('.ypb').value);
    const t = f === 'b' && bb != null ? Math.max(a || 0, bb - 3) : a; if (t == null) return;
    seek(t); try { player.playVideo(); } catch (er) {}
  }, 450); };
  sh.addEventListener('change', e => { if (e.target.matches('.ypa,.ypb')) preview(e.target.matches('.ypa') ? 'a' : 'b'); });
  sh.addEventListener('pointerdown', e => {
    const b = e.target.closest('.ystep'); if (!b) return; e.preventDefault();
    const inp = sh.querySelector('.yp' + b.dataset.f), st = +b.dataset.st;
    const step = () => { const base = tParse(inp.value) ?? (b.dataset.f === 'b' ? tParse(sh.querySelector('.ypa').value) || 0 : Math.floor(now())); inp.value = fmt(Math.max(0, Math.round(base) + st)); };
    step(); haptic();
    let rep = setTimeout(function r() { step(); rep = setTimeout(r, 90); }, 420);
    const up = () => { clearTimeout(rep); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); preview(b.dataset.f); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  fillEdit(); drawList(); draw();
  const p0 = selP(), t0 = p0 ? p0.a : 0;
  if (pref('ypFree', '0') === '1') goFree(t0); else goApi(t0);
  if (pid === 'new' && ed) setTimeout(() => sh.querySelector('.ypn').focus(), 60);
  return sh;
}

// ---------- Chant d'un set : version YouTube et enregistrement à écouter ----------
function drawItemListen({ it, song }) {
  const vs = songVideos(song);
  html($('#it-video'), (vs.length ? `<option value="">Par défaut (${esc(vidName(vs[0], 0))})</option>` : '<option value="">Aucune vidéo</option>')
    + vs.slice(1).map((v, i) => `<option value="${v.id}">${esc(vidName(v, i + 1))}</option>`).join(''));
  setV('#it-video', it.video && vs.some(v => v.id === it.video) && vs[0].id !== it.video ? it.video : '');
  $('#it-video').disabled = !canEdit(it.team) || vs.length < 2;
  setV('#it-listen', it.listen || '');
}
$('#it-video').addEventListener('change', () => { const c = curItem(); if (c) edit('item', c.it, { video: $('#it-video').value || null }); });
$('#it-listen').addEventListener('change', () => { const c = curItem(); if (c) edit('item', c.it, { listen: $('#it-listen').value || null }); });

// ---------- Importer un fichier audio (version de référence ou répétition) ----------
function importAudio(input, parentOf, titleOf) {
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0]; input.value = '';
    const p = parentOf(); if (!f || !p) return;
    if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|wav|ogg|flac|opus)$/i.test(f.name)) { toast('Ce fichier n\'est pas un fichier audio.'); return; }
    if (f.size > 45 * 1024 * 1024) { toast('Fichier trop lourd (45 Mo maximum).'); return; }
    const type = f.type || ({ mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', opus: 'audio/ogg' })[(f.name.split('.').pop() || '').toLowerCase()] || 'audio/mpeg';
    const blob = new Blob([await f.arrayBuffer()], { type });
    const u = URL.createObjectURL(blob);
    const d = await new Promise(res => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(0); a.src = u; setTimeout(() => res(0), 5000); });
    const id = uid();
    await putAudio({ id, blob, d });
    urls[id] = u; memBlob(id, blob);
    const part = input.__part || ''; input.__part = '';
    newRec(p.id, p.team, '', part)(id, d, withPart(titleOf(p) || clean(f.name.replace(/\.[^.]+$/, '')), part));
    toast('Fichier audio ajouté');
  });
}
$('#s-imp').onclick = () => { const s = curSong(); if (s) partSheet(s.struct, 'Ce fichier est…', part => { $('#s-file').__part = part; $('#s-file').click(); }); };
$('#it-imp').onclick = () => { const c = curItem(); if (c) partSheet(itemSt(c.it), 'Ce fichier est…', part => { $('#it-file').__part = part; $('#it-file').click(); }); };
importAudio($('#s-file'), curSong, s => clean(s.title || '') ? clean(s.title) + ' – référence' : '');
importAudio($('#it-file'), () => (curItem() || {}).it, () => { const c = curItem(); return c ? itemRecTitles(c)[0] : ''; });


// =====================================================================
// =====================  Mode travail  ================================
// =====================================================================
// Lecteur pour apprendre : vitesse réduite sans changer la tonalité, boucle d'un passage (A → B)
// ou de tout l'enregistrement, ±5 s, barre de position avec le passage marqué.
let workSpeed = 1;
// ---------- Repères dans un audio (📍 « Refrain », « Solo »…) ----------
// Rangés avec l'enregistrement (fiche synchronisée) ou, dans une note, sur le lecteur lui-même.
const recChipIn = (root, id) => root.querySelector('.rec[data-id="' + CSS.escape(id) + '"]');
function marksOf(id) {
  const r = recDocs.get(id); if (r) return Array.isArray(r.marks) ? r.marks : [];
  const c = recChipIn(body, id);
  try { return c && c.dataset.marks ? JSON.parse(c.dataset.marks) : []; } catch (e) { return []; }
}
function setMarks(id, ms) {
  ms = ms.filter(m => m && isFinite(m.t)).sort((x, y) => x.t - y.t);
  const r = recDocs.get(id);
  if (r) edit('rec', r, { marks: ms });
  else { const c = recChipIn(body, id); if (!c) return; if (ms.length) c.dataset.marks = JSON.stringify(ms); else delete c.dataset.marks; recChanged(body); }
  document.querySelectorAll('.rec[data-id="' + CSS.escape(id) + '"]').forEach(drawTicks);
}
// petits traits sur la barre du lecteur
function drawTicks(c) {
  const tr = c.querySelector('.tr'); if (!tr) return;
  tr.querySelectorAll('.tk').forEach(x => x.remove());
  const d = +c.dataset.d || 0; if (!d) return;
  for (const m of marksOf(c.dataset.id)) { const k = document.createElement('b'); k.className = 'tk'; k.style.left = Math.min(100, m.t / d * 100) + '%'; tr.append(k); }
}
const MARK_SUGG = ['Intro', 'Couplet', 'Pré-refrain', 'Refrain', 'Pont', 'Solo', 'Instrumental', 'Fin', 'À revoir'];
// Barre de repères d'un lecteur : traits sur la barre, pastilles (toucher = y aller, appui long = renommer/supprimer)
// et bouton « 📍 Repère ici ». getId() = enregistrement affiché, a = lecteur, dur() = durée.
function marksUI(box, bar, getId, a, dur) {
  const draw = () => {
    const id = getId(), ms = id ? marksOf(id) : [], d = dur(), sig = id + '|' + d + '|' + JSON.stringify(ms);
    if (bar.__mk === sig) return; bar.__mk = sig;
    bar.querySelectorAll('.wktk').forEach(x => x.remove());
    if (d) for (const m of ms) { const k = document.createElement('b'); k.className = 'wktk'; k.style.left = Math.min(100, m.t / d * 100) + '%'; bar.append(k); }
    html(box, !id ? '' : '<div class="mkrow">' + ms.map((m, k) => `<button type="button" class="mk" data-mk="${k}"><i>${fmt(m.t)}</i> ${esc(m.l || 'Repère')}</button>`).join('')
      + '<button type="button" class="mkadd">📍 Repère ici</button></div>');
  };
  let lp = null;
  box.addEventListener('pointerdown', e => { const b = e.target.closest('.mk'); if (!b) return; clearTimeout(lp); lp = setTimeout(() => { lp = 'done'; editMark(+b.dataset.mk); }, 550); });
  const cancelLp = () => { if (lp !== 'done') clearTimeout(lp); };
  box.addEventListener('pointerup', cancelLp); box.addEventListener('pointercancel', cancelLp); box.addEventListener('pointerleave', cancelLp);
  box.addEventListener('contextmenu', e => { if (e.target.closest('.mk')) e.preventDefault(); });
  function editMark(k) {
    const id = getId(), ms = marksOf(id).slice(), m = ms[k]; if (!m) return;
    valueSheet('Repère à ' + fmt(m.t), m.l || '', { placeholder: 'Nom du repère', sugg: MARK_SUGG, clear: 'Supprimer le repère' }, v => {
      if (v) ms[k] = { ...m, l: v.slice(0, 40) }; else ms.splice(k, 1);
      setMarks(id, ms); draw();
    });
  }
  box.addEventListener('click', e => {
    if (lp === 'done') { lp = null; return; }
    const id = getId(); if (!id) return;
    const b = e.target.closest('.mk');
    if (b) { const m = marksOf(id)[+b.dataset.mk]; if (!m) return; setTime(a, m.t); if (a.paused) a.play().catch(() => {}); haptic(); return; }
    if (e.target.closest('.mkadd')) {
      const t = Math.round((a.currentTime || 0) * 10) / 10;
      valueSheet('Repère à ' + fmt(t), '', { placeholder: 'Ex. Refrain, solo, changement de ton…', sugg: MARK_SUGG }, v => {
        setMarks(id, [...marksOf(id), { t, l: (v || 'Repère').slice(0, 40) }]); draw(); toast('📍 Repère ajouté à ' + fmt(t));
      });
    }
  });
  return draw;
}
async function workSheet(id, title) {
  await loadAudio(id);
  if (!urls[id]) { toast('Audio pas encore disponible sur cet appareil.'); return; }
  const a = new Audio(urls[id]);
  a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true; // la tonalité ne change pas
  a.playbackRate = workSpeed;
  let A = null, B = null, loop = false, raf = 0;
  const sh = sheet('<p></p><div class="wkbar"><span class="wkab"></span><span class="wkfill"></span><span class="wkm wka">A</span><span class="wkm wkb">B</span></div><div class="wktime"><span class="cur">0:00</span><span class="dur"></span></div>'
    + '<div class="mrow wkmain"><button class="m5">−5 s</button><button class="ok wpl"></button><button class="p5">+5 s</button></div>'
    + '<small>Vitesse (la tonalité ne change pas)</small><div class="seg speeds">' + [0.5, 0.6, 0.75, 0.9, 1, 1.1].map(v => `<button data-sp="${v}">${Math.round(v * 100)} %</button>`).join('') + '</div>'
    + '<small>Boucle</small><div class="mrow"><button class="sa">Début A</button><button class="sb">Fin B</button><button class="lp">Boucle</button></div><small class="abinfo"></small>'
    + '<button class="alt clr hidden">Effacer le passage A-B</button><small>Repères (appui long pour renommer ou supprimer)</small><div class="wkmarks"></div><button class="cancel">Fermer</button>');
  sh.querySelector('p').textContent = 'Travailler — ' + title;
  const bar = sh.querySelector('.wkbar');
  const dur = () => (isFinite(a.duration) && a.duration) || 0;
  const drawMarks = marksUI(sh.querySelector('.wkmarks'), bar, () => id, a, dur);
  a.addEventListener('loadedmetadata', () => drawMarks());
  const draw = () => {
    const d = dur(), pct = t => d ? Math.max(0, Math.min(100, t / d * 100)) : 0;
    sh.querySelector('.wkfill').style.width = pct(a.currentTime) + '%';
    sh.querySelector('.cur').textContent = fmt(a.currentTime);
    sh.querySelector('.dur').textContent = d ? fmt(d) : '';
    const wa = sh.querySelector('.wka'), wb = sh.querySelector('.wkb'), ab = sh.querySelector('.wkab');
    wa.classList.toggle('hidden', A == null); wb.classList.toggle('hidden', B == null);
    if (A != null) wa.style.left = pct(A) + '%';
    if (B != null) wb.style.left = pct(B) + '%';
    const s0 = A != null ? A : 0, s1 = B != null ? B : d;
    ab.classList.toggle('hidden', !loop || !d);
    ab.style.left = pct(s0) + '%'; ab.style.width = Math.max(0, pct(s1) - pct(s0)) + '%';
    sh.querySelector('.wpl').innerHTML = a.paused ? I.play + ' Lecture' : I.pause + ' Pause';
    sh.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', +x.dataset.sp === a.playbackRate));
    sh.querySelector('.lp').classList.toggle('on', loop);
    sh.querySelector('.lp').textContent = loop ? 'Boucle : oui' : 'Boucle';
    sh.querySelector('.clr').classList.toggle('hidden', A == null && B == null);
    sh.querySelector('.abinfo').textContent = A != null || B != null ? 'Passage : ' + fmt(A || 0) + ' → ' + (B != null ? fmt(B) : 'fin') + (loop ? ' (en boucle)' : '') : loop ? 'Tout l\'enregistrement tourne en boucle.' : 'Marque le début (A) et la fin (B) d\'un passage pendant la lecture, puis active la boucle.';
  };
  // Surveillance fine de la position pour une boucle précise
  const watch = () => {
    if (loop) { const end = B != null ? B : dur(), start = A != null ? A : 0; if (end && a.currentTime >= end - 0.03) a.currentTime = start; }
    draw();
    if (!a.paused) raf = requestAnimationFrame(watch);
  };
  a.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(watch); draw(); });
  a.addEventListener('pause', draw); a.addEventListener('loadedmetadata', draw); a.addEventListener('timeupdate', draw);
  a.addEventListener('ended', () => { if (loop) { a.currentTime = A != null ? A : 0; a.play().catch(() => {}); } else draw(); });
  const seek = t => { a.currentTime = Math.max(0, Math.min(dur() || 0, t)); draw(); };
  bar.addEventListener('pointerdown', e => { if (e.target.closest('.wkm')) return; scrub(e, bar, f => { if (dur()) seek(f * dur()); }); });
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('cancel') || b.closest('.wkmarks')) return;
    if (b.classList.contains('wpl')) { if (a.paused) { if (loop && B != null && a.currentTime >= B) a.currentTime = A || 0; a.play().catch(() => toast('Lecture impossible')); } else a.pause(); }
    else if (b.classList.contains('m5')) seek(a.currentTime - 5);
    else if (b.classList.contains('p5')) seek(a.currentTime + 5);
    else if (b.dataset.sp) { workSpeed = +b.dataset.sp; a.playbackRate = workSpeed; a.preservesPitch = a.webkitPreservesPitch = true; }
    else if (b.classList.contains('sa')) { A = a.currentTime; if (B != null && B <= A) B = null; }
    else if (b.classList.contains('sb')) { const t = a.currentTime; if (A != null && t <= A) { toast('La fin (B) doit être après le début (A).'); return; } B = t; loop = true; if (A != null) a.currentTime = A; }
    else if (b.classList.contains('lp')) loop = !loop;
    else if (b.classList.contains('clr')) { A = B = null; }
    draw();
  });
  draw();
  // Fermer la fenêtre arrête la lecture
  const obs = new MutationObserver(() => { if (!sh.isConnected) { a.pause(); cancelAnimationFrame(raf); obs.disconnect(); } });
  obs.observe(document.body, { childList: true });
}


// =====================================================================
// =====================  Paroles et accords (ChordPro)  ===============
// =====================================================================
// Format ChordPro : accords entre crochets juste avant la syllabe ([G]Oh happy [C]day), directives
// entre accolades ({title: …}, {key: …}, {start_of_verse: Couplet 1} … {end_of_verse}, {c: Intro}).
// Les accords peuvent être écrits en notation anglaise (C, Am, F#7) ou française (Do, Lam, Fa#7).
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, Do: 0, Ré: 2, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
const NAMES = {
  en: { s: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], f: ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] },
  fr: { s: ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], f: ['Do', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'] },
};
// Une note (« Sol# », « Bb », « Ré ») au début d'un texte → [n° de 0 à 11, longueur lue]
function readNote(str) {
  let m = str.match(/^(Do|Ré|Re|Mi|Sol|La|Si)/);
  if (!m && /^Fa(?!dd|ug)/.test(str)) m = ['Fa'];
  if (!m) m = str.match(/^[A-G]/);
  if (!m) return null;
  let i = NOTE_IDX[m[0]], len = m[0].length;
  const acc = str.slice(len).match(/^(#|♯|b(?!5)|♭)/);
  if (acc) { i += /#|♯/.test(acc[0]) ? 1 : -1; len += acc[0].length; }
  return [(i + 12) % 12, len];
}
// Degré écrit dans la fiche ([IV], [♭VII]…) → note, d'après la tonalité du chant affiché
const RN_IDX = { I: 0, II: 1, III: 2, IV: 3, V: 4, VI: 5, VII: 6 };
const DEG_RE = /^([#♯b♭]?)(VII|VI|IV|V|III|II|I)(?![IVX])/;
function readDeg(str) {
  if (!degRef) return null;
  const m = String(str).match(DEG_RE); if (!m) return null;
  const i = degRef.root + MAJ_ST[RN_IDX[m[2]]] + (m[1] ? (/[#♯]/.test(m[1]) ? 1 : -1) : 0);
  return [(i % 12 + 12) % 12, m[0].length];
}
function parseChord(ch) {
  const r = readNote(ch) || readDeg(ch); if (!r) return null;
  let rest = ch.slice(r[1]), bass = null;
  const sl = rest.lastIndexOf('/');
  if (sl >= 0) { const b = readNote(rest.slice(sl + 1)) || readDeg(rest.slice(sl + 1)); if (b && b[1] === rest.length - sl - 1) { bass = b[0]; rest = rest.slice(0, sl); } }
  return { root: r[0], rest, bass };
}
// Teinte de la pastille de tonalité (une couleur douce par note)
function keyTone(k) { const r = keyIdx(k); return r == null ? '' : ' kt' + r; }
const keyIdx = k => { if (!k) return null; const r = parseChord(String(k).replace(/m$/, '')); return r ? r.root : null; };
// Bémols pour les tonalités qui en utilisent (Fa, Si♭, Mi♭… et leurs relatives mineures)
const useFlats = k => { if (!k) return false; const minor = /m$/.test(k), i = keyIdx(k); return minor ? [2, 7, 0, 5, 10, 3].includes(i) : [5, 10, 3, 8, 1, 6].includes(i) && !/#|♯/.test(k); };
// ---------- Degrés (I, II, ♭III, ♯IV…) à la place des accords ----------
// Relatifs à la tonalité d'origine du chant : ils ne changent pas quand on transpose.
// Le degré suit l'écriture de l'accord (G# en Ré → ♯IV, Ab en Ré → ♭V).
const degOn = () => pref('cpDeg', '0') === '1';
let degRef = null; // tonalité de référence du chant affiché
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], MAJ_ST = [0, 2, 4, 5, 7, 9, 11];
const LETTER = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6, Do: 0, 'Ré': 1, Re: 1, Mi: 2, Fa: 3, Sol: 4, La: 5, Si: 6 };
const letterOf = str => { const m = String(str).match(/^(Do|Ré|Re|Mi|Sol|La|Si|Fa|[A-G])/); return m ? LETTER[m[1]] : null; };
function degRefOf(key) {
  if (!key) return null;
  const k = String(key).trim().replace(/m$/, ''), r = readNote(k), l = letterOf(k);
  return r && l != null ? { root: r[0], letter: l } : null;
}
function degName(str, idx) {
  const w = String(str).match(DEG_RE); if (w && !/^[A-G]/.test(str)) return (w[1] ? (/[#♯]/.test(w[1]) ? '♯' : '♭') : '') + w[2];
  const l = letterOf(str);
  if (l != null) {
    const n = (l - degRef.letter + 7) % 7;
    let d = ((idx - degRef.root - MAJ_ST[n]) % 12 + 12) % 12; if (d > 6) d -= 12;
    if (Math.abs(d) <= 1) return (d < 0 ? '♭' : d > 0 ? '♯' : '') + ROMAN[n];
  }
  return ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'][((idx - degRef.root) % 12 + 12) % 12];
}
function showChord(ch, semis, flats, names) {
  const c = parseChord(ch); if (!c) return ch; // texte non reconnu (N.C., x2…) : laissé tel quel
  if (!names && degRef && degOn()) return degName(ch, c.root) + c.rest + (c.bass != null ? '/' + degName(ch.slice(ch.lastIndexOf('/') + 1), c.bass) : '');
  const N = NAMES[notation === 'fr' ? 'fr' : 'en'][flats ? 'f' : 's'];
  const nm = i => N[((i + semis) % 12 + 12) % 12];
  return nm(c.root) + c.rest + (c.bass != null ? '/' + nm(c.bass) : '');
}
// Nom de section → partie de la structure (Couplet 2 → C2, Chorus → R, Bridge → P…)
const SEC_WORDS = [[/^(intro)/, 'I'], [/^(pre|pr[eé])[ -]?(refrain|chorus)/, 'PR'], [/^(couplet|verse|strophe|v)$|^(couplet|verse|strophe)/, 'C'], [/^(refrain|chorus|ref)/, 'R'], [/^(pont|bridge)/, 'P'],
  [/^(instrumental|inst|solo)/, 'Inst'], [/^(interlude)/, 'Int'], [/^(tag)/, 'Tag'], [/^(vamp)/, 'Vamp'], [/^(outro|fin|ending|coda)/, 'Fin']];
function sectionOf(name, env) {
  const s = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, '').trim();
  const n = (s.match(/(\d+)/) || [])[1]; // « Couplet 2 », « 2ème couplet », « 1er couplet »
  const w = s.replace(/^\d+\s*(er|ere|re|e|eme|nd|rd|th|st)?\s+/, '').replace(/[\d:.]/g, '').trim(); // mot de section après un ordinal
  let t = null;
  for (const [re, code] of SEC_WORDS) if (re.test(w)) { t = code; break; }
  if (!t) t = { verse: 'C', chorus: 'R', bridge: 'P' }[env] || null;
  return t ? { t, n: n ? +n : 0 } : null;
}
const isHeading = line => /^\s*(\d+\s*(er|ere|re|e|ème|eme|nd|rd|th|st)?\s+)?(intro|couplet|verse|strophe|refrain|chorus|pont|bridge|pr[eé][ -]?(refrain|chorus)|outro|fin|ending|coda|solo|instrumental|interlude|tag|vamp)\s*\d*\s*:?\s*(x\s*\d+)?\s*$/i.test(line);
// Lecture d'un texte ChordPro → { meta, sections: [{ label, name, lines }] }
function parseChordPro(text) {
  const meta = {}, sections = [];
  let sec = null, verseN = 0, raw = false, at = -1;
  const open = (name, env, own) => {
    // « {c: Refrain} » suivi aussitôt de « {start_of_chorus} » : c'est une seule partie (le titre
    // annonce le bloc). On fusionne au lieu de compter deux parties (R×2, C1 C2…).
    const prev = sections[sections.length - 1];
    if (env && prev && prev === sec && !prev.env && prev.label && !prev.lines.some(x => x.type !== 'blank')) {
      sections.pop(); if (prev.autoN) verseN--; // le numéro de couplet donné au titre est rendu
      if (!own) name = prev.name;
    }
    const so = sectionOf(name, env);
    let autoN = false;
    if (so && so.t === 'C' && !so.n) { so.n = ++verseN; autoN = true; } else if (so && so.t === 'C') verseN = so.n;
    sec = { label: so ? so.t + (so.n || '') : null, name: name || '', lines: [], at, env: env || '', autoN };
    sections.push(sec);
  };
  const push = l => { if (!sec) { sec = { label: null, name: '', lines: [] }; sections.push(sec); } sec.lines.push(l); };
  const lines = [];
  for (const l of String(text || '').replace(/\r/g, '').split('\n')) {
    const m2 = l.match(/^\s*(\{[a-z_]+\s*(?::[^}]*)?\})\s*(\S.*)$/i);
    if (m2) lines.push(m2[1], m2[2]); else lines.push(l);
  }
  for (const line of lines) {
    at++;
    const d = line.trim().match(/^\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}$/i);
    if (d) {
      const k = d[1].toLowerCase(); let v = (d[2] || '').trim();
      const lab = v.match(/label\s*=\s*"([^"]*)"/i); if (lab) v = lab[1];
      if (['title', 't'].includes(k)) meta.title = v;
      else if (k === 'artist') meta.artist = v; // l'artiste passe avant le sous-titre
      else if (['subtitle', 'st', 'composer'].includes(k)) { meta.subtitle = v; if (!meta.artist) meta.artist = v; }
      else if (k === 'key') meta.key = v;
      else if (k === 'tempo') meta.tempo = v;
      else if (k === 'time') meta.time = v;
      else if (k === 'capo') meta.capo = v;
      else if (/^(start_of_|so)(verse|chorus|bridge|v|c|b)$/.test(k)) { const env = { v: 'verse', c: 'chorus', b: 'bridge' }[k.replace(/^(start_of_|so)/, '')] || k.replace(/^(start_of_|so)/, ''); open(v || { verse: 'Couplet', chorus: 'Refrain', bridge: 'Pont' }[env], env, !!v); }
      else if (/^(start_of_|so)(tab|t)$/.test(k)) raw = true;
      else if (/^(start_of_|so)(grid|g)$/.test(k)) raw = 'grid';
      else if (/^(end_of_|eo)(tab|grid|t|g)$/.test(k)) raw = false;
      else if (/^(end_of_|eo)/.test(k)) sec = null;
      else if (['comment', 'c', 'comment_italic', 'ci', 'comment_box', 'cb', 'highlight'].includes(k)) { if (isHeading(v) || sectionOf(v)) open(v.replace(/:\s*$/, '')); else push({ type: 'cm', text: v }); }
      else if (k === 'chorus') push({ type: 'cm', text: '(Refrain)' });
      else if (k === 'rhythm' || k === 'rythme') push({ type: 'rh', text: v });
      continue;
    }
    if (raw === 'grid') { if (line.trim()) push({ type: 'grid', text: line }); continue; }
    if (raw) { push({ type: 'raw', text: line }); continue; }
    if (/^\s*#/.test(line)) continue; // commentaire ChordPro
    if (isHeading(line) && !/\[/.test(line)) { open(line.trim().replace(/:\s*$/, '')); continue; }
    if (!line.trim()) { push({ type: 'blank' }); continue; }
    const segs = []; const re = /\[([^\]]*)\]/g; let last = 0, m, chord = null;
    while ((m = re.exec(line))) { segs.push({ chord, text: line.slice(last, m.index) }); chord = m[1]; last = re.lastIndex; }
    segs.push({ chord, text: line.slice(last) });
    // [D>] = accent : tout le monde ensemble sur ce temps
    for (const x of segs) if (x.chord && /\s*>+$/.test(x.chord)) { x.chord = x.chord.replace(/\s*>+$/, ''); x.acc = true; }
    push({ type: 'ly', segs: segs.filter((x, i) => i > 0 || x.text) });
  }
  // lignes vides en trop au début / à la fin de chaque section
  for (const s2 of sections) { while (s2.lines[0] && s2.lines[0].type === 'blank') s2.lines.shift(); while (s2.lines.length && s2.lines[s2.lines.length - 1].type === 'blank') s2.lines.pop(); }
  return { meta, sections: sections.filter(x => x.lines.length || x.label), src: lines };
}
// ---------- Mesures ----------
// Ligne de grille ChordPro : « |: G . . . | D . Em . | % | C . . . :| x2 »
// | barre de mesure, |: et :| reprises, « . » ou « / » = le temps continue, % = mesure répétée
const REP_RE = /^\(?\s*[x×]\s*(\d+)\s*\)?$/i;
function parseGridLine(t) {
  const toks = String(t).match(/:?\|{1,2}[:.]?|[^\s|]+/g) || [];
  const row = { measures: [], rep: '' };
  const hasBars = toks.some(x => x.includes('|'));
  let cur = null;
  const close = () => { if (cur && (cur.groups.length || cur.sim)) row.measures.push(cur); cur = null; };
  const fresh = () => ({ groups: [], sim: false, rs: false, re: false });
  for (let i = 0; i < toks.length; i++) {
    let tk = toks[i];
    if (/\|/.test(tk)) {
      if (tk.startsWith(':')) { if (cur && (cur.groups.length || cur.sim)) cur.re = true; else if (row.measures.length) row.measures[row.measures.length - 1].re = true; }
      close(); cur = fresh(); if (tk.endsWith(':')) cur.rs = true;
      continue;
    }
    const r = tk.match(REP_RE); if (r) { row.rep = '×' + r[1]; continue; }
    if (!cur) cur = fresh();
    if (/^[./\-–]+$/.test(tk)) { for (let k = 0; k < tk.length; k++) { if (cur.groups.length) cur.groups[cur.groups.length - 1].n++; else cur.groups.push({ chord: null, n: 1 }); } continue; }
    if (tk === '%') { cur.sim = true; continue; }
    if (parseChord(tk)) { cur.groups.push({ chord: tk, n: 1 }); if (!hasBars) close(); continue; }
  }
  close();
  return row;
}
// Sans grille écrite : estimation, un accord = une mesure, une ligne de paroles = une ligne de grille
function autoRows(sec) {
  const rows = [];
  for (const l of sec.lines) {
    if (l.type !== 'ly') continue;
    const txt = l.segs.map(x => x.text).join('').trim(), r = txt.match(REP_RE);
    if (r && rows.length && !l.segs.some(x => x.chord)) { rows[rows.length - 1].rep = '×' + r[1]; continue; }
    const ch = l.segs.filter(x => x.chord).map(x => x.chord);
    if (!ch.length) continue;
    const ms = ch.map(c => ({ groups: [{ chord: c, n: 1 }] })), last = rows[rows.length - 1];
    // lignes courtes regroupées par 4 mesures
    if (last && !last.rep && last.measures.length + ms.length <= 4) last.measures.push(...ms);
    else rows.push({ measures: ms, rep: '' });
  }
  return rows;
}
function barsHTML(rows, C, est) {
  return rows.map(r => `<div class="brow"><div class="bars${est ? ' est' : ''}">${r.measures.map(m => `<span class="ms${m.rs ? ' rs' : ''}${m.re ? ' re' : ''}">${m.sim ? '<i class="sim">%</i>' : m.groups.map(g => `<b style="flex-grow:${g.n}">${g.chord ? C(g.chord) : '<i>·</i>'}</b>`).join('')}</span>`).join('')}</div>${r.rep ? `<em class="rep">${esc(r.rep)}</em>` : ''}</div>`).join('');
}
// Ajoute une grille de mesures (à préciser) dans chaque section qui n'en a pas encore
function addGrids(text, sig) {
  const doc = parseChordPro(text), beats = beatsOf(sig), ins = new Map();
  for (const sct of doc.sections) {
    if (sct.at < 0 || sct.lines.some(l => l.type === 'grid')) continue;
    const rows = autoRows(sct); if (!rows.length) continue;
    ins.set(sct.at, ['{start_of_grid}', ...rows.map(r => '| ' + r.measures.map(m => m.groups[0].chord + ' .'.repeat(beats - 1)).join(' | ') + ' |' + (r.rep ? ' x' + r.rep.slice(1) : '')), '{end_of_grid}']);
  }
  if (!ins.size) return null;
  const out = [];
  doc.src.forEach((l, i) => { out.push(l); if (ins.has(i)) out.push(...ins.get(i)); });
  return out.join('\n');
}
// Texte « accords au-dessus des paroles » → ChordPro (pour les fichiers qui ne sont pas en ChordPro)
const isChordToken = w => /^[(|]*$/.test(w) || (parseChord(w.replace(/[()|]/g, '')) && /^[A-GDRMFSL][^\s]*$/.test(w) && w.replace(/[()|]/g, '').length <= 12 && !/^(La|Le|Les|Si|Sa|Mi|Do|Fa|Re|De|Des|Du|Sol)[a-zàâäéèêëïîôöùûüç]{2,}$/.test(w));
function isChordLine(l) { const w = l.trim().split(/\s+/).filter(Boolean); return w.length > 0 && w.every(isChordToken) && w.some(x => parseChord(x.replace(/[()|]/g, ''))); }
// En-tête OnSong (« Title: … », « Artist: … », « Key: [G] », « Tempo: 73 »…) → directives ChordPro
function onsongHeader(text) {
  const L = String(text).replace(/\r/g, '').split('\n'), dir = [];
  let i = 0, artist = false, key = '';
  // Convention OnSong : 1re ligne = titre, 2e = artiste (sans étiquette), puis « Key: … »…
  const lab = l => /^\s*[A-Za-z][A-Za-z ()'’]{0,30}?\s*:\s*\S/.test(l || '');
  const plain = l => l && l.trim() && !/[\[\]{}]/.test(l) && !lab(l) && !isHeading(l) && !isChordLine(l) && l.trim().length < 90;
  if (plain(L[0]) && (lab(L[1]) || (plain(L[1]) && lab(L[2])))) {
    dir.push('{t: ' + L[0].trim() + '}'); i = 1;
    if (plain(L[1])) { dir.push('{artist: ' + L[1].trim() + '}'); artist = true; i = 2; }
  }
  for (; i < L.length; i++) {
    const m = L[i].match(/^\s*([A-Za-z][A-Za-z ()'’]{0,30}?)\s*:\s*(.*?)\s*$/);
    if (!m || isHeading(L[i]) || /^(verse|chorus|bridge|intro|outro|tag|pre-?chorus|interlude|instrumental|ending|refrain|couplet|pont)\b/i.test(m[1])) break;
    const k = m[1].toLowerCase(), v = m[2].replace(/^\[|\]$/g, '').trim();
    if (!v) continue;
    if (k === 'title') dir.push('{t: ' + v + '}');
    else if (/^(artist|writer|writers|writer\(s\)|words and music by|author)$/.test(k)) { if (!artist) { dir.push('{artist: ' + v + '}'); artist = true; } }
    else if (k === 'key') key = v;
    else if (k === 'original key') { if (!key) key = v; }
    else if (k === 'tempo' || k === 'bpm') { const n = parseInt(v, 10); if (n) dir.push('{tempo: ' + n + '}'); }
    else if (k === 'time') dir.push('{time: ' + v + '}');
    else if (k === 'capo' || k === 'original capo') dir.push('{capo: ' + v + '}');
    else if (k === 'copyright') dir.push('{c: © ' + v.replace(/^©\s*/, '') + '}');
    else if (k === 'ccli') dir.push('{c: CCLI ' + v + '}');
    else if (k !== 'book') dir.push('{c: ' + m[1] + ' : ' + v + '}');
  }
  if (!dir.length && !key) return { head: '', rest: text };
  if (key) dir.splice(dir.findIndex(d => !/^\{(t|artist):/.test(d)) < 0 ? dir.length : dir.findIndex(d => !/^\{(t|artist):/.test(d)), 0, '{key: ' + key + '}');
  return { head: dir.join('\n') + '\n', rest: L.slice(i).join('\n') };
}
function toChordPro(text) {
  const oh = onsongHeader(text);
  if (oh.head) return oh.head + toChordPro(oh.rest);
  if (/\[[^\]\s]{1,12}\]/.test(text) || /^\s*\{/m.test(text)) return text; // déjà du ChordPro
  const L = String(text).replace(/\r/g, '').split('\n'), out = [];
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (isChordLine(l)) {
      const ch = []; const re = /\S+/g; let m; while ((m = re.exec(l))) ch.push([m.index, m[0]]);
      const nx = L[i + 1];
      if (nx != null && nx.trim() && !isChordLine(nx) && !isHeading(nx)) {
        let ly = nx.padEnd(Math.max(...ch.map(c => c[0])) + 1, ' ');
        for (const [pos, c] of ch.slice().reverse()) ly = ly.slice(0, pos) + '[' + c + ']' + ly.slice(pos);
        out.push(ly.replace(/\s+$/, '')); i++;
      } else out.push(ch.map(c => '[' + c[1] + ']').join(' '));
    } else out.push(l);
  }
  return out.join('\n');
}
// Rendu : « lyrics » (paroles + accords) ou « grid » (grille d'accords par partie)
function renderChordPro(text, opts) {
  degRef = degRefOf((opts && opts.key) || parseChordPro(text).meta.key);
  try { return renderChordPro0(text, opts); } finally { degRef = null; }
}
const ACC = '<i class="acc" title="Accent : tous ensemble">&gt;</i>';
function renderChordPro0(text, opts) {
  const { semis = 0, flats = false, mode = 'lyrics' } = opts || {};
  const doc = parseChordPro(text);
  if (!doc.sections.length) return '<p class="empty-st">Pas encore de paroles ni d\'accords.</p>';
  const head = s => s.label || s.name ? `<div class="sec">${s.label ? `<span class="pill" style="--c:${secColor(s.label.replace(/\d+$/, ''))}">${esc(s.label)}</span>` : ''}${s.name ? `<span class="sn">${esc(s.name)}</span>` : ''}</div>` : '';
  const C = ch => esc(showChord(ch, semis, flats));
  let est = false;
  const body = doc.sections.map(s => {
    const grid = s.lines.filter(l => l.type === 'grid').map(l => parseGridLine(l.text)).filter(r => r.measures.length || r.rep);
    if (mode === 'grid') {
      if (grid.length) return head(s) + barsHTML(grid, C, false);
      const rows = autoRows(s);
      if (!rows.length && !s.label) return '';
      if (rows.length) est = true;
      return head(s) + (rows.length ? barsHTML(rows, C, true) : '<div class="cm">(sans accords)</div>');
    }
    // en mode paroles, la grille écrite s'affiche pour les parties sans paroles accordées (intro, pont instrumental…)
    const lyr = s.lines.some(l => l.type === 'ly' && l.segs.some(x => x.chord));
    let gridDone = false;
    return head(s) + s.lines.map(l => {
      if (l.type === 'grid') { if (lyr || gridDone) return ''; gridDone = true; return barsHTML(grid, C, false); }
      if (l.type === 'blank') return '<div class="ln"></div>';
      // mentions de droits (©, site, n° de recueil…) : en petit, pour ne pas prendre la place des paroles
      if (l.type === 'cm') return `<div class="cm${/©|\(c\)|copyright|\bccli\b|\bJEM\s?\d|\b[\w-]+\.(fr|com|org|net)\b|paroles et musique|words and music|admin\.? by/i.test(l.text) ? ' cr' : ''}">${esc(l.text)}</div>`;
      if (l.type === 'raw') return `<div class="raw">${esc(l.text)}</div>`;
      if (l.type === 'rh') return `<div class="rhy" title="Motif rythmique">${esc(l.text)}</div>`;
      if (!l.segs.some(x => x.chord)) return `<div class="ln">${esc(l.segs.map(x => x.text).join(''))}</div>`;
      // ligne d'accords seuls (intro, pont instrumental…) : sur une seule ligne
      if (l.segs.every(x => !x.text.trim())) return `<div class="ln co">${l.segs.filter(x => x.chord).map(x => `<span class="c">${C(x.chord)}${x.acc ? ACC : ''}</span>`).join('')}</div>`;
      // Découpage en mots : le retour à la ligne se fait entre les mots, jamais au milieu d'un
      // mot qui porte un accord (« bouj[Bm]é » reste entier)
      const pieces = [];
      for (const x of l.segs) {
        const toks = (x.text || '').match(/\S*\s*/g).filter(Boolean);
        if (!toks.length) toks.push(x.chord ? ' ' : '');
        toks.forEach((tk, i) => pieces.push({ chord: i ? null : x.chord, acc: !i && x.acc, text: tk }));
      }
      const words = []; let w = [];
      pieces.forEach((pc, i) => { w.push(pc); if (/\s$/.test(pc.text) || i === pieces.length - 1) { words.push(w); w = []; } });
      if (w.length) words.push(w);
      const sg = pc => `<span class="sg"><span class="c">${pc.chord ? C(pc.chord) + (pc.acc ? ACC : '') : ''}</span><span class="l">${esc(pc.text)}</span></span>`;
      return `<div class="ln">${words.map(ws => ws.length > 1 ? `<span class="wd">${ws.map(sg).join('')}</span>` : sg(ws[0])).join('')}</div>`;
    }).join('');
  }).join('');
  return (est ? `<p class="estn">${opts && opts.estNote || 'Durées estimées : 1 accord = 1 mesure.'}</p>` : '') + body;
}

// ---------- Fiche du chant : bloc « Paroles et accords » ----------
function drawCpInfo(s) {
  const has = !!clean(s.chordpro || '');
  const d = has ? parseChordPro(s.chordpro) : null;
  $('#s-cpinfo').textContent = has ? d.sections.length + ' section' + (d.sections.length > 1 ? 's' : '') + ' · ' + [...new Set(d.sections.map(x => x.label).filter(Boolean))].join(' ') : 'Aucune grille pour l\'instant : crée-la dans l\'app ou importe un fichier ChordPro.';
  $('#s-cpview').classList.toggle('hidden', !has);
  $('#s-cpexp').classList.toggle('hidden', !has);
  $('#s-cpedit').textContent = has ? 'Modifier' : 'Créer';
}
$('#s-cpview').onclick = () => { const s = curSong(); if (s) go('chords', { id: s.id }); };
$('#s-cpedit').onclick = () => { const s = curSong(); if (s && canEdit(s.team)) go('cpedit', { id: s.id }); };
$('#it-cp').onclick = () => { const c = curItem(); if (c && c.song) go('chords', { id: c.song.id, item: c.it.id }); };
$('#s-cpimp').onclick = () => $('#s-cpfile').click();
// ---------- Import d'une grille d'accords par photo (reconnaissance de texte) ----------
// La reconnaissance se fait sur l'appareil (Tesseract.js, chargé à la première utilisation).
// La position de chaque mot est gardée pour que les accords restent au-dessus des bonnes
// syllabes, puis le texte « accords au-dessus des paroles » est converti en ChordPro.
const TESS_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let tessP = null;
function loadTess() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tessP) return tessP;
  tessP = new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = TESS_URL;
    sc.onload = () => res(window.Tesseract);
    sc.onerror = () => { tessP = null; rej(new Error('Lecture de photo indisponible : vérifie la connexion Internet.')); };
    document.head.append(sc);
  });
  return tessP;
}
async function prepImage(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 2400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.25)'; g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function ocrLayout(data) {
  const lines = (data.lines || []).filter(l => l.words && l.words.some(w => w.text.trim()));
  if (!lines.length) return '';
  const words = lines.flatMap(l => l.words.filter(w => w.text.trim()));
  const med = a => { const v = a.slice().sort((x, y) => x - y); return v[Math.floor(v.length / 2)] || 1; };
  const cw = med(words.filter(w => w.text.length > 1).map(w => (w.bbox.x1 - w.bbox.x0) / w.text.length)) || 10;
  const lh = med(lines.map(l => l.bbox.y1 - l.bbox.y0));
  const x0 = Math.min(...words.map(w => w.bbox.x0));
  const out = []; let prev = null;
  for (const l of lines.slice().sort((a, b) => a.bbox.y0 - b.bbox.y0)) {
    if (prev != null && l.bbox.y0 - prev > lh * 0.9) out.push('');
    let str = '';
    for (const w of l.words.filter(w => w.text.trim()).sort((a, b) => a.bbox.x0 - b.bbox.x0)) {
      let col = Math.round((w.bbox.x0 - x0) / cw);
      if (str.length && col <= str.length) col = str.length + 1;
      str = str.padEnd(col) + w.text.trim();
    }
    out.push(str.replace(/\s+$/, '')); prev = l.bbox.y1;
  }
  return out.join('\n');
}
$('#s-cpphoto').onclick = () => $('#s-cpimg').click();
$('#s-cpimg').addEventListener('change', async () => {
  const files = [...($('#s-cpimg').files || [])]; $('#s-cpimg').value = '';
  const s = curSong(); if (!files.length || !s) return;
  const sh = sheet('<p>Lecture de la photo…</p><small class="ocrst">Préparation…</small><span class="ubar"><i style="width:2%"></i></span><button class="cancel">Annuler</button>');
  let stop = false; sh.querySelector('.cancel').addEventListener('click', () => { stop = true; });
  const st = (t, p) => { sh.querySelector('.ocrst').textContent = t; if (p != null) sh.querySelector('.ubar i').style.width = Math.max(2, Math.round(p * 100)) + '%'; };
  let worker;
  try {
    const T = await loadTess(); if (stop) return;
    st('Chargement de la lecture de texte (la première fois, quelques secondes)…', 0.05);
    let page = 0;
    worker = await T.createWorker(['fra', 'eng'], 1, { logger: m => { if (m.status === 'recognizing text') st('Lecture' + (files.length > 1 ? ' de la photo ' + (page + 1) + '/' + files.length : '') + '…', (page + m.progress) / files.length); } });
    await worker.setParameters({ preserve_interword_spaces: '1' });
    const parts = [];
    for (; page < files.length; page++) {
      if (stop) break;
      const { data } = await worker.recognize(await prepImage(files[page]));
      parts.push(ocrLayout(data));
    }
    if (stop) return;
    const raw = parts.join('\n\n').trim();
    sh.remove();
    if (!raw) { toast('Aucun texte trouvé sur la photo. Essaie avec une photo plus nette, bien droite.'); return; }
    const cp = toChordPro(raw);
    const ed = sheet('<p>Grille lue sur la photo</p><small>Vérifie et corrige si besoin (les accords sont entre crochets), puis valide.</small><textarea class="fld ocrtxt" rows="14" spellcheck="false" autocapitalize="off"></textarea><button class="ok use">Utiliser pour ce chant</button><button class="cancel">Annuler</button>');
    ed.querySelector('.ocrtxt').value = cp;
    ed.querySelector('.use').onclick = () => { const v = ed.querySelector('.ocrtxt').value; ed.remove(); applyCpText(s, v, 'Grille importée depuis la photo'); };
  } catch (e) {
    sh.remove(); toast(e && e.message ? e.message : 'La lecture de la photo a échoué.');
  } finally { if (worker) worker.terminate().catch(() => {}); }
});
// Tonalité d'un fichier ChordPro ({key: Bb}, {key: Sibm}…) → format de l'app (« Bb », « Bbm »)
const metaKey = k => { const m = String(k || '').trim().match(/^(.*?)(m(in)?)?$/i); const c = m && parseChord(m[1]); return c ? ROOTS[c.root] + (m[2] ? 'm' : '') : ''; };
// Structure du chant d'après les sections du ChordPro (I, C1, R, C2…) ; répétitions à la suite → ×2
function structFromCp(text) {
  const st = [];
  for (const sec of parseChordPro(text).sections) {
    if (!sec.label) continue;
    const t = sec.label.replace(/\d+$/, ''), n = +(sec.label.match(/\d+$/) || [0])[0];
    const last = st[st.length - 1];
    if (last && last.t === t && last.n === n) last.x++; else st.push({ t, n, x: 1, i: '' });
  }
  return st;
}
// Champs de la fiche remplis par un texte ChordPro (seulement les champs encore vides)
function cpFill(s, text) {
  const meta = parseChordPro(text).meta, fill = { chordpro: text };
  if (meta.title && !clean(s.title || '')) fill.title = meta.title;
  if (meta.artist && !clean(s.artist || '')) fill.artist = meta.artist;
  if (meta.key && !s.key && metaKey(meta.key)) fill.key = metaKey(meta.key);
  if (meta.tempo && !s.bpm && parseInt(meta.tempo, 10)) fill.bpm = String(parseInt(meta.tempo, 10));
  if (meta.time && !s.sig && ['4/4', '3/4', '6/8', '12/8', '2/4'].includes(meta.time)) fill.sig = meta.time;
  if (!(s.struct || []).length) { const st = structFromCp(text); if (st.length) fill.struct = st; }
  return fill;
}
function applyCpText(s, raw, how) {
  const text = toChordPro(String(raw || '').replace(/\r/g, ''));
  if (!clean(text)) { toast('Rien à importer : le texte est vide.'); return; }
  const go2 = () => { const fill = cpFill(s, text); edit('song', s, fill); render(); toast(how + (Object.keys(fill).length > 1 ? ' (fiche complétée)' : '')); };
  if (clean(s.chordpro || '')) ask('Remplacer les paroles et accords actuels ?', go2, 'Remplacer'); else go2();
}
$('#s-cpfile').addEventListener('change', async () => {
  const f = $('#s-cpfile').files && $('#s-cpfile').files[0]; $('#s-cpfile').value = '';
  const s = curSong(); if (!f || !s) return;
  if (isNwc(f.name)) {
    if (f.size > 4 * 1024 * 1024) { toast('Partition trop lourde.'); return; }
    let r; try { r = await nwcToCp(f); } catch (e) { toast('Partition NWC illisible.'); return; }
    if (!r.lyrics && !r.chords) { toast('Cette partition ne contient ni paroles ni accords.'); return; }
    applyCpText(s, r.text, 'Partition NWC convertie en ChordPro'); return;
  }
  if (f.size > 1024 * 1024) { toast('Fichier trop lourd pour une grille d\'accords.'); return; }
  applyCpText(s, await f.text(), 'Paroles et accords importés');
});
// « Coller » : le texte copié (ex. depuis l'éditeur ChordPro de Charts) devient la grille du chant
$('#s-cppaste').onclick = async () => {
  const s = curSong(); if (!s) return;
  let text = '';
  try { text = navigator.clipboard && navigator.clipboard.readText ? await navigator.clipboard.readText() : ''; } catch (e) { text = ''; }
  if (clean(text)) { applyCpText(s, text, 'Paroles et accords collés'); return; }
  // Presse-papiers inaccessible ou vide : on ouvre l'éditeur pour coller à la main
  go('cpedit', { id: s.id, focus: true });
  toast('Colle le texte ici (appui long › Coller).');
};
$('#s-cpexp').onclick = () => {
  const s = curSong(); if (!s || !clean(s.chordpro || '')) return;
  let text = s.chordpro;
  if (!/^\s*\{\s*(title|t)\s*:/im.test(text)) text = [`{title: ${clean(s.title || 'Chant')}}`, s.artist && `{artist: ${clean(s.artist)}}`, s.key && `{key: ${s.key}}`, s.bpm && `{tempo: ${s.bpm}}`, s.sig && `{time: ${s.sig}}`].filter(Boolean).join('\n') + '\n\n' + text;
  const name = (clean(s.title || '') || 'chant').replace(/[\/\\:*?"<>|]+/g, '-') + '.cho';
  const f = new File([text], name, { type: 'text/plain' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => download(f)); else download(f);
};

// ---------- Doigtés : diagrammes d'accords (guitare / piano) ----------
// Notes de l'accord à partir de son suffixe (m7, sus4, add9, 7b9…) → intervalles en demi-tons
function chordIntervals(rest) {
  let q = String(rest || '').replace(/[()\s]/g, '').replace(/♭/g, 'b').replace(/♯/g, '#');
  const iv = new Set([0]);
  let third = 4, fifth = 7;
  if (/^(m(?!aj)|min|-)/.test(q)) { third = 3; q = q.replace(/^(min|m|-)/, ''); }
  if (/^(dim|°|o(?![a-z]))/.test(q)) { third = 3; fifth = 6; q = q.replace(/^(dim|°|o)/, ''); if (/^7/.test(q)) { iv.add(9); q = q.slice(1); } }
  else if (/^(ø|m7b5)/.test(q)) { third = 3; fifth = 6; iv.add(10); q = q.replace(/^(ø7?|m7b5)/, ''); }
  if (/^(aug|\+)/.test(q)) { fifth = 8; q = q.replace(/^(aug|\+)/, ''); }
  if (/^5/.test(q) && !/^5\d/.test(q)) { third = null; q = q.slice(1); }
  const ext = q.match(/^(maj|ma|M|Δ|△)?(13|11|9|7|6)/);
  if (ext) {
    const n = +ext[2], maj = !!ext[1];
    if (n === 6) iv.add(9);
    else { iv.add(maj ? 11 : 10); if (n >= 9) iv.add(2); if (n === 11) iv.add(5); if (n >= 13) iv.add(9); }
    q = q.slice(ext[0].length);
  } else if (/^(maj|M|Δ)$/.test(q)) { iv.add(11); q = ''; }
  if (/^\/?6/.test(q)) { iv.add(9); q = q.replace(/^\/?6/, ''); }
  let m;
  while ((m = q.match(/(sus2|sus4|sus|add2|add9|add4|add11|b5|#5|b9|#9|#11|b13|2|4|9|11|13)/))) {
    const t = m[1];
    if (t === 'sus2') third = 2; else if (t === 'sus4' || t === 'sus') third = 5;
    else if (t === 'add2' || t === 'add9' || t === '2' || t === '9') iv.add(2);
    else if (t === 'add4' || t === 'add11' || t === '4' || t === '11') iv.add(5);
    else if (t === 'b5') fifth = 6; else if (t === '#5') fifth = 8;
    else if (t === 'b9') iv.add(1); else if (t === '#9') iv.add(3); else if (t === '#11') iv.add(6);
    else if (t === 'b13') iv.add(8); else if (t === '13') iv.add(9);
    q = q.replace(t, '');
  }
  if (third != null) iv.add(third);
  iv.add(fifth);
  return [...iv].sort((a, b) => a - b);
}
// Qualité « standard » pour retrouver une forme connue
function chordQual(rest) {
  const r = String(rest || '').replace(/[()\s]/g, '').replace(/♭/g, 'b').replace(/♯/g, '#').replace(/^min/, 'm').replace(/^-/, 'm').replace(/^(Δ|△|M(?=7|9|$)|ma(?=7|9))/, 'maj').replace(/^°/, 'dim').replace(/^ø7?/, 'm7b5').replace(/add2/, 'add9').replace(/^sus$/, 'sus4');
  return r;
}
// Formes ouvertes (de la 6e corde grave à la 1re aiguë ; -1 = corde non jouée)
const OPEN = {
  'C': '-1,3,2,0,1,0', 'Cmaj7': '-1,3,2,0,0,0', 'C7': '-1,3,2,3,1,0', 'Cadd9': '-1,3,2,0,3,0', 'Csus4': '-1,3,3,0,1,1', 'Csus2': '-1,3,0,0,1,3', 'C6': '-1,3,2,2,1,0',
  'D': '-1,-1,0,2,3,2', 'Dm': '-1,-1,0,2,3,1', 'D7': '-1,-1,0,2,1,2', 'Dmaj7': '-1,-1,0,2,2,2', 'Dm7': '-1,-1,0,2,1,1', 'Dsus4': '-1,-1,0,2,3,3', 'Dsus2': '-1,-1,0,2,3,0', 'D6': '-1,-1,0,2,0,2', 'Dadd9': '-1,-1,0,2,3,0', 'D5': '-1,-1,0,2,3,-1',
  'E': '0,2,2,1,0,0', 'Em': '0,2,2,0,0,0', 'E7': '0,2,0,1,0,0', 'Em7': '0,2,2,0,3,0', 'Emaj7': '0,2,1,1,0,0', 'Esus4': '0,2,2,2,0,0', 'E5': '0,2,2,-1,-1,-1', 'Eadd9': '0,2,2,1,0,2', 'Em9': '0,2,0,0,0,2', 'E9': '0,2,0,1,0,2', 'E7sus4': '0,2,0,2,0,0',
  'F': '1,3,3,2,1,1', 'Fmaj7': '-1,-1,3,2,1,0', 'Fadd9': '-1,-1,3,2,1,3',
  'G': '3,2,0,0,0,3', 'G7': '3,2,0,0,0,1', 'Gmaj7': '3,2,0,0,0,2', 'G6': '3,2,0,0,0,0', 'Gadd9': '3,-1,0,2,0,3', 'Gsus4': '3,3,0,0,1,3', 'Gsus2': '3,0,0,0,3,3', 'G5': '3,5,5,-1,-1,-1',
  'A': '-1,0,2,2,2,0', 'Am': '-1,0,2,2,1,0', 'A7': '-1,0,2,0,2,0', 'Am7': '-1,0,2,0,1,0', 'Amaj7': '-1,0,2,1,2,0', 'Asus4': '-1,0,2,2,3,0', 'Asus2': '-1,0,2,2,0,0', 'A6': '-1,0,2,2,2,2', 'Aadd9': '-1,0,2,4,2,0', 'A7sus4': '-1,0,2,0,3,0', 'A5': '-1,0,2,2,-1,-1', 'Am9': '-1,0,5,5,0,0',
  'B7': '-1,2,1,2,0,2',
  // accords avec basse
  'D/F#': '2,0,0,2,3,2', 'G/B': '-1,2,0,0,0,3', 'C/E': '0,3,2,0,1,0', 'C/G': '3,3,2,0,1,0', 'F/A': '-1,0,3,2,1,1', 'Am/G': '3,0,2,2,1,0', 'D/A': '-1,0,0,2,3,2', 'G/D': '-1,-1,0,0,0,3', 'Em/D': '-1,-1,0,0,0,0', 'A/C#': '-1,4,2,2,2,0', 'C/B': '-1,2,2,0,1,0', 'D/C': '-1,3,0,2,3,2', 'G/F#': '2,2,0,0,0,3', 'Em/G': '3,2,2,0,0,0',
};
// Formes barrées : écarts par rapport à la case de la fondamentale (null = non jouée)
const SHAPE_E = { '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], '7': [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], maj7: [0, null, 1, 1, 0, null], sus4: [0, 2, 2, 2, 0, 0], '6': [0, 2, 2, 1, 2, 0], m6: [0, 2, 2, 0, 2, 0], dim: [0, 1, 2, 0, null, null], dim7: [0, 1, 2, 0, 2, 0], aug: [0, 3, 2, 1, 1, 0], '9': [0, 2, 0, 1, 0, 2], add9: [0, 2, 2, 1, 0, 2], m9: [0, 2, 0, 0, 0, 2], '7sus4': [0, 2, 0, 2, 0, 0], m7b5: [0, 1, 0, 0, null, null], '5': [0, 2, 2, null, null, null] };
const SHAPE_A = { '': [null, 0, 2, 2, 2, 0], m: [null, 0, 2, 2, 1, 0], '7': [null, 0, 2, 0, 2, 0], m7: [null, 0, 2, 0, 1, 0], maj7: [null, 0, 2, 1, 2, 0], sus4: [null, 0, 2, 2, 3, 0], sus2: [null, 0, 2, 2, 0, 0], '6': [null, 0, 2, 2, 2, 2], m6: [null, 0, 2, 2, 1, 2], dim: [null, 0, 1, 2, 1, null], dim7: [null, 0, 1, 2, 1, 2], aug: [null, 0, 3, 2, 2, 1], '9': [null, 0, -1, 0, 0, 0], add9: [null, 0, 2, 4, 2, 0], m9: [null, 0, -2, 0, 0, null], '7sus4': [null, 0, 2, 0, 3, 0], m7b5: [null, 0, 1, 0, 1, null], '5': [null, 0, 2, 2, null, null], madd9: [null, 0, 2, 4, 1, 0], m11: [null, 0, 0, 0, 1, 0], maj9: [null, 0, -1, 1, 0, null], '13': [null, 0, -1, 0, 2, 2] };
const OPEN_STR = [4, 9, 2, 7, 11, 4];
const SHARP_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// Recherche automatique d'un doigté (accords rares) : toutes les notes, 4 cases d'écart au plus
function searchVoicing(root, iv, bass) {
  const tones = new Set(iv.map(i => (root + i) % 12)), low = bass != null ? bass : root;
  const allowed = new Set([...tones, low]);
  let best = null;
  for (let base = 0; base <= 9; base++) {
    const opts = OPEN_STR.map(s => { const o = [-1]; for (let f = base === 0 ? 0 : base; f <= base + 3; f++) if (allowed.has((s + f) % 12)) o.push(f); if (base > 0 && allowed.has(s)) o.push(0); return [...new Set(o)]; });
    const cur = [];
    const rec = i => {
      if (i === 6) {
        const pl = cur.map((f, k) => f < 0 ? null : (OPEN_STR[k] + f) % 12);
        const first = pl.findIndex(x => x != null); if (first < 0 || pl[first] !== low) return;
        if (cur.slice(first).some(f => f < 0)) return; // pas de corde étouffée au milieu
        const got = new Set(pl.filter(x => x != null)); if ([...tones].some(t => !got.has(t) && !(t === (root + 7) % 12 && tones.size > 3))) return;
        const fr = cur.filter(f => f > 0), span = fr.length ? Math.max(...fr) - Math.min(...fr) : 0; if (span > 3) return;
        const fingers = fr.length - Math.max(0, fr.filter(f => f === Math.min(...fr)).length - 1); if (fingers > 4) return;
        const opens = cur.filter(f => f === 0).length, mx = fr.length ? Math.max(...fr) : 0;
        const score = (6 - first) * 3 - span * 1.5 - (fr.length ? Math.min(...fr) : 0) * 0.8 + opens * 0.5 - (opens && mx > 4 ? 3 : 0);
        if (!best || score > best.score) best = { score, f: cur.slice() };
        return;
      }
      for (const f of opts[i]) { cur.push(f); rec(i + 1); cur.pop(); }
    };
    rec(0);
  }
  return best ? best.f : null;
}
function guitarVoicing(ch) {
  const c = parseChord(ch); if (!c) return null;
  const q = chordQual(c.rest), name = SHARP_EN[c.root] + q, flat = ROOTS[c.root] + q;
  const bassN = c.bass != null ? SHARP_EN[c.bass] : '';
  const key = n => c.bass != null ? n + '/' + bassN : n;
  for (const n of [name, flat]) if (OPEN[key(n)]) return OPEN[key(n)].split(',').map(Number);
  if (c.bass == null || c.bass === c.root) {
    for (const n of [name, flat]) if (OPEN[n]) return OPEN[n].split(',').map(Number);
    const e = SHAPE_E[q], a = SHAPE_A[q];
    const rE = (c.root - 4 + 12) % 12, rA0 = (c.root - 9 + 12) % 12;
    const rA = a && rA0 + Math.min(...a.filter(o => o != null)) < 0 ? rA0 + 12 : rA0; // forme qui descendrait sous le sillet
    const mk = (sh, r) => sh.map(o => o == null ? -1 : r + o);
    if (e && a) return rA < rE ? mk(a, rA) : mk(e, rE);
    if (e) return mk(e, rE); if (a) return mk(a, rA);
  }
  return searchVoicing(c.root, chordIntervals(c.rest), c.bass);
}
function guitarSVG(fr) {
  const W = 104, H = 128, x0 = 17, y0 = 26, dx = 14, dy = 19, fretsN = 5;
  const played = fr.filter(f => f > 0), mx = played.length ? Math.max(...played) : 0, mn = played.length ? Math.min(...played) : 0;
  const start = mx <= 5 ? 1 : mn;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="gdg">`;
  for (let i = 0; i < 6; i++) s += `<line x1="${x0 + i * dx}" y1="${y0}" x2="${x0 + i * dx}" y2="${y0 + fretsN * dy}"/>`;
  for (let j = 0; j <= fretsN; j++) s += `<line x1="${x0}" y1="${y0 + j * dy}" x2="${x0 + 5 * dx}" y2="${y0 + j * dy}"${j === 0 && start === 1 ? ' class="nut"' : ''}/>`;
  if (start > 1) s += `<text x="${x0 - 9}" y="${y0 + dy * 0.68}" class="fn">${start}</text>`;
  fr.forEach((f, i) => { const x = x0 + i * dx; if (f < 0) s += `<text x="${x}" y="${y0 - 7}" class="mk">×</text>`; else if (f === 0) s += `<circle cx="${x}" cy="${y0 - 11}" r="4" class="op"/>`; });
  // barré : la plus basse corde jouée est appuyée à la case la plus basse
  const first = fr.findIndex(f => f >= 0);
  let barre = null;
  if (mn > 0 && fr[first] === mn && fr.filter(f => f === mn).length >= 2) { let last = 5; while (fr[last] !== mn) last--; if (last > first && fr.slice(first, last + 1).every(f => f >= mn)) barre = [first, last]; }
  if (barre) { const y = y0 + (mn - start + 0.5) * dy; s += `<rect x="${x0 + barre[0] * dx - 6}" y="${y - 6}" width="${(barre[1] - barre[0]) * dx + 12}" height="12" rx="6" class="fd"/>`; }
  fr.forEach((f, i) => { if (f > 0 && !(barre && f === mn && i >= barre[0] && i <= barre[1])) s += `<circle cx="${x0 + i * dx}" cy="${y0 + (f - start + 0.5) * dy}" r="5.6" class="fd"/>`; });
  return s + '</svg>';
}
function pianoSVG(ch) {
  const c = parseChord(ch); if (!c) return '';
  const iv = chordIntervals(c.rest), keys = new Map();
  // la basse éventuelle à gauche, puis l'accord à partir de la fondamentale, au-dessus de la basse
  if (c.bass != null && c.bass !== c.root) { keys.set(c.bass, 'b'); iv.forEach(i => { let m = c.root + i; while (m <= c.bass) m += 12; keys.set(m, 'k'); }); }
  else iv.forEach(i => keys.set(c.root + i, 'k'));
  const WK = [0, 2, 4, 5, 7, 9, 11], BK = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]];
  const ww = 9, H = 50, oct = Math.max(...keys.keys()) >= 24 ? 3 : 2, W = ww * 7 * oct;
  const cl = m => keys.has(m) ? ' ' + keys.get(m) : '';
  let s = `<svg viewBox="-1 -1 ${W + 2} ${H + 2}" class="pdg">`;
  for (let o = 0; o < oct; o++) WK.forEach((p, i) => { s += `<rect x="${(o * 7 + i) * ww}" y="0" width="${ww}" height="${H}" class="w${cl(o * 12 + p)}"/>`; });
  for (let o = 0; o < oct; o++) BK.forEach(([p, i]) => { s += `<rect x="${(o * 7 + i) * ww + ww * 0.65}" y="0" width="${ww * 0.7}" height="${H * 0.6}" class="bk${cl(o * 12 + p)}"/>`; });
  return s + '</svg>';
}
// Accords distincts de la fiche, dans l'ordre d'apparition, transposés
function renderDiagrams(text, opts) {
  degRef = degRefOf((opts && opts.key) || parseChordPro(text).meta.key);
  try { return renderDiagrams0(text, opts); } finally { degRef = null; }
}
function renderDiagrams0(text, opts) {
  const { semis = 0, flats = false, inst = 'guitar' } = opts || {};
  const doc = parseChordPro(text), seen = new Map();
  for (const s of doc.sections) for (const l of s.lines) if (l.segs) for (const x of l.segs) if (x.chord) {
    const c = parseChord(x.chord); if (!c) continue;
    const tc = SHARP_EN[((c.root + semis) % 12 + 12) % 12] + c.rest + (c.bass != null ? '/' + SHARP_EN[((c.bass + semis) % 12 + 12) % 12] : '');
    const name = showChord(x.chord, semis, flats, true), deg = degRef && degOn() ? showChord(x.chord, semis, flats) : '';
    const label = deg ? deg + '\u0000' + name : name;
    if (!seen.has(label)) seen.set(label, tc);
  }
  if (!seen.size) return '<p class="empty-st">Aucun accord dans la fiche.</p>';
  const cells = [...seen].map(([label, tc]) => {
    let fig = '';
    if (inst === 'piano') fig = pianoSVG(tc);
    else { const v = guitarVoicing(tc); fig = v ? guitarSVG(v) : '<div class="nodg">?</div>'; }
    const [top, sub] = label.split('\u0000');
    return `<figure class="dg"><figcaption>${esc(top)}${sub ? `<small>${esc(sub)}</small>` : ''}</figcaption>${fig}</figure>`;
  });
  return `<div class="dgs ${inst}">${cells.join('')}</div>`;
}

// ---------- Affichage ----------
// Harmonie propre à un chant de set : créer (copie de l'originale), modifier, revenir à l'originale
function verAction(t, what) {
  const it = t.item ? items.get(t.item) : null, s = songs.get(t.id); if (!it || !s || !itemCanEdit(it)) return;
  if (what === 'new') {
    edit('item', it, { chordpro: s.chordpro || '' });
    toast('Harmonie copiée pour ce set : tes changements ne touchent pas le chant d\'origine.');
    return go('cpedit', { id: s.id, item: it.id, focus: true });
  }
  if (what === 'edit') return go('cpedit', { id: s.id, item: it.id });
  if (what === 'reset') ask('Revenir à l\'harmonie d\'origine ? Les changements faits pour ce set seront perdus.', () => { edit('item', it, { chordpro: '' }); render(); }, 'Revenir à l\'originale');
}
// Notation des accords : noms anglais, noms français ou degrés
function setNt(v) { if (v === 'deg') setPref('cpDeg', '1'); else { setPref('cpDeg', '0'); notation = v; setPref('notation', v); } }
// Paroles et accords d'un chant de set : sa propre harmonie si elle existe, sinon celle du chant
const ownCp = it => !!(it && clean(it.chordpro || ''));
const cpText = (song, it) => ownCp(it) ? it.chordpro : (song && song.chordpro) || '';
const itemCanEdit = it => !!it && canEdit((sets.get(it.setId) || {}).team);
// Instruments transpositeurs : les accords sont écrits pour l'instrument (sax, trompette…).
// Réglage propre à l'appareil, sans effet sur les partages, le PDF ni les autres musiciens.
const TRANSP = { bb: ['Si♭', 2, 'trompette, sax ténor ou soprano, clarinette'], eb: ['Mi♭', 9, 'sax alto ou baryton'], f: ['Fa', 7, 'cor'] };
const instTr = () => TRANSP[pref('transp', '')] || null;
const transpRole = () => user && members.some(m => m.user_id === user.id && (m.tags || []).some(r => /sax|trompette|clarinette|\bcor\b|bugle/i.test(r)));
function transpSheet(after) {
  const cur = pref('transp', '');
  const sh = sheet(`<p>Mon instrument</p><small>Les accords et la tonalité s'affichent tels que tu les lis sur ton instrument. Seulement sur cet appareil : les autres musiciens, les partages et le PDF restent en son réel.</small>
    <div class="tplist"><button type="button" data-tp="" class="${cur ? 'alt' : 'ok'}">Son réel (Ut)<small>piano, guitare, basse, voix, flûte…</small></button>${Object.entries(TRANSP).map(([k, v]) => `<button type="button" data-tp="${k}" class="${cur === k ? 'ok' : 'alt'}">Instrument en ${v[0]}<small>${v[2]}</small></button>`).join('')}</div><button class="cancel">Fermer</button>`);
  sh.addEventListener('click', e => { const b = e.target.closest('[data-tp]'); if (!b) return; setPref('transp', b.dataset.tp); haptic(); sh.remove(); toast(b.dataset.tp ? 'Accords écrits pour instrument en ' + TRANSP[b.dataset.tp][0] : 'Accords en son réel'); if (after) after(); });
}
const tpLabel = () => { const t = instTr(); return t ? '🎷 ' + t[0] : '🎷 Ut'; };
const tpShow = () => !!instTr() || transpRole();
function cpState(t) {
  const song = songs.get(t.id), it = t.item ? items.get(t.item) : null;
  const text = cpText(song, it);
  const doc = parseChordPro(text);
  const base = song.key || (doc.meta.key ? (() => { const k = parseChord(doc.meta.key.replace(/m$/, '')); return k ? ROOTS[k.root] + (/m$/.test(doc.meta.key) ? 'm' : '') : ''; })() : '');
  const target = it ? itemKey(it) || base : base;
  let auto = 0;
  if (base && target && keyIdx(base) != null && keyIdx(target) != null) auto = (keyIdx(target) - keyIdx(base) + 12) % 12;
  if (auto > 6) auto -= 12;
  const tr = auto + (t.tr || 0), capo = t.capo || 0;
  const minor = /m$/.test(base || target || '');
  const sounding = base ? ROOTS[((keyIdx(base) + tr) % 12 + 12) % 12] + (minor ? 'm' : '') : '';
  const shapes = base ? ROOTS[((keyIdx(base) + tr - capo) % 12 + 12) % 12] + (minor ? 'm' : '') : '';
  const ti = (instTr() || [])[1] || 0, written = ti && sounding ? ROOTS[(keyIdx(sounding) + ti) % 12] + (minor ? 'm' : '') : '';
  return { song, it, text, own: ownCp(it), base, tr, capo, sounding, shapes, ti, written, semis: tr - capo + ti, flats: useFlats(written || (capo ? shapes : sounding || base)) };
}
function renderChords(t) {
  const st = cpState(t), mode = pref('cpMode', 'lyrics');
  $('#cp-title').textContent = clean(st.song.title || '') || 'Chant';
  $('#cp-sub').textContent = [st.song.artist,
    st.sounding && 'Tonalité : ' + keyLabel(st.sounding) + (st.base && st.sounding !== st.base ? ' (orig. ' + keyLabel(st.base) + ')' : ''),
    st.capo && 'Capo ' + st.capo + (st.shapes ? ' : accords joués en ' + keyLabel(st.shapes) : ''),
    st.ti && '🎷 ' + instTr()[0] + (st.written ? ' : écrit en ' + keyLabel(st.written) : ''),
    st.song.bpm && st.song.bpm + ' BPM'].filter(Boolean).join(' · ');
  $('#cp-tr').textContent = (st.tr > 0 ? '+' : '') + st.tr;
  $('#cp-capo').textContent = st.capo;
  $('#cp-tp').classList.toggle('hidden', !tpShow()); $('#cp-tp').textContent = tpLabel();
  { const more = pref('cpTools', '0') === '1'; $('#chords').classList.toggle('cpx', more); $('#cp-aa').setAttribute('aria-expanded', more); $('#cp-aa').classList.toggle('on', more); $('#cp-aa').classList.toggle('dot', !more && !!st.capo); }
  document.querySelectorAll('[data-cpmode]').forEach(b => b.classList.toggle('on', b.dataset.cpmode === mode));
  document.querySelectorAll('#chords [data-nt]').forEach(b => b.classList.toggle('on', degOn() ? b.dataset.nt === 'deg' : b.dataset.nt === notation));
  $('#cp-out').style.setProperty('--cpfs', pref('cpSize', '17') + 'px');
  const mayEdit = st.it ? itemCanEdit(st.it) || canEdit(st.song.team) : canEdit(st.song.team);
  $('#cp-editbtn').classList.toggle('hidden', !mayEdit);
  // bandeau « harmonie du set » quand on vient d'un chant de set
  $('#cp-ver').classList.toggle('hidden', !st.it);
  if (st.it) {
    const setName = clean((sets.get(st.it.setId) || {}).name || '') || 'ce set';
    $('#cp-ver').classList.toggle('own', st.own);
    html($('#cp-ver'), st.own
      ? `<span><b>Harmonie propre à ce set</b><small>${esc(setName)} · le chant d'origine n'est pas modifié</small></span>${itemCanEdit(st.it) ? '<button type="button" data-ver="edit">Modifier</button><button type="button" data-ver="reset">Revenir à l\'originale</button>' : ''}`
      : `<span><b>Harmonie du chant</b><small>la même dans tous les sets</small></span>${itemCanEdit(st.it) ? '<button type="button" data-ver="new">Changer pour ce set</button>' : ''}`);
  }
  const cpTarget = st.own ? 'item' : 'song';
  const missing = mode === 'grid' && (cpTarget === 'item' ? itemCanEdit(st.it) : canEdit(st.song.team)) && parseChordPro(st.text).sections.some(x => !x.lines.some(l => l.type === 'grid') && autoRows(x).length && x.at >= 0);
  $('#cp-bars').classList.toggle('hidden', !missing);
  const inst = pref('dgInst', 'guitar');
  document.querySelectorAll('#chords [data-inst]').forEach(b => b.classList.toggle('on', b.dataset.inst === inst));
  $('#cp-inst').classList.toggle('hidden', mode !== 'diag');
  html($('#cp-out'), mode === 'diag' ? renderDiagrams(st.text, { semis: st.semis, flats: st.flats, inst, key: st.base }) : renderChordPro(st.text, { semis: st.semis, flats: st.flats, mode, key: st.base }));
}
$('#chords').addEventListener('click', e => {
  const b = e.target.closest('button'); const t = topNav(); if (!b || !t || t.v !== 'chords') return;
  if (b.dataset.cpmode) setPref('cpMode', b.dataset.cpmode);
  else if (b.dataset.inst) setPref('dgInst', b.dataset.inst);
  else if (b.id === 'cp-tp') { transpSheet(() => renderChords(topNav())); return; }
  else if (b.id === 'cp-aa') setPref('cpTools', pref('cpTools', '0') === '1' ? '0' : '1');
  else if (b.dataset.tr) t.tr = (t.tr || 0) + +b.dataset.tr;
  else if (b.dataset.capo) t.capo = Math.max(0, Math.min(11, (t.capo || 0) + +b.dataset.capo));
  else if (b.dataset.nt) setNt(b.dataset.nt);
  else if (b.dataset.fs) setPref('cpSize', String(Math.max(12, Math.min(34, +pref('cpSize', '17') + 2 * b.dataset.fs))));
  else if (b.dataset.ver) return verAction(t, b.dataset.ver);
  else if (b.id === 'cp-editbtn') {
    const it = t.item ? items.get(t.item) : null, s = songs.get(t.id);
    if (!it) return go('cpedit', { id: t.id });
    if (ownCp(it)) return go('cpedit', { id: t.id, item: it.id });
    if (!canEdit(s.team)) return verAction(t, 'new');
    if (!itemCanEdit(it)) return go('cpedit', { id: t.id });
    const sh = sheet('<p>Que veux-tu modifier ?</p><button class="ok forset">Seulement pour ce set</button><small>Une copie de l\'harmonie est faite pour ce set : le chant d\'origine ne change pas.</small><button class="alt forsong">Le chant d\'origine (tous les sets)</button><button class="cancel">Annuler</button>');
    sh.querySelector('.forset').onclick = () => { sh.remove(); verAction(t, 'new'); };
    sh.querySelector('.forsong').onclick = () => { sh.remove(); go('cpedit', { id: t.id }); };
    return;
  }
  else if (b.id === 'cp-bars') {
    const s = songs.get(t.id), it = t.item ? items.get(t.item) : null, own = ownCp(it);
    const nt = addGrids(own ? it.chordpro : s.chordpro || '', s.sig); if (!nt) return;
    if (own) edit('item', it, { chordpro: nt }); else edit('song', s, { chordpro: nt });
    toast('Mesures ajoutées : corrige-les dans l\'éditeur (un point = un temps de plus).');
    return go('cpedit', own ? { id: t.id, item: it.id } : { id: t.id });
  }
  else return;
  render();
});

// ---------- Éditeur ----------
const SEC_INS = [['I', 'Intro', null], ['C', 'Couplet', 'verse'], ['PR', 'Pré-refrain', null], ['R', 'Refrain', 'chorus'], ['P', 'Pont', 'bridge'], ['Inst', 'Instrumental', null], ['Tag', 'Tag', null], ['Fin', 'Fin', null]];
function renderCpEdit(t) {
  const s = songs.get(t.id), it = t.item ? items.get(t.item) : null;
  if (it ? !itemCanEdit(it) : !canEdit(s.team)) { nav.pop(); return render(); }
  const text = it ? it.chordpro || '' : s.chordpro || '';
  setV('#cp-text', text);
  $('#cpe-for').classList.toggle('hidden', !it);
  if (it) $('#cpe-for').textContent = 'Harmonie pour « ' + (clean((sets.get(it.setId) || {}).name || '') || 'ce set') + ' » uniquement — le chant d\'origine ne change pas';
  const prev = t.prev === true;
  document.querySelectorAll('[data-cpe]').forEach(b => b.classList.toggle('on', (b.dataset.cpe === 'prev') === prev));
  $('#cp-text').classList.toggle('hidden', prev);
  $('#cp-prev').classList.toggle('hidden', !prev);
  $('.cpkeys').classList.toggle('hidden', prev);
  if (prev) { $('#cp-prev').style.setProperty('--cpfs', pref('cpSize', '17') + 'px'); html($('#cp-prev'), renderChordPro(text, { key: s.key, mode: pref('cpMode', 'lyrics'), flats: useFlats(s.key) })); }
  html($('#cpe-secs'), SEC_INS.map(([c, name]) => `<button class="sb" data-sec="${c}" style="--c:${secColor(c)}" type="button">${name}</button>`).join(''));
  // Accords de la tonalité du chant (degrés I à VI), plus des crochets vides
  const k = s.key, i0 = keyIdx(k), minor = /m$/.test(k || '');
  const degs = i0 == null ? [] : minor ? [[0, 'm'], [3, ''], [5, 'm'], [7, 'm'], [8, ''], [10, ''], [7, '']] : [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm'], [7, '7']];
  const N = NAMES.en[useFlats(k) ? 'f' : 's'].map(x => x.replace('♯', '#').replace('♭', 'b'));
  const chords = [...new Set(degs.map(([d, q]) => N[(i0 + d) % 12] + q))];
  html($('#cpe-chords'), '<button class="chb" data-ins="[]" type="button">[ ]</button><button class="chb" data-ins=" | " type="button">|</button><button class="chb" data-ins=" ." type="button">·</button><button class="chb" data-grid="1" type="button">Grille</button>' + chords.map(c => `<button class="chb" data-ins="[${c}]" type="button">${esc(showChord(c, 0, useFlats(k), true))}</button>`).join(''));
  if (t.focus) { t.focus = false; setTimeout(() => $('#cp-text').focus(), 60); }
}
$('#cp-text').addEventListener('input', () => {
  const t = topNav(); if (!t || t.v !== 'cpedit') return;
  const it = t.item ? items.get(t.item) : null, s = songs.get(t.id);
  if (it) edit('item', it, { chordpro: $('#cp-text').value }); else if (s) edit('song', s, { chordpro: $('#cp-text').value });
});
function insertCp(txt, caretBack = 0) {
  const ta = $('#cp-text'), a = ta.selectionStart || 0, b = ta.selectionEnd || 0;
  ta.focus();
  ta.setRangeText(txt, a, b, 'end');
  if (caretBack) ta.selectionStart = ta.selectionEnd = ta.selectionStart - caretBack;
  ta.dispatchEvent(new Event('input'));
}
$('.cpkeys').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); }); // le clavier reste ouvert
$('.cpkeys').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ins) { insertCp(b.dataset.ins, b.dataset.ins === '[]' ? 1 : 0); return; }
  if (b.dataset.grid) { const ta = $('#cp-text'), before = ta.value.slice(0, ta.selectionStart || 0); insertCp(`${before && !before.endsWith('\n') ? '\n' : ''}{start_of_grid}\n|  |\n{end_of_grid}\n`, '  |\n{end_of_grid}\n'.length - 1); return; }
  const sec = SEC_INS.find(x => x[0] === b.dataset.sec); if (!sec) return;
  const ta = $('#cp-text'), before = ta.value.slice(0, ta.selectionStart || 0);
  const nl = before && !before.endsWith('\n') ? '\n' : '';
  const [code, name, env] = sec;
  let label = name;
  if (code === 'C') label = 'Couplet ' + ((ta.value.match(/\{(start_of_verse|sov)\b/gi) || []).length + 1);
  if (env) insertCp(`${nl}{start_of_${env}: ${label}}\n\n{end_of_${env}}\n`, `\n{end_of_${env}}\n`.length);
  else insertCp(`${nl}{c: ${label}}\n`);
});
$('#cpedit').addEventListener('click', e => {
  const b = e.target.closest('[data-cpe]'); const t = topNav(); if (!b || !t) return;
  t.prev = b.dataset.cpe === 'prev'; render();
});


// ---------- Paroles et accords en mode scène ----------
// Bouton « Accords » : la grille (ou les paroles) du chant affiché, dans la tonalité du jour,
// avec taille réglable et défilement automatique.
let stageAuto = false, stageRaf = 0, stageLast = 0;
function drawStageCp(set, it, song) {
  const text = cpText(song, it), has = !!(song && clean(text));
  const on = has && pref('stageCp', '1') === '1';
  $('#st-cpbtn').classList.toggle('hidden', !has);
  $('#st-cpbtn').classList.toggle('on', on);
  $('#st-cptools').classList.toggle('hidden', !on);
  $('#stage').classList.toggle('withcp', on);
  $('#st-cp').classList.toggle('hidden', !on);
  if (!on) { stageScroll(false); html($('#st-cp'), ''); return; }
  const mode = pref('stageCpMode', 'lyrics');
  document.querySelectorAll('[data-scm]').forEach(b => b.classList.toggle('on', b.dataset.scm === mode));
  $('#st-cp').style.setProperty('--cpfs', pref('stageCpSize', '22') + 'px');
  $('#st-speed').textContent = pref('stageSpeed', '3');
  stAutoUI();
  const st = cpState({ id: song.id, item: it.id });
  const inst = pref('dgInst', 'guitar');
  document.querySelectorAll('#st-cptools [data-nt]').forEach(b => b.classList.toggle('on', degOn() ? b.dataset.nt === 'deg' : b.dataset.nt === notation));
  document.querySelectorAll('#st-cptools [data-inst]').forEach(b => b.classList.toggle('on', b.dataset.inst === inst));
  $('#st-inst').classList.toggle('hidden', mode !== 'diag');
  $('#st-tp').classList.toggle('hidden', !tpShow()); $('#st-tp').textContent = tpLabel();
  html($('#st-cp'), mode === 'diag' ? renderDiagrams(text, { semis: st.semis, flats: st.flats, inst, key: st.base }) : renderChordPro(text, { semis: st.semis, flats: st.flats, mode, key: st.base }));
}
// Outils : une ligne ; taille, notation et instrument derrière « Aa » (téléphone). La vitesse
// apparaît pendant le défilement.
function stAutoUI() {
  const b = $('#st-auto'), box = $('#st-cptools'), more = pref('stTools', '0') === '1'; b.classList.toggle('on', stageAuto); b.textContent = stageAuto ? '❚❚ Pause' : '⇣ Défiler';
  box.classList.toggle('run', stageAuto); box.classList.toggle('more', more); $('#st-aa').classList.toggle('on', more); $('#st-aa').setAttribute('aria-expanded', more);
}
// Défilement automatique (vitesse 1 à 10)
function stageScroll(on) {
  stageAuto = on; cancelAnimationFrame(stageRaf);
  stAutoUI();
  if (!on) return;
  const m = document.querySelector('.stmain');
  stageLast = performance.now();
  let pos = m.scrollTop; // position exacte (le navigateur arrondit les petits pas à 0)
  const step = now => {
    if (!stageAuto) return;
    const dt = Math.min(0.1, (now - stageLast) / 1000); stageLast = now;
    if (Math.abs(m.scrollTop - pos) > 3) pos = m.scrollTop; // défilé à la main entre-temps
    pos += dt * (+pref('stageSpeed', '3')) * 9;
    m.scrollTop = pos;
    if (m.scrollTop + m.clientHeight >= m.scrollHeight - 2) { stageScroll(false); return; }
    stageRaf = requestAnimationFrame(step);
  };
  stageRaf = requestAnimationFrame(step);
}
$('#st-cpbtn').onclick = () => { setPref('stageCp', pref('stageCp', '1') === '1' ? '0' : '1'); render(); };
$('#st-auto').onclick = () => stageScroll(!stageAuto);
$('#st-cptools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'st-tp') { transpSheet(render); return; }
  if (b.id === 'st-aa') { setPref('stTools', pref('stTools', '0') === '1' ? '0' : '1'); stAutoUI(); return; }
  if (b.dataset.scm) setPref('stageCpMode', b.dataset.scm);
  else if (b.dataset.inst) setPref('dgInst', b.dataset.inst);
  else if (b.dataset.nt) setNt(b.dataset.nt);
  else if (b.dataset.sfs) setPref('stageCpSize', String(Math.max(14, Math.min(40, +pref('stageCpSize', '22') + 2 * b.dataset.sfs))));
  else if (b.dataset.ssp) setPref('stageSpeed', String(Math.max(1, Math.min(10, +pref('stageSpeed', '3') + +b.dataset.ssp))));
  else return;
  render();
});
// Toucher le texte met le défilement en pause ; changer de chant ou quitter l'arrête
document.querySelector('.stmain').addEventListener('touchstart', () => { if (stageAuto) stageScroll(false); }, { passive: true });


// ---------- Raccourcis pour enregistrer ----------
// Une note vocale en un geste : raccourci sur l'icône de l'app (appui long, Android), lien …#rec,
// appui long sur « + », ou au clavier ⌘/Ctrl + Maj + E. Dans une note ouverte, le même raccourci
// lance ou arrête l'enregistrement.
function quickVoiceNote() {
  if (!$('#editor').classList.contains('hidden')) { $('#mic').click(); return; }
  if (rec) { stopRec(); return; }
  return quickRec();
}
// ---------- Enregistrements sauvages ----------
// Lancés par un raccourci, ils s'enregistrent sans quitter l'écran et sont rangés ici (onglet Notes,
// en haut). De là, on les écoute, on les lie à un chant (ils rejoignent ses enregistrements) ou on
// les transforme en note.
const INBOX = () => 'inbox-' + (user ? user.id : 'local');
const inboxRecs = () => recsOf(INBOX()).slice().reverse();
function quickRec() {
  const d = new Date();
  const title = 'Enregistrement sauvage – ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  startRec({ title, onDone: (id, dur, t) => {
    newRec(INBOX(), null, '', '')(id, dur, t);
    toast('Rangé dans « Enregistrements sauvages » (icône en haut de l\'écran)'); wildBadge();
    if (tab === 'notes' && !nav.length && $('#editor').classList.contains('hidden')) renderTab();
    if (document.querySelector('.sheet .inbox')) drawInbox();
  } });
  haptic();
}
// Bouton « Enregistrements sauvages » en haut de chaque page, avec le nombre à ranger
function wildBadge() {
  const n = inboxRecs().length;
  document.querySelectorAll('.wbadge').forEach(i => { i.textContent = n > 99 ? '99+' : n || ''; i.classList.toggle('hidden', !n); });
}
document.addEventListener('click', e => { if (e.target.closest('[data-wild]')) { haptic(); inboxSheet(); } });
function inboxSheet() {
  const sh = sheet('<p>Enregistrements sauvages</p><small>Écoute-les, puis lie-les à un chant ou transforme-les en note.</small><div class="recs inbox"></div><button class="alt inrec">● Nouvel enregistrement sauvage</button><button class="cancel">Fermer</button>');
  sh.querySelector('.inrec').onclick = () => { if (rec) stopRec(); else quickRec(); };
  drawInbox();
}
function drawInbox() {
  wildBadge();
  const box = document.querySelector('.sheet .inbox'); if (!box) return;
  const list = inboxRecs();
  if (!list.length) { box.innerHTML = '<p class="empty-st">Plus rien ici 👍</p>'; return; }
  box.innerHTML = '';
  // seuls les premiers sons sont préchargés ; les autres se chargent quand on les écoute
  list.forEach((r, k) => {
    const c = chip(r.id, r.d || 0, r.title); if (k < 6) loadAudio(r.id);
    const w = document.createElement('div'); w.className = 'inbitem'; w.append(c);
    w.insertAdjacentHTML('beforeend', `<div class="inbact"><button type="button" data-ib="song" data-id="${esc(r.id)}">♪ Lier à un chant</button><button type="button" data-ib="set" data-id="${esc(r.id)}">🎵 Dans un set</button><button type="button" data-ib="note" data-id="${esc(r.id)}">📝 En note</button><button type="button" class="ibdel" data-ib="del" data-id="${esc(r.id)}" aria-label="Supprimer">🗑</button></div>`);
    box.append(w);
  });
  const sub = document.querySelector('.sheet .inbox') && document.querySelector('.sheet .inbox').previousElementSibling;
  if (sub && sub.tagName === 'SMALL') sub.textContent = list.length + ' à ranger : écoute-les, puis lie-les à un chant ou transforme-les en note.';
}
document.addEventListener('click', e => {
  const b = e.target.closest('.inbox [data-ib]'); if (!b) return;
  const r = recDocs.get(b.dataset.id); if (!r) return;
  if (b.dataset.ib === 'del') { inboxDelete(r, b.closest('.inbitem')); return; }
  if (b.dataset.ib === 'song') inboxToSong(r); else if (b.dataset.ib === 'set') inboxToSetItem(r); else inboxToNote(r);
});
// Suppression en un toucher : l'élément se replie, puis la liste et le compteur se mettent à jour
function inboxDelete(r, w) {
  if (playing && playing.chip && playing.chip.dataset.id === r.id) stopPlay();
  haptic();
  const done = () => { remove('rec', r); drawInbox(); if (tab === 'notes' && !nav.length) renderTab(); toast('Supprimé (gardé 20 jours dans la corbeille)'); };
  if (!w || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  w.style.height = w.offsetHeight + 'px'; void w.offsetHeight;
  w.classList.add('gone'); setTimeout(done, 230);
}
// Mettre dans un chant d'un set : choix du set (les prochains d'abord), puis du chant, puis de ce
// qu'est l'enregistrement (chant complet, partie, voix) — comme en mode répétition
function inboxToSetItem(r) {
  const today = todayISO();
  const all = [...sets.values()].filter(s => !s.template && !s.deleted && (!s.team || teamOf(s.team)) && itemsOf(s.id).length);
  const up = all.filter(s => (s.date || '') >= today).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const past = all.filter(s => (s.date || '') < today).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const sh = sheet('<p>Mettre dans un chant d\'un set</p><input class="fld ibq" placeholder="Chercher un set…" autocomplete="off" enterkeyhint="search"><div class="ibres"></div><button class="cancel">Annuler</button>');
  const q = sh.querySelector('.ibq');
  const label = s => { const d = dParse(s.date); return (d ? d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' : '') + itemsOf(s.id).length + ' chants' + (s.team ? ' · ' + spaceName(s.team) : ''); };
  let pickedSet = null;
  const draw = () => {
    if (pickedSet) {
      const its = itemsOf(pickedSet.id);
      sh.querySelector('p').textContent = clean(pickedSet.name || '') || 'Set';
      q.classList.add('hidden');
      html(sh.querySelector('.ibres'), '<button type="button" class="ibback">‹ Autres sets</button>' + its.map((it, i) => `<button type="button" data-it="${esc(it.id)}"><b>${i + 1}. ${esc(itemTitle(it))}</b><small>${esc([itemKey(it) && keyLabel(itemKey(it)), recsOf(it.id).length ? recsOf(it.id).length + ' enregistrement(s)' : ''].filter(Boolean).join(' · '))}</small></button>`).join(''));
      return;
    }
    sh.querySelector('p').textContent = 'Mettre dans un chant d\'un set'; q.classList.remove('hidden');
    const f = fold(q.value.trim()), m = s => !f || fold(s.name || '').includes(f);
    const a = up.filter(m), b = past.filter(m).slice(0, 25);
    html(sh.querySelector('.ibres'), (a.length ? '<small class="ibh">À venir</small>' + a.map(s => `<button type="button" data-set="${esc(s.id)}"><b>${esc(clean(s.name || '') || 'Set sans nom')}</b><small>${esc(label(s))}</small></button>`).join('') : '')
      + (b.length ? '<small class="ibh">Passés</small>' + b.map(s => `<button type="button" data-set="${esc(s.id)}"><b>${esc(clean(s.name || '') || 'Set sans nom')}</b><small>${esc(label(s))}</small></button>`).join('') : '')
      || '<p class="empty-st">Aucun set avec des chants.</p>');
  };
  q.addEventListener('input', draw); draw();
  sh.querySelector('.ibres').addEventListener('click', e => {
    if (e.target.closest('.ibback')) { pickedSet = null; draw(); return; }
    const sb2 = e.target.closest('[data-set]'); if (sb2) { pickedSet = sets.get(sb2.dataset.set); draw(); return; }
    const ib = e.target.closest('[data-it]'); if (!ib) return;
    const it = items.get(ib.dataset.it); if (!it) return;
    partSheet(itemSt(it), 'Cet enregistrement est…', (p, v) => {
      if (playing && playing.chip && playing.chip.dataset.id === r.id) stopPlay();
      if (it.team && r.team !== it.team) r.team = it.team; // il rejoint l'espace du set
      const f = { parentId: it.id, title: withVoice(withPart(itemRecTitles({ set: pickedSet, it })[0], p), v), part: p || null };
      if (v) f.voice = v;
      edit('rec', r, f);
      sh.remove(); drawInbox(); refreshUI(true); haptic();
      toast('Ajouté à « ' + itemTitle(it) + ' » (' + (clean(pickedSet.name || '') || 'set') + ')' + (p ? ' · ' + p : ''));
    });
  });
}
// Lier à un chant : l'enregistrement rejoint les enregistrements de la fiche
function inboxToSong(r) {
  const sh = sheet('<p>Lier à un chant</p><input class="fld ibq" placeholder="Chercher un chant (titre, paroles…)" autocomplete="off" enterkeyhint="search"><div class="ibres"></div><button class="cancel">Annuler</button>');
  const q = sh.querySelector('.ibq'); warmLyrics();
  const draw = () => {
    // même recherche que partout : titre d'abord, puis artiste/thème, puis paroles ; mon espace en premier
    const f = fold(q.value.trim());
    const rk = new Map(), res = songsAZ().filter(s => { if ((s.team && !teamOf(s.team)) || !clean(s.title || '')) return false; const m = songMatch(s, f); if (m === null) return false; rk.set(s.id, searchRank(s, f, m)); return true; });
    res.sort((a, b) => ((a.team || null) === (space || null) ? 0 : 1) - ((b.team || null) === (space || null) ? 0 : 1) || rk.get(a.id) - rk.get(b.id)); // à égalité : ordre des titres
    html(sh.querySelector('.ibres'), (res.slice(0, 60).map(s => `<button type="button" data-s="${esc(s.id)}"><b>${esc(clean(s.title || ''))}</b><small>${esc([s.key && keyLabel(s.key), s.artist, s.team ? spaceName(s.team) : 'Mon espace'].filter(Boolean).join(' · '))}</small></button>`).join('') || '<p class="empty-st">Aucun chant trouvé.</p>')
      + (res.length > 60 ? `<p class="empty-st pmore">+ ${res.length - 60} autres : tape quelques lettres du titre.</p>` : ''));
  };
  q.addEventListener('input', draw); draw(); setTimeout(() => q.focus(), 100);
  sh.querySelector('.ibres').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const s = songs.get(b.dataset.s); if (!s) return;
    // comme partout : on précise ce qu'est l'enregistrement (chant complet, partie, voix)
    partSheet(s.struct, 'Cet enregistrement est…', (p, v) => {
      if (playing && playing.chip && playing.chip.dataset.id === r.id) stopPlay();
      if (s.team && r.team !== s.team) r.team = s.team; // l'enregistrement passe dans l'espace du chant
      const base = clean(s.title || '') + (s.key ? ' – ' + keyLabel(s.key) : '') + ' – ' + (r.title || '').replace(/^Enregistrement (rapide|sauvage) – /, '');
      const f = { parentId: s.id, title: withVoice(withPart(base, p), v), part: p || null };
      if (v) f.voice = v;
      edit('rec', r, f);
      sh.remove(); drawInbox(); refreshUI(true); haptic();
      toast('Ajouté aux enregistrements de « ' + clean(s.title || '') + ' »' + (p ? ' · ' + p : ''));
    });
  });
}
// Transformer en note : une nouvelle note contient l'enregistrement (son propre fichier)
async function inboxToNote(r) {
  const a = await getAudio(r.id);
  if (!a || !a.blob) { toast('Le son n\'est pas encore sur cet appareil : écoute-le une fois, puis réessaie.'); return; }
  const id = uid(); await putAudio({ id, blob: a.blob, d: a.d || r.d || 0 });
  const t = (r.title || 'Enregistrement').replace(/^Enregistrement (rapide|sauvage) – /, 'Note vocale – ');
  const n = { id: uid(), title: t, html: `<div class="rec" contenteditable="false" data-id="${id}" data-d="${(r.d || 0).toFixed(1)}" data-title="${esc(t)}"></div><div><br></div>`, text: '', recs: 1, edited: Date.now(), team: null, _ts: {}, ver: 0, dirty: true, seq: 1 };
  n._ts = { title: Date.now(), html: Date.now(), recs: Date.now(), edited: Date.now() };
  await put('notes', n); remove('rec', r);
  pushSoon(300); haptic();
  document.querySelectorAll('.sheet:not(.floatmini)').forEach(x => x.remove());
  tab = 'notes'; setPref('tab', tab); nav = []; openNote(n);
  toast('Note créée : ajoute du texte si tu veux.');
}
// appui long sur « + » (une demi-seconde)
{
  let t = 0, long = false;
  $('#new').addEventListener('pointerdown', () => { long = false; clearTimeout(t); t = setTimeout(() => { long = true; try { navigator.vibrate && navigator.vibrate(25); } catch (e) {} quickVoiceNote(); }, 500); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('#new').addEventListener(ev, () => clearTimeout(t));
  $('#new').addEventListener('click', e => { if (long) { e.stopImmediatePropagation(); e.preventDefault(); long = false; } }, true);
  $('#new').addEventListener('contextmenu', e => e.preventDefault());
}
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.code === 'KeyE' || e.key.toLowerCase() === 'e')) { e.preventDefault(); quickVoiceNote(); }
});

// =====================================================================
// =====================  Réglages : sous-pages  ======================
// =====================================================================
// ---------- Affichage : thème, taille du texte, écran allumé ----------
// Thème forcé : on bascule les règles « mode sombre » de la feuille de style (clair = jamais,
// sombre = toujours, auto = selon le téléphone), sans dupliquer le CSS.
let darkRules = null;
function applyTheme(first) {
  const t = pref('theme', '');
  if (t && !darkRules) { darkRules = []; for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } for (const r of rules || []) if (r.media && /prefers-color-scheme:\s*dark/.test(r.media.mediaText)) darkRules.push([r, r.media.mediaText]); } }
  for (const [r, orig] of darkRules || []) { try { r.media.mediaText = t === 'dark' ? 'all' : t === 'light' ? 'not all' : orig; } catch (e) {} }
  document.documentElement.style.colorScheme = t || '';
  if (!first) { barColor = ''; syncBarColor(); }
}
function applyTextSize() { const z = +pref('textSize', '1'); document.body.style.zoom = z === 1 ? '' : String(z); narrow(); }
// Écran étroit, ou texte agrandi sur un téléphone : les rangées de boutons se resserrent au lieu de déborder
function narrow() { const w = innerWidth / (+pref('textSize', '1') || 1), c = document.body.classList; c.toggle('serre', w < 381); c.toggle('etroit', w < 345); }
addEventListener('resize', narrow);
// Écran allumé : « scène » (par défaut) | « travail » (répétition et notes aussi) | « toujours »
function awakeWanted() {
  if (rec) return true; // pendant un enregistrement, l'écran ne se met pas en veille
  const m = pref('awake', 'stage'), v = curView();
  if (m === 'always') return true;
  if (m === 'work') return v === 'stage' || v === 'editor' || !!document.querySelector('.sheet .rhplayer');
  return v === 'stage';
}
setInterval(() => { if (document.hidden) return; const w = awakeWanted(); if (w !== !!wakeLock) keepAwake(w); }, 2000);
function displaySheet() {
  const sh = sheet(`<p>Affichage</p><small>Thème</small><div class="seg dth"><button data-th="">Auto</button><button data-th="light">Clair</button><button data-th="dark">Sombre</button></div><small class="rqh">Auto suit le réglage du téléphone.</small>
    <small>Thème de Noël</small><div class="seg dxm"><button data-xm="auto">En saison</button><button data-xm="off">Jamais</button></div>
    <small class="rqh">Du 1er décembre au 6 janvier : blanc, or et vert sapin, avec l'étoile de Bethléem.</small>
    <small>Verset du jour (onglet Sets)</small><div class="seg dvs"><button data-vs="1">Afficher</button><button data-vs="0">Masquer</button></div>
    <small>Taille du texte</small><div class="seg dts">${[[0.9, 'Petite'], [1, 'Normale'], [1.12, 'Grande'], [1.25, 'Maxi']].map(([v, l]) => `<button data-ts="${v}">${l}</button>`).join('')}</div>
    <small>Garder l'écran allumé</small><div class="seg daw"><button data-aw="stage">Scène</button><button data-aw="work">Scène et travail</button><button data-aw="always">Toujours</button></div><small class="rqh">Scène : en mode scène seulement. Travail : aussi en répétition et dans les notes.</small>
    <button type="button" class="alt dtp"><span>🎷 Mon instrument : <b></b></span><small>Sax, trompette, clarinette : accords écrits pour ton instrument</small></button><button class="cancel">OK</button>`);
  const markT = () => { sh.querySelector('.dtp b').textContent = instTr() ? 'en ' + instTr()[0] : 'son réel (Ut)'; };
  markT(); sh.querySelector('.dtp').onclick = () => transpSheet(markT);
  const mark = () => { sh.querySelectorAll('[data-th]').forEach(b => b.classList.toggle('on', b.dataset.th === pref('theme', ''))); sh.querySelectorAll('[data-ts]').forEach(b => b.classList.toggle('on', +b.dataset.ts === +pref('textSize', '1'))); sh.querySelectorAll('[data-aw]').forEach(b => b.classList.toggle('on', b.dataset.aw === pref('awake', 'stage'))); };
  mark();
  const markX = () => sh.querySelectorAll('[data-xm]').forEach(b => b.classList.toggle('on', b.dataset.xm === pref('xmas', 'auto')));
  markX();
  const markV = () => sh.querySelectorAll('[data-vs]').forEach(b => b.classList.toggle('on', b.dataset.vs === pref('verse', '1')));
  markV();
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.xm != null) { setPref('xmas', b.dataset.xm); applySeason(); markX(); haptic(); return; }
    if (b.dataset.vs != null) { setPref('verse', b.dataset.vs); setPref('verseHide', ''); markV(); haptic(); if (!nav.length && tab === 'sets') renderTab(); return; }
    if (b.dataset.th != null) { setPref('theme', b.dataset.th); applyTheme(); }
    else if (b.dataset.ts) { setPref('textSize', b.dataset.ts); applyTextSize(); }
    else if (b.dataset.aw) setPref('awake', b.dataset.aw);
    else return;
    haptic(); mark();
  });
}
// ---------- Données : sauvegarde, import, place sur l'appareil ----------
async function audioUsage() {
  let n = 0, bytes = 0, up = 0, upBytes = 0;
  for (const a of await all('audio')) { const sz = (a.blob && a.blob.size) || 0; n++; bytes += sz; if (a.up) { up++; upBytes += sz; } }
  return { n, bytes, up, upBytes };
}
const moFmt = b => (b / 1048576).toFixed(1).replace('.', ',') + ' Mo';
async function dataSheet() {
  const sh = sheet(`<p>Données et sauvegarde</p><small>Sauvegarde</small><button class="alt dexp">Télécharger une sauvegarde (chants, sets, notes)</button><button class="alt dimp">Restaurer depuis une sauvegarde…</button><input type="file" class="dfile" accept=".json,application/json" hidden><small class="rqh">La sauvegarde est un fichier que tu gardes où tu veux (Fichiers, Drive…). Elle contient le texte, les structures, les accords et la liste des enregistrements, mais pas le son lui-même (il reste dans le cloud).</small>
    <small>Synchronisation des audios</small><div class="dsync"><em>Calcul…</em></div><button class="alt dsyncgo">Synchroniser les audios maintenant</button>
    <small>Place sur cet appareil</small><div class="dusage"><em>Calcul…</em></div><div class="dmix hidden"><div class="mixq"></div><label class="rhauto"><input type="checkbox" class="mixdev"> Garder mes nouveaux audios seulement sur cet appareil</label><button type="button" class="alt mixopen">📱 Anciens audios : libérer le cloud…</button></div><button class="alt dfree">Libérer la place (garder dans le cloud)</button><small class="rqh">Efface de ce téléphone les audios déjà envoyés dans le cloud. Ils se retéléchargent quand tu les écoutes.</small>
    <small>Vidéos (seulement sur cet appareil)</small><div class="dvid"><em>Calcul…</em></div><button class="alt dvall">Voir mes vidéos</button><button class="alt dvclean">Effacer les vidéos de plus de 30 jours</button><small class="rqh">Les vidéos ne vont pas dans le cloud : une fois effacées, elles sont perdues. Enregistre d'abord dans Photos celles que tu veux garder (ouvre la vidéo › Partager).</small>
    <button class="alt dtrash">Corbeille</button><button class="cancel">OK</button>`);
  const drawU = async () => { const u = await audioUsage(); let est = null; try { est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) {} html(sh.querySelector('.dusage'), `<b>${u.n}</b> audio${u.n > 1 ? 's' : ''} · <b>${moFmt(u.bytes)}</b> sur l'appareil, dont ${moFmt(u.upBytes)} déjà dans le cloud${est && est.usage ? ` · l'app occupe ${moFmt(est.usage)} au total` : ''}`); sh.querySelector('.dfree').disabled = !u.up || !user; };
  drawU();
  const drawV = async () => { const v = await vidUsage(); html(sh.querySelector('.dvid'), v.n ? `<b>${v.n}</b> vidéo${v.n > 1 ? 's' : ''} · <b>${moFmt(v.b)}</b>` : 'Aucune vidéo sur cet appareil'); sh.querySelector('.dvclean').disabled = !v.n; };
  drawV();
  if (mixOn()) {
    const bx = sh.querySelector('.dmix'), cb = bx.querySelector('.mixdev'); bx.classList.remove('hidden'); quotaBar(bx.querySelector('.mixq')); cb.checked = pref('audDevOnly', '0') === '1';
    cb.onchange = async () => { if (cb.checked && !(await durable())) { cb.checked = false; toast('Ajoute d\'abord l\'app à l\'écran d\'accueil : sinon le navigateur peut effacer les audios.'); return; } setPref('audDevOnly', cb.checked ? '1' : '0'); toast(cb.checked ? 'Nouveaux audios : sur cet appareil, sans copie de secours' : 'Nouveaux audios : dans le cloud'); };
    bx.querySelector('.mixopen').onclick = () => { sh.remove(); mixSheet(); };
  }
  sh.querySelector('.dvall').onclick = () => { sh.remove(); myVidsSheet(); };
  sh.querySelector('.dvclean').onclick = () => ask('Effacer de cet appareil les vidéos de plus de 30 jours ? Elles ne sont pas dans le cloud : elles seront perdues.', async () => { const n = await vidClean(30); toast(n ? n + ' vidéo' + (n > 1 ? 's' : '') + ' effacée' + (n > 1 ? 's' : '') : 'Aucune vidéo de plus de 30 jours'); drawV(); drawU(); }, 'Effacer');
  const drawS = async () => {
    if (!user) { html(sh.querySelector('.dsync'), '<em>Connecte-toi pour retrouver tes audios sur tous tes appareils.</em>'); sh.querySelector('.dsyncgo').disabled = true; return; }
    const st = await audioSyncState();
    html(sh.querySelector('.dsync'), `<b>${st.here}</b> sur cet appareil · ${st.toSend ? `<b class="warn">${st.toSend}</b> à envoyer` : '✓ tout est envoyé'} · ${st.missing ? `<b>${st.missing}</b> à recevoir` : '✓ tout est reçu'}`);
  };
  drawS();
  sh.querySelector('.dsyncgo').onclick = async e => {
    const b = e.currentTarget; if (!navigator.onLine) { toast('Pas de connexion Internet'); return; }
    b.disabled = true; b.textContent = 'Synchronisation…';
    try { const n = await uploadPendingAudio(); await fetchMissingAudio(); noteDocsSoon(); toast(n ? n + ' audio' + (n > 1 ? 's' : '') + ' envoyé' + (n > 1 ? 's' : '') : 'Audios synchronisés'); } catch (x) { toast('Synchronisation incomplète : réessaie avec une meilleure connexion.'); }
    b.disabled = false; b.textContent = 'Synchroniser les audios maintenant'; drawS(); drawU();
  };
  sh.querySelector('.dexp').onclick = () => exportBackup();
  sh.querySelector('.dimp').onclick = () => sh.querySelector('.dfile').click();
  sh.querySelector('.dfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { sh.remove(); importBackup(f); } };
  sh.querySelector('.dtrash').onclick = () => { sh.remove(); trashSheet(); };
  sh.querySelector('.dfree').onclick = () => ask('Effacer de cet appareil les audios déjà dans le cloud ? Ils se retéléchargeront quand tu les écouteras.', async () => {
    let n = 0; const ev = evicted(); for (const a of await all('audio')) if (a.up) { await delAudio(a.id); ev.add(a.id); n++; } setEvicted(ev);
    for (const id in urls) { try { URL.revokeObjectURL(urls[id]); } catch (e) {} delete urls[id]; }
    toast(n + ' audio' + (n > 1 ? 's' : '') + ' effacé' + (n > 1 ? 's' : '') + ' de l\'appareil'); drawU();
  }, 'Libérer la place');
}
function exportBackup() {
  const pick = o => { const d = { ...o }; for (const k of ['dirty', 'seq', 'base', 'uid']) delete d[k]; return d; };
  const data = { app: 'Sets & Notes', version: 1, at: new Date().toISOString(), songs: [...songs.values()].map(pick), sets: [...sets.values()].map(pick), items: [...items.values()].map(pick), recs: [...recDocs.values()].map(pick), notes: [] };
  all('notes').then(ns => {
    data.notes = ns.filter(n => !n.deleted).map(pick);
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sets-notes-sauvegarde-' + todayISO() + '.json';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Sauvegarde téléchargée : ' + data.songs.length + ' chants, ' + data.sets.length + ' sets, ' + data.notes.length + ' notes');
  });
}
// Restaurer : tout revient dans « Mon espace », en copie (rien n'est écrasé). Les chants déjà
// présents (même titre et mêmes accords) ne sont pas recopiés.
async function importBackup(f) {
  let d; try { d = JSON.parse(await f.text()); } catch (e) { toast('Ce fichier n\'est pas une sauvegarde lisible.'); return; }
  if (!d || !Array.isArray(d.songs)) { toast('Ce fichier n\'est pas une sauvegarde Sets & Notes.'); return; }
  const key = s => fold(s.title || '') + '|' + fold(s.chordpro || '').slice(0, 200);
  const have = new Map([...songs.values()].filter(s => !s.team).map(s => [key(s), s]));
  const ask2 = sheet(`<p>Restaurer la sauvegarde</p><small>Du ${esc(new Date(d.at || Date.now()).toLocaleString('fr-FR'))} : ${d.songs.length} chants, ${(d.sets || []).length} sets, ${(d.notes || []).length} notes.</small><small class="rqh">Tout est ajouté dans « Mon espace », en copie. Rien n'est remplacé ; les chants déjà présents ne sont pas dupliqués.</small><button class="ok go">Restaurer</button><button class="cancel">Annuler</button>`);
  ask2.querySelector('.go').onclick = async () => {
    ask2.remove(); const map = {}; let ns = 0, nset = 0, nn = 0;
    const strip = o => { const x = { ...o }; for (const k of ['id', 'team', '_ts', 'ver', 'dirty', 'seq', 'base', 'uid', '_by', 'deleted', 'shareToken']) delete x[k]; return x; };
    // une restauration n'entre pas dans « Annuler » (sinon une bulle « Création (chant) » s'affichait)
    undoing = true;
    try {
    for (const s of d.songs) { if (s.deleted) continue; const h = have.get(key(s)); if (h) { map[s.id] = h.id; continue; } const c = create('song', strip(s), null); map[s.id] = c.id; ns++; }
    for (const st of d.sets || []) { if (st.deleted) continue; const c = create('set', strip(st), null); map[st.id] = c.id; nset++; }
    for (const it of d.items || []) { if (it.deleted || !map[it.setId] || (it.songId && !map[it.songId])) continue; create('item', { ...strip(it), setId: map[it.setId], songId: it.songId ? map[it.songId] : null }, null); }
    } finally { undoing = false; }
    for (const n of d.notes || []) { const id = uid(); await put('notes', { ...strip(n), id, team: null, _ts: {}, ver: 0, dirty: true, seq: 1, edited: n.edited || Date.now() }); nn++; }
    await flush(); refreshUI(true); pushSoon(300);
    toast('Restauré : ' + ns + ' chant' + (ns > 1 ? 's' : '') + ', ' + nset + ' set' + (nset > 1 ? 's' : '') + ', ' + nn + ' note' + (nn > 1 ? 's' : ''));
  };
}
// ---------- Compte ----------
async function forgotPassword(email) {
  if (!sb) return;
  if (!/^\S+@\S+\.\S+$/.test(email || '')) { toast('Écris d\'abord ton e-mail, puis touche « Mot de passe oublié ? ».'); return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  toast(error ? 'Envoi impossible : ' + errText(error) : 'E-mail envoyé : ouvre le lien reçu pour choisir un nouveau mot de passe.');
}
function newPasswordSheet(title = 'Nouveau mot de passe') {
  const sh = sheet(`<p>${title}</p><input class="fld np1" type="password" placeholder="Nouveau mot de passe (6 caractères min.)" autocomplete="new-password"><input class="fld np2" type="password" placeholder="Confirme le mot de passe" autocomplete="new-password"><button class="ok npok">Enregistrer</button><button class="cancel">Annuler</button>`);
  sh.querySelector('.npok').onclick = async () => {
    const a = sh.querySelector('.np1').value, b = sh.querySelector('.np2').value;
    if (a.length < 6) { toast('6 caractères minimum.'); return; }
    if (a !== b) { toast('Les deux mots de passe ne sont pas identiques.'); return; }
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { toast('Erreur : ' + errText(error)); return; }
    sh.remove(); toast('Mot de passe changé ✓');
  };
}
function accountSheet() {
  if (!user) return;
  const sh = sheet(`<p>Mon compte</p><small class="who"></small><div class="mnu">${mnuBtn('apw', ICO.key, 'Changer de mot de passe')}${mnuBtn('aem', ICO.mail, 'Changer d\'e-mail')}</div><button class="alt danger adel">Supprimer mon compte</button><small class="rqh">La suppression efface tes chants, sets et notes perso. Ce que tu as créé dans une équipe reste à l'équipe.</small><button class="cancel">Fermer</button>`);
  sh.querySelector('.who').textContent = 'Connecté : ' + user.email;
  sh.querySelector('.apw').onclick = () => newPasswordSheet('Changer de mot de passe');
  sh.querySelector('.aem').onclick = () => {
    const s2 = sheet('<p>Changer d\'e-mail</p><input class="fld ne" type="email" placeholder="Nouvel e-mail" autocomplete="email"><button class="ok neok">Changer</button><button class="cancel">Annuler</button>');
    s2.querySelector('.neok').onclick = async () => {
      const em = s2.querySelector('.ne').value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) { toast('E-mail invalide.'); return; }
      const { error } = await sb.auth.updateUser({ email: em });
      if (error) { toast('Erreur : ' + errText(error)); return; }
      s2.remove(); toast('Vérifie ta boîte mail : un lien de confirmation a été envoyé.');
    };
  };
  sh.querySelector('.adel').onclick = () => {
    const s3 = sheet('<p>Supprimer mon compte ?</p><small>C\'est définitif : tes chants, sets, notes et enregistrements perso seront effacés. Ce que tu as créé dans une équipe reste à l\'équipe. Écris SUPPRIMER pour confirmer.</small><input class="fld dc" autocomplete="off" placeholder="SUPPRIMER"><button class="danger dgo">Supprimer définitivement</button><button class="cancel">Annuler</button>');
    s3.querySelector('.dgo').onclick = async () => {
      if (s3.querySelector('.dc').value.trim().toUpperCase() !== 'SUPPRIMER') { toast('Écris SUPPRIMER pour confirmer.'); return; }
      const { error } = await sb.rpc('delete_my_account');
      if (error) { toast(/dernier_responsable/.test(errText(error)) ? 'Tu es le dernier responsable d\'une équipe : nomme d\'abord un autre responsable (onglet Membres).' : /compte_administrateur/.test(errText(error)) ? 'Le compte administrateur de l\'app ne peut pas être supprimé ici.' : 'Erreur : ' + errText(error)); return; }
      document.querySelectorAll('.sheet:not(.floatmini)').forEach(x => x.remove());
      leaving = true; await sb.auth.signOut(); try { localStorage.removeItem(AUTH_KEY); } catch (e) {}
      for (const st of ['songs', 'sets', 'items', 'recs', 'pnotes', 'rsvps', 'notes', 'audio']) { try { for (const o of await all(st)) await del(st, o.id); } catch (e) {} }
      location.reload();
    };
  };
}
// ---------- Aide, premiers pas, à propos ----------
// Nouveautés montrées une fois après une mise à jour (les plus récentes en premier)
const NEWS = [
  [216, 'Logic Pro : le bouton 🎹 est maintenant toujours là, dans la caméra comme dans la télécommande, même avec une seule caméra. Et si tu lances ou arrêtes la vidéo sur l\'appareil qui filme, Logic suit aussi.'],
  [215, 'Logic Pro : il peut aussi se lancer quand tu filmes une vidéo normale (bouton 🎹 en haut de la caméra), et créer une nouvelle piste à chaque prise. À activer dans Réglages › Logic Pro (iPad).'],
  [214, 'Logic Pro sur iPad : « Tout filmer » peut aussi lancer et arrêter l\'enregistrement dans Logic, par le Wi-Fi. Il faut la mini-app « Sets & Notes MIDI » sur un téléphone Android : tout est expliqué dans Réglages › Logic Pro (iPad).'],
  [213, 'Accueil : le bouton + est revenu à sa place, au-dessus de la barre du bas, à droite.'],
  [212, 'L\'app est plus claire et plus facile à toucher : textes plus lisibles, boutons plus grands, menus « ⋯ » écrits en toutes lettres. Rien n\'a été retiré, mais quelques boutons ont changé de place :'],
  [212, 'Accueil : trier, filtrer, sélectionner et importer sont à côté de la recherche.'],
  [212, 'Set : « Ordre » affiche les flèches pour déplacer les chants. Dans un chant du set, le précédent et le suivant sont en haut de l\'écran.'],
  [212, 'Notes, accords et mode scène : « Aa » ouvre la mise en forme, la taille du texte, le capo et la notation.'],
  [212, 'Mode scène : les paroles prennent toute la place. Sur téléphone, la courbe d\'intensité est en dessous.'],
  [212, 'Réglages et Aide sont rangés par thème. Le texte « Grande » ou « Maxi » tient maintenant dans l\'écran.'],
  [211, 'Vidéos : pose des repères 🚩 pendant le tournage, sur la télécommande ou l\'appareil qui filme : ⭐ bon moment, 🎵 début, ✂️ à couper, ⚠️ problème. Ils valent pour toutes les caméras de la prise. Retrouve-les sous la vidéo (touche un repère pour y aller) et dans la feuille de montage.'],
  [210, 'Télécommande caméra : « Tout filmer » lance un compte à rebours 3-2-1 sur tous les écrans, puis toutes les caméras démarrent ensemble. Touche encore le bouton pour annuler.'],
  [209, 'Vidéos : indique la position de chaque caméra (Centre, Gauche, Droite, Fond de salle…) avec 📍, sur l\'appareil qui filme ou depuis la télécommande. Elle s\'écrit dans le titre de la vidéo et le nom du fichier : « Prise 03 - Centre - … ».'],
  [208, 'Télécommande caméra : avec plusieurs caméras, les images s\'affichent en mosaïque. Touche une image pour l\'agrandir et régler cette caméra, touche-la encore pour revenir à la mosaïque.'],
  [207, 'Caméra télécommandée : moins d\'à-coups. Pendant une prise, la vidéo enregistrée passe avant l\'image en direct, qui s\'allège toute seule si l\'appareil peine. Le mode paysage suit le rythme de la caméra, et les transferts attendent la fin du tournage. La fluidité mesurée est écrite sur la fiche de la vidéo.'],
  [206, 'Vidéos : chaque vidéo d\'un set (ou d\'une note) a un numéro de prise. Avec « Tout filmer », toutes les caméras portent le même numéro, écrit aussi dans le nom des fichiers. Touche « Prises du set » pour les voir par prise, marquer les bonnes ⭐, ajouter une note et partager une feuille de montage. Chaque caméra peut avoir un nom (Face, Batterie…).'],
  [205, 'Notes : ajoute des photos, des images, des PDF ou d\'autres fichiers avec le bouton 📎. Ils s\'ouvrent en écran partagé avec ta note, comme en mode scène, ou en plein écran.'],
  [204, 'Envoi groupé d\'audios vers WhatsApp réparé : les audios partent seuls, sans texte joint. Au-delà de 10, l\'envoi se fait en plusieurs fois. Sur Android, la liste des noms s\'envoie ensuite, à part.'],
  [203, 'L\'app s\'ouvre aussitôt, même avec un réseau faible ou sans Internet, et ne télécharge plus que ce qui a changé au lieu de tout reprendre à chaque ouverture. La recherche est immédiate, et l\'app utilise bien moins de mémoire et de batterie. Ton compte est reconnu même hors ligne, et « Se déconnecter » ne concerne plus que l\'appareil que tu utilises.'],
  [202, 'Un enregistrement continue quand tu quittes la note : le petit lecteur reste en haut, et « Y aller » te ramène bien à l\'enregistrement.'],
  [200, 'Choisis ton rôle (musicien, directeur musical, choriste, lead) : le prochain set s\'adapte. Invitation d\'équipe par QR code, set d\'exemple pour découvrir, et « Signaler ou proposer » dans les Réglages. La base est maintenant sauvegardée chaque nuit.'],
  [199, 'Audios : chaque compte a une place limitée dans le cloud (200 Mo). Quand elle est pleine, les nouveaux audios restent sur l\'appareil et repartent dans le cloud dès qu\'il y a de la place. Suivi dans Réglages › Données.'],
  [198, 'Audios : selon le compte, les anciens (plus de 3 mois) peuvent rester sur un seul appareil pour ne pas remplir le cloud, avec « Faire venir » pour les récupérer ailleurs. Rien ne quitte le cloud sans ton accord.'],
  [197, '« Me préparer » : sur le prochain set (onglet Sets), une page avec tes chants, les tonalités, ta partie, les audios à écouter à la suite et les répétitions. Coche ✓ les chants que tu connais, filtre par lead ou « À travailler ».'],
  [196, 'Caméra : l’image ne reste plus figée (après l’autorisation des capteurs pour le niveau, ou si la caméra est interrompue) : elle est relancée automatiquement. Grille et niveau plus légers.'],
  [195, 'Caméra : ⚙︎ Réglages (qualité 720p / 1080p, choix du micro, grille de cadrage, niveau de l’horizon), zoom et lampe. Télécommande : vumètre du son, batterie et place restante de la caméra avec alertes, zoom et lampe à distance, et « Tout filmer » pour lancer plusieurs caméras ensemble.'],
  [194, 'Caméra : bouton ▭ pour filmer en paysage (16:9), même avec la rotation de l’écran verrouillée ; ↻ si l’image est à l’envers. Aussi depuis la télécommande. La vignette réduite se déplace en la faisant glisser de n’importe où, et garde sa place.'],
  [193, 'Télécommande caméra : bouton « Réduire » pour la garder en petite fenêtre (image + Filmer / Arrêter) pendant que tu suis le chant en mode scène ou dans une note. Fais-la glisser où tu veux ; ⤢ pour l’agrandir.'],
  [192, 'Caméra télécommandée : connexion plus sûre sur réseau mobile (accès au relais préparés dès l’ouverture, une connexion en cours n’est plus interrompue trop tôt).'],
  [191, 'Caméra télécommandée : retour vidéo plus fluide sur réseau mobile (débit adapté au relais, petite réserve d’images, une coupure de quelques secondes ne relance plus toute la connexion). Le badge affiche « RÉSEAU FAIBLE… » quand l’image fige.'],
  [190, 'Réglages : le relais vidéo indique clairement quand Cloudflare refuse la clé.'],
  [189, 'Caméra télécommandée : quand la liaison directe ne passe pas (partage de connexion, 4G…), l’image peut passer par un relais Cloudflare, gratuit jusqu’à 1 000 Go par mois, avec un plafond de sécurité. Le badge affiche RELAIS en bleu, et Réglages indique la consommation.'],
  [188, 'Caméra télécommandée : l’image passe uniquement en direct entre tes deux appareils, plus jamais par le cloud. Sans liaison directe, tu peux quand même lancer et arrêter la vidéo.'],
  [187, 'Réglages : consommation de la télécommande caméra ce mois-ci (messages, données, temps en direct et en aperçu, tous tes appareils). La liaison directe est réessayée automatiquement tant qu’elle ne passe pas.'],
  [186, 'Caméra télécommandée : moins de retard sur l’image en direct, ordres Filmer / Arrêter envoyés directement à l’autre appareil, et retard affiché à côté du badge (EN DIRECT ou aperçu).'],
  [185, 'Caméra télécommandée : la vidéo en direct passe à 30 images par seconde.'],
  [184, 'Caméra télécommandée : l’image arrive en vidéo directe entre tes deux appareils (environ 25 images par seconde), sans passer par le cloud. Si la liaison directe ne passe pas, l’aperçu image par image prend le relais.'],
  [183, 'Caméra télécommandée : l’image en direct passe à environ 12 images par seconde.'],
  [182, 'Vidéo télécommandée : mets un appareil en « 📡 Mode caméra », puis lance et arrête la vidéo depuis ton autre appareil (même compte), avec l’image en direct. Marche depuis une note, un chant, un set ou le mode scène.'],
  [181, 'Notes : « Transformer en set » ne crée plus de fiches pour les chants inconnus, ils deviennent des titres provisoires. Une pastille de chant sans fiche peut aussi être reliée à un chant de la bibliothèque.'],
  [180, 'Sets : ajoute un chant avec un titre provisoire, sans créer de fiche dans la bibliothèque. Plus tard, corrige le titre, relie-le à un chant existant ou crée sa fiche.'],
  [179, 'Mode scène : plusieurs documents par set (programme, textes, plan…). Passe de l’un à l’autre avec ‹ › ou en touchant le nom du document.'],
  [178, 'Mode scène : écran partagé avec le programme de l’évènement (PDF ou image). Ajoute-le sur la page du set, puis touche 📄 en mode scène.'],
  [177, 'Notes : range tes notes dans des dossiers (rangée de dossiers en haut de la liste, « 📁 Dossier » dans le menu ⋯ d’une note).'],
  [176, 'Notes : sur un appareil qui doit tout récupérer depuis le cloud, tes notes, sets et enregistrements arrivent en premier, avant le répertoire de chants.'],
  [175, 'Audios : un téléphone n’insiste plus pour récupérer un enregistrement que l’appareil qui l’a fait n’a pas encore envoyé ; la corbeille se vide de façon plus fiable.'],
  [174, 'Correction : les notes ne se chargeaient plus quand le téléphone fermait le stockage de l’app (place, mise en veille). L’app se reconnecte maintenant toute seule.'],
  [173, 'Vidéos : envoi direct par WhatsApp, Messages, AirDrop… (bouton « 📤 Envoyer » juste après avoir filmé, dans la vidéo et dans Mes vidéos). Fichier au bon format et nom simple pour que WhatsApp l’accepte.'],
  [172, 'Accordeur : nouveau dessin pour chaque instrument (guitare, basses 4, 5 et 6 cordes, ukulélé) — bois, mécaniques, cordes d’épaisseur réelle — et choix de l’instrument en vignettes.'],
  [171, 'Nouvel accordeur : cadran à aiguille, tête de manche avec les cordes de chaque côté, basse 6 cordes, accordages (Drop D, ½ ton, Drop A…), corde verrouillée en la touchant (avec sa note à écouter) et meilleure détection des cordes graves.'],
  [170, 'Le bouton [● REC] pour filmer est maintenant toujours à portée : en haut des pages chant (visible même en faisant défiler) et en bas du mode scène, à côté des flèches.'],
  [169, 'Nouvelle icône pour filmer : [● REC] sur les boutons Vidéo et en mode scène.'],
  [168, 'Mode scène à ta façon : Réglages › Mode scène (ou touche le nom du set en scène) pour afficher ou masquer chaque élément — paroles, tonalité, structure, minuteur, boutons… Modèles « Tout », « Chant », « Essentiel ». Chacun compose son écran.'],
  [167, 'App épurée : les actions rares sont rangées derrière « ⋯ » (paroles, enregistrements), « Plus de réglages » regroupe icône, son, raccourci et micro, la fiche séquence n’apparaît que pour qui gère Ableton, et les sets sont plus lisibles. Aucune fonction retirée.'],
  [166, 'Mode scène : bouton 🎬 pour filmer le chant affiché (caméra, filmer dans l’app ou importer) ; la vidéo est rangée avec ce chant du set. Le bouton « Ableton » n’apparaît plus que pour la personne qui gère Ableton (Réglages › Affichage › « Je gère Ableton »).'],
  [165, 'Passages YouTube : le chrono est retiré. Retour aux deux lecteurs : YouTube (« ⏱ Prendre », boucle, vitesse ; pub possible) et « Lecteur sans pub (yout-ube) » (un toucher sur un passage y va directement). L’app retient ton dernier choix.'],
  [164, 'Chrono des passages : toucher la vidéo pour faire apparaître les boutons du lecteur ne met plus le chrono en pause. Il se met en pause quand tu touches ensuite le bouton pause de la vidéo.'],
  [163, 'Passages YouTube : chrono synchronisé avec le lecteur yout-ube. « ▶ Lancer depuis… » démarre la vidéo et le chrono ensemble ; « ⏱ Prendre » copie le minutage ; « ▶ Tester » relance au point réglé pour vérifier, puis ajuste avec − / +. Un toucher dans la vidéo (pause / lecture) met aussi le chrono en pause.'],
  [162, 'Passages YouTube : retour au lecteur yout-ube habituel. Un toucher sur un passage lance la vidéo au bon moment ; minutage à coller depuis un lien ou à taper en chiffres.'],
  [161, 'Passages YouTube : le lecteur sans pub (yout-ube) permet maintenant de tout faire. « ⏱ Prendre » copie le minutage, la boucle, −5 / +5 s et la vitesse fonctionnent, sans passer par le lecteur YouTube officiel.'],
  [160, 'Passages YouTube : le lecteur des passages est le même que celui de yout-ube (youtube-nocookie) ; « Prendre » et la boucle marchent donc directement dedans. Si le propriétaire d’une vidéo interdit sa lecture hors de YouTube, l’app le dit clairement et propose de l’ouvrir dans YouTube au bon moment.'],
  [159, 'Passages YouTube plus simples : « ⏱ Prendre » copie tout seul le minutage de la vidéo en cours (début ou fin). À la main, tape juste les chiffres (1 3 2 = 1:32) ou ajuste avec − / + (maintenir pour aller vite) : la vidéo part du point réglé pour vérifier. En lecteur sans pub, « Coller » reprend le minutage d’un lien YouTube copié.'],
  [158, 'Passages YouTube : sur une vidéo d’un chant, crée des passages (ex. « Pont – riff guitare » de 1:32 à 2:05) avec « Ici » pendant la lecture ou en tapant les temps. Un toucher et la vidéo part au bon moment, en boucle, même au ralenti. Ils restent dans la fiche du chant et apparaissent en mode Répétition, pour toute l’équipe.'],
  [157, 'Révision complète de l’app : synchronisation plus rapide (les audios manquants ne sont plus cherchés en double), et la fenêtre d’une répétition se met à jour toute seule quand un chant ou une note arrive d’un autre appareil.'],
  [156, 'Vidéos entre tes appareils : sur une vidéo « Sur ton iPad », touche « Faire venir sur cet appareil ». Elle est copiée dès que l’app est ouverte sur l’autre appareil, puis effacée du cloud.'],
  [155, 'Page « Mes vidéos » (Réglages › Mes vidéos, ou « Toutes mes vidéos » sous les vidéos d’un chant ou d’une note) : toutes les vidéos de l’appareil, tri par date ou par taille, vidéos reçues, et sélection pour envoyer, enregistrer dans Photos ou supprimer d’un coup.'],
  [154, 'Vidéos filmées dans l’app : rangement plus sûr sur iPhone et iPad (la vidéo est recopiée puis vérifiée avant d’effacer les morceaux du tournage).'],
  [153, 'Envoyer des vidéos à l’équipe : dans une vidéo, « Envoyer à des membres de l’équipe… », choisis une ou plusieurs vidéos et les personnes. Elles passent par le cloud seulement le temps du transfert (effacées dès réception, au plus tard 7 jours). Chez la personne, la vidéo arrive au même endroit (ou dans une note « Vidéos de … »).'],
  [152, 'Vidéos : lecture plus fiable (nouvel essai automatique si l’appareil refuse le fichier) et message clair avec le détail du problème si une vidéo ne peut pas être lue.'],
  [151, 'Vidéo dans les notes : bouton caméra dans la barre d’outils de la note. Comme pour les chants, la vidéo reste sur l’appareil.'],
  [150, 'Vidéo : bouton « 🎬 Vidéo » sur les chants et les chants d’un set — caméra de l’appareil ou « filmer dans l’app » (léger). Les vidéos restent sur l’appareil (pas dans le cloud) : partage direct (WhatsApp, AirDrop) ou copie dans Photos. Place et nettoyage : Réglages › Données.'],
  [149, 'Prêt pour dimanche : les enregistrements des sets des 3 prochains jours se téléchargent tout seuls sur l’appareil (set › Hors ligne pour le régler). Enchaînements : le set signale les changements de tonalité délicats entre deux chants et propose une transition.'],
  [148, 'Mini-lecteur : glisse sur la barre (ou le titre) pour avancer / reculer, bouton +10 s, et en revenant dans la note ou le set, le curseur de l’enregistrement est au même endroit.'],
  [147, 'Ableton : liaison directe avec le script « SetsNotes » (Mac, Chrome) — les chants se lancent par leur nom (scène ou repère), le tempo de la fiche est envoyé, l’app suit Ableton et peut couper le clic ou le guide.'],
  [146, 'Enregistrement : si le micro ne donne du son que d’un côté, le bon canal est recopié des deux côtés (plus de son « à gauche seulement » au casque).'],
  [145, 'Android : les enregistrements sortent sur les deux haut-parleurs (mixage mono), plus seulement par l’écouteur du haut.'],
  [144, 'Android : un micro resté ouvert est fermé dès qu\'on lance une écoute, pour que le son reparte sur le haut-parleur.'],
  [143, 'iPhone / iPad : après un enregistrement, les audios sortent de nouveau sur le haut-parleur (et non plus sur l\'écouteur des appels), même en mode silencieux.'],
  [142, 'Lecture : quand tu quittes l\'écran d\'un audio en cours, un petit lecteur reste en haut (pause, −10 s, « Y aller », fermer). Enregistrements sauvages faits hors ligne : envoi affiché (« envoi des enregistrements 3/12 »), plus de doublon vide si on appuie deux fois, et la liste se met à jour toute seule sur les autres appareils.'],
  [140, 'Fiche pour le son : le besoin de chaque musicien se modifie (ex. piano en DI mono au lieu de stéréo, micro sans fil…).'],
  [139, 'Sets : touche la ligne « chants · min » pour la durée par partie, l\'heure de fin estimée et un créneau prévu (alerte si ça dépasse). « Partager › Fiche pour le son » prépare les entrées et le déroulé pour le sonorisateur. Sax, trompette : Réglages › Affichage › Mon instrument, pour lire les accords transposés.'],
  [138, 'Agenda : l\'abonnement (Réglages › Rappels et agenda, ou Mes répétitions) affiche aussi tes sets, avec les chants partie par partie. Les agendas déjà abonnés les reçoivent tout seuls.'],
  [137, 'Sets : « + Partie » sépare le set en parties (Réception, Cérémonie…), visibles dans la liste, le mode scène, la répétition, les partages et le PDF.'],
  [136, 'Rappels : Réglages › Rappels pour recevoir une notification la veille et le jour de chaque répétition et de chaque set (sur iPhone/iPad, l\'app doit être ajoutée à l\'écran d\'accueil).'],
  [135, 'Ableton : Lecture / Stop depuis le mode scène, repères du leader envoyés à Ableton, partie en cours allumée chez tous les musiciens, et fiche « séquence » par chant (clic, pads, durée, consigne).'],
  [134, 'Membres : un responsable peut autoriser un musicien à diriger le mode scène (fiche du membre › « Peut diriger le mode scène »), par exemple la personne qui lance les séquences sur Ableton.'],
  [133, 'Ableton Live : sur le Mac qui lance les séquences (app ouverte dans Chrome), le bouton « Ableton » du mode scène relie les chants aux scènes Ableton, dans les deux sens, et affiche le tempo d\'Ableton.'],
  [132, 'Accordeur intégré (Réglages, répétition, scène 🎚). Répétition : changer l\'ordre des chants (⇅) et pense-bête de fin de répétition (📝). Repères 📍 dans les audios. À l\'ouverture : « Reprendre là où j\'en étais ».'],
  [130, 'Enregistrements sauvages : bouton « 🎵 Dans un set » pour les mettre dans un chant d\'un set.'],
  [128, 'Set › Partager › « Envoyer des enregistrements du set » : plusieurs audios d\'un coup. Boutons des écouteurs Bluetooth pris en charge.'],
  [127, 'Audios enregistrés sur iPad/iPhone : lecture corrigée sur Android (le volume ne baisse plus tout seul).'],
  [126, 'Enregistrement « Musique » : l\'app vérifie que le micro ne baisse pas le volume tout seul. Sur iPhone/iPad : Centre de contrôle › Mode micro › Standard.'],
  [124, 'Audios synchronisés sur tous tes appareils : un envoi raté est renvoyé tout seul. État et bouton dans Réglages › Données.'],
  [123, 'Enregistrements envoyés sur WhatsApp : durée et curseur corrects (fichier M4A standard, même qualité).'],
  [122, 'Notes : appui long sur un enregistrement puis glisser pour le déplacer dans la note.'],
  [121, 'Mes répétitions : « S\'abonner dans mon agenda » (iPhone, Google, Outlook) pour les voir apparaître toutes seules dans ton agenda.'],
  [120, 'Thème de Noël (blanc, or et vert sapin) jusqu\'à l\'Épiphanie. Verset du jour en haut de l\'onglet Sets.'],
  [117, 'Enregistrement : l\'écran reste allumé, l\'enregistrement continue si tu quittes l\'app, et il est récupéré si le téléphone ferme l\'app.'],
  [116, 'Vidéos YouTube : bouton « Réduire » pour continuer à regarder dans un coin pendant que tu utilises l\'app.'],
  [115, 'Répétitions partagées avec l\'équipe : chacun répond « je viens / peut-être / absent ». Erreurs signalées automatiquement. Page d\'un set plus compacte.'],
  [114, 'Bouton 🎙 « Enregistrements sauvages » en haut de chaque page, avec le nombre à ranger.'],
  [113, 'En répétition : tonalité, tempo (« taper le tempo »), lead, version et notes du set modifiables d\'un toucher.'],
  [112, 'Changer la tonalité d\'un chant directement depuis la liste du set ou en mode scène.'],
  [109, 'Dates et heures au format français partout.'],
  [108, 'Bouton retour : appuie deux fois pour quitter l\'app.'],
  [102, 'Mes répétitions (calendrier en haut à droite), à partager sur WhatsApp avec un lien Google Agenda.'],
  [101, 'Import des partitions NoteWorthy (.nwc).']
];
// ---------- Rappels (notifications) ----------
// L'appareil s'abonne (clé publique ci-dessous) ; le serveur envoie la veille à 19h et le jour même
// (2 h avant, ou 8h) un rappel des répétitions et des sets de mes équipes. Rien la nuit.
const VAPID_PUB = 'BOd6EaH68k7GX9pwBy0G38aH0tTF2J_ktaVfAqXSTH9-wBIFZ3RMxIRlXUzwH-2nAC6rsVkus7xjTFDoCi04mEA';
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u = s => { const b = atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushSub() { try { const r = await navigator.serviceWorker.ready; return await r.pushManager.getSubscription(); } catch (e) { return null; } }
async function pushSave(sub, f) {
  const j = sub.toJSON(), tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris');
  const row = { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, tz, want_reh: f.reh, want_set: f.set };
  const { error } = await sb.from('push_subs').upsert(row, { onConflict: 'endpoint' });
  return error;
}
async function notifSheet() {
  const sh = sheet(`<p>🔔 Rappels</p><small class="calsum nfst"></small>
    <label class="rhauto"><input type="checkbox" class="nfreh"> Répétitions (personnelles et de mes équipes)</label>
    <label class="rhauto"><input type="checkbox" class="nfset"> Sets (cultes, concerts…)</label>
    <small class="nfwhen">La veille à 19h, puis le jour même 2 h avant (ou à 8h s'il n'y a pas d'heure). Pas de rappel si tu as répondu « absent », ni la nuit.</small>
    <button type="button" class="ok nfon">Activer les rappels sur cet appareil</button><button type="button" class="alt nftest hidden">Envoyer une notification de test</button><button type="button" class="alt nfoff hidden">Couper les rappels sur cet appareil</button><button type="button" class="alt nfcal">📅 Voir mes répétitions et sets dans mon agenda</button><button class="cancel">Fermer</button>`);
  sh.classList.add('notifsh');
  sh.querySelector('.nfcal').onclick = () => { sh.remove(); calSubscribe(); };
  const $n = q => sh.querySelector(q);
  $n('.nfreh').checked = pref('nfReh', '1') === '1'; $n('.nfset').checked = pref('nfSet', '1') === '1';
  const f = () => ({ reh: $n('.nfreh').checked, set: $n('.nfset').checked });
  const say = t => { $n('.nfst').innerHTML = t; };
  const draw = async () => {
    const sub = pushOk() ? await pushSub() : null, on = !!(sub && Notification.permission === 'granted');
    $n('.nfon').classList.toggle('hidden', on); $n('.nftest').classList.toggle('hidden', !on); $n('.nfoff').classList.toggle('hidden', !on);
    if (!user) { say('Connecte-toi (Réglages › Compte) pour recevoir les rappels.'); $n('.nfon').disabled = true; return; }
    if (!pushOk()) { say(isIOS() && !standalone() ? 'Sur iPhone et iPad, ajoute d\'abord l\'app à l\'écran d\'accueil : bouton Partager › « Sur l\'écran d\'accueil », puis ouvre-la depuis son icône et reviens ici.' : 'Ce navigateur ne permet pas les notifications. Utilise Chrome (Android, ordinateur) ou l\'app ajoutée à l\'écran d\'accueil (iPhone, iPad).'); $n('.nfon').disabled = true; return; }
    if (Notification.permission === 'denied') { say('Les notifications sont bloquées pour l\'app. Autorise-les dans les réglages du téléphone (Notifications › Sets & Notes) ou du navigateur, puis reviens ici.'); return; }
    say(on ? '✓ Rappels actifs sur cet appareil.' : 'Les rappels arrivent même quand l\'app est fermée.');
  };
  $n('.nfon').onclick = async () => {
    const b = $n('.nfon'); b.disabled = true;
    try {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { b.disabled = false; draw(); return; }
      const r = await navigator.serviceWorker.ready;
      const sub = (await r.pushManager.getSubscription()) || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUB) });
      const err = await pushSave(sub, f());
      if (err) { toast('Erreur : ' + errText(err)); b.disabled = false; return; }
      setPref('nfOn', '1'); haptic(); toast('🔔 Rappels activés'); draw();
      sb.functions.invoke('push', { body: { test: true } }).catch(() => {});
    } catch (e) { toast('Activation impossible sur cet appareil.'); b.disabled = false; }
  };
  $n('.nftest').onclick = async () => {
    const { data, error } = await sb.functions.invoke('push', { body: { test: true } });
    toast(error ? 'Envoi impossible : ' + errText(error) : data && data.sent ? 'Notification envoyée' : 'Aucun appareil abonné : touche « Activer ».');
  };
  $n('.nfoff').onclick = async () => {
    const sub = await pushSub();
    if (sub) { await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); try { await sub.unsubscribe(); } catch (e) {} }
    setPref('nfOn', ''); toast('Rappels coupés sur cet appareil'); draw();
  };
  const savePrefs = async () => { setPref('nfReh', $n('.nfreh').checked ? '1' : '0'); setPref('nfSet', $n('.nfset').checked ? '1' : '0'); const sub = await pushSub(); if (sub && user) pushSave(sub, f()); };
  $n('.nfreh').onchange = savePrefs; $n('.nfset').onchange = savePrefs;
  draw();
}
// Abonnement remis à jour à chaque ouverture (fuseau, appareil réabonné par le navigateur)
async function pushRefresh() { if (!sb || !(await linkWait(20000)) || pref('nfOn', '') !== '1' || !pushOk() || Notification.permission !== 'granted') return; const sub = await pushSub(); if (sub) pushSave(sub, { reh: pref('nfReh', '1') === '1', set: pref('nfSet', '1') === '1' }); }
// Toucher une notification : ouvre le set, ou Mes répétitions
function openFromNotif(o) {
  if (o === 'vt') { vtPolled = 0; vtRun(true); return; }
  const m = /^(set|reh):(.+)$/.exec(o || ''); if (!m) return;
  if (m[1] === 'set' && sets.get(m[2])) { document.querySelectorAll('.sheet:not(.floatmini)').forEach(x => x.remove()); nav = []; tab = 'sets'; setPref('tab', tab); go('set', { id: m[2] }); }
  else if (m[1] === 'reh') { document.querySelectorAll('.sheet:not(.floatmini)').forEach(x => x.remove()); rehSheet(); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'open') openFromNotif(e.data.open); });
addEventListener('hashchange', () => { const o = (location.hash.match(/ouvrir=([^&]+)/) || [])[1]; if (!o) return; try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} openFromNotif(decodeURIComponent(o)); });
// ---------- « Reprendre là où j'en étais » ----------
// L'app retient le dernier set, chant ou note ouvert ; à la réouverture, une pastille propose d'y revenir.
function rememberPlace(p) { try { if (!p || roToken) return; p.at = Date.now(); setPref('lastPlace', JSON.stringify(p)); } catch (e) {} }
async function resumeOffer() {
  let p; try { p = JSON.parse(pref('lastPlace', '') || 'null'); } catch (e) { p = null; }
  if (!p || !p.id || Date.now() - (p.at || 0) > 7 * 864e5 || topNav() || document.querySelector('.sheet')) return;
  let label = '', open = null;
  if (p.v === 'note') {
    const n = await get('notes', p.id); if (!n || n.deleted) return;
    label = clean(n.title || '') || 'Note sans titre'; open = () => { tab = 'notes'; setPref('tab', tab); nav = []; openNote(n); };
  } else if (p.v === 'set') {
    const st = sets.get(p.id); if (!st) return;
    label = clean(st.name || '') || 'Set'; open = () => { nav = []; go('set', { id: st.id }); };
  } else if (p.v === 'item') {
    const st = sets.get(p.id), it = items.get(p.item); if (!st || !it) return;
    label = itemTitle(it) + ' · ' + (clean(st.name || '') || 'Set'); open = async () => { nav = []; await go('set', { id: st.id }); go('item', { id: st.id, item: it.id }); };
  } else if (p.v === 'song' || p.v === 'chords') {
    const sg = songs.get(p.id); if (!sg) return;
    const it = p.item && items.get(p.item), st = it && sets.get(it.setId);
    label = (clean(sg.title || '') || 'Chant') + (p.v === 'chords' ? ' (accords)' : '');
    open = async () => { nav = []; if (st) { await go('set', { id: st.id }); } go(p.v, p.item ? { id: sg.id, item: p.item } : { id: sg.id }); };
  } else return;
  const el = document.createElement('div'); el.className = 'resume';
  el.innerHTML = '<button type="button" class="rsgo"><span>↩</span><span><small>Reprendre là où j\'en étais</small><b></b></span></button><button type="button" class="rsx" aria-label="Fermer">' + I.x + '</button>';
  el.querySelector('b').textContent = label;
  const bye = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); clearTimeout(tm); removeEventListener('popstate', bye); };
  el.querySelector('.rsgo').onclick = () => { bye(); haptic(); open(); };
  el.querySelector('.rsx').onclick = bye;
  const tm = setTimeout(bye, 15000);
  document.body.append(el);
  // on part ailleurs : la pastille s'efface
  const watch = setInterval(() => { if (!el.isConnected) { clearInterval(watch); return; } if (topNav() || !$('#editor').classList.contains('hidden')) { clearInterval(watch); bye(); } }, 400);
}
function newsCheck() {
  const cur = parseInt(APP_VER.replace(/\D/g, ''), 10) || 0, seen = parseInt(pref('seenVer', pref('toured', '') ? '114' : '0'), 10) || 0; // déjà utilisateur avant cette fenêtre : on annonce depuis la v114
  setPref('seenVer', String(cur));
  if (!seen || !cur || seen >= cur) return; // première installation : rien à annoncer
  const fresh = NEWS.filter(([v]) => v > seen && v <= cur).slice(0, 8);
  if (!fresh.length) return;
  sheet(`<p>Nouveautés</p><ul class="news">${fresh.map(([v, t], i) => `<li>${i && fresh[i - 1][0] === v ? '' : `<b>v${v}</b>`}${esc(t)}</li>`).join('')}</ul><button class="ok cancel">Super !</button>`).classList.add('newsheet');
}
// Première visite : bienvenue, rôle, puis l'essentiel pour ce rôle, l'installation et un set d'exemple
let instEv = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEv = e; });
const TOUR_T = {
  hello: ['🎵', 'Bienvenue', 'Sets & Notes réunit tes chants, tes sets de culte, tes répétitions et tes enregistrements, pour toi et ton équipe.'],
  dm1: ['🎼', 'Préparer le set', 'Onglet Sets : + pour créer un set, y mettre les chants et indiquer qui dirige. L\'accueil te montre ce qui manque : tonalité, lead, structure.'],
  dm2: ['🎛', 'Répéter et jouer', '« Répéter » : boucle, vitesse, enregistrement par partie. « Mode scène » : gros affichage, et « Diriger » fait suivre toute l\'équipe.'],
  lead: ['🎤', 'Tes chants à diriger', 'Les chants à ton nom ressortent sur le prochain set. Mets le même prénom que dans l\'équipe pour que l\'app te reconnaisse. En mode scène, tu as les paroles et les tonalités en grand.'],
  choriste: ['🎶', 'Tes voix', 'Sur le prochain set, écoute les voix guides à la suite (Soprano, Alto, Ténor…). « Me préparer » montre qui dirige et ce qu\'il te reste à apprendre.'],
  musicien: ['🎸', 'Te préparer', '« Me préparer » réunit les chants du prochain set : tonalité, ta partie, audios à écouter. Coche ✓ ceux que tu connais. Accordeur dans les Réglages.'],
  base: ['📅', 'Les sets et les chants', 'Onglet Chants : tes fiches (tonalité, structure, paroles, accords). Onglet Sets : la liste du culte, puis le mode scène ou la répétition.'],
  team: ['👥', 'En équipe', 'Avec un code, un lien ou un QR code, tu rejoins ton équipe depuis « Mon espace » en haut de l\'écran. Le bouton agenda, en haut à droite, garde tes répétitions.']
};
function tourSheet() {
  const before = myRoles(), sel = new Set(before), ins = myInstr(); let k = 0;
  const steps = () => ['hello', 'role', ...(sel.has('dm') ? ['dm1', 'dm2'] : []), ...['lead', 'choriste', 'musicien'].filter(x => sel.has(x)), ...(sel.size ? [] : ['base']), 'team', 'end'];
  const sh = sheet('<div class="tour"><b class="ti"></b><p class="tt"></p><small class="tx"></small><div class="tbox"></div><div class="tdots"></div></div><button class="ok tnext">Suivant</button><button class="cancel">Passer</button>');
  const box = sh.querySelector('.tbox'); let end = false;
  const finish = () => { if (end) return; end = true; const l = MYROLES.map(r => r[0]).filter(x => sel.has(x)); if (l.join() !== before.join() || l.length) { setMyRoles(l); roleTags(l, [...ins], before).catch(() => {}); } renderTab(); setTimeout(checkPendingJoin, 300); };
  const draw = () => {
    const S = steps(), id = S[k], last = k === S.length - 1, T = id === 'role' ? ['🙋', 'Ton rôle', 'Choisis-en un ou plusieurs : l\'app s\'adapte à toi.'] : id === 'end' ? ['📲', 'Dernière chose', installed() ? 'Tout est prêt.' : instEv ? 'Installe l\'app pour l\'ouvrir en plein écran, même sans Internet.' : isIOS() ? 'Ajoute l\'app à ton écran d\'accueil : bouton Partager de Safari, puis « Sur l\'écran d\'accueil ». Elle marchera même sans Internet.' : 'Ajoute l\'app à ton écran d\'accueil depuis le menu du navigateur : elle marchera même sans Internet.'] : TOUR_T[id];
    sh.querySelector('.ti').textContent = T[0]; sh.querySelector('.tt').textContent = T[1]; sh.querySelector('.tx').textContent = T[2];
    const nb = document.createElement('div'); nb.className = 'tbox' + (id === 'role' ? ' rolebox' : ''); sh.querySelector('.tbox').replaceWith(nb);
    if (id === 'role') rolePick(nb, sel, ins, dots);
    if (id === 'end') {
      if (instEv && !installed()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'alt tinst'; b.textContent = 'Installer l\'app'; b.onclick = async () => { const ev = instEv; instEv = null; b.remove(); try { await ev.prompt(); } catch (e) {} }; nb.append(b); }
      if (!sets.size && !pref('pendingJoin', '')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'alt tdemo'; b.textContent = 'Voir un set d\'exemple'; b.onclick = () => { finish(); sh.remove(); demoCreate(); }; nb.append(b); }
    }
    sh.querySelector('.tnext').textContent = last ? 'C\'est parti' : 'Suivant'; dots();
  };
  const dots = () => html(sh.querySelector('.tdots'), steps().map((_, j) => `<i class="${j === k ? 'on' : ''}"></i>`).join(''));
  draw();
  sh.querySelector('.tnext').onclick = () => { if (k < steps().length - 1) { k++; draw(); haptic(); } else sh.remove(); };
  new MutationObserver((m, o) => { if (!sh.isConnected) { o.disconnect(); finish(); } }).observe(document.body, { childList: true });
  setPref('toured', '1');
}
// ---------- Signaler un problème ou proposer une idée ----------
function feedbackSheet() {
  if (!user || !sb) { toast('Connecte-toi (Réglages) pour envoyer un message.'); return; }
  const info = [APP_VER, devName(), navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 220), innerWidth + '×' + innerHeight, installed() ? 'installée' : 'navigateur', navigator.onLine ? 'en ligne' : 'hors ligne', 'page ' + (curView() || '?') + '/' + tab, syncErr && 'synchro : ' + syncErr].filter(Boolean).join(' · ').slice(0, 1400);
  const sh = sheet(`<p>Signaler ou proposer</p><div class="seg fbk"><button type="button" data-k="bug" class="on">🐞 Problème</button><button type="button" data-k="idee">💡 Idée</button></div><textarea class="fld fbt" rows="5" maxlength="3000"></textarea><label class="rhauto"><input type="checkbox" class="fbi" checked> Joindre les infos techniques</label><small class="rqh fbinfo"></small><button class="ok fbgo">Envoyer</button><small class="rqh">Envoyé à l'administrateur de l'app, avec ton adresse e-mail pour te répondre.</small><button class="cancel">Annuler</button>`);
  let k = 'bug'; const t = sh.querySelector('.fbt'), ck = sh.querySelector('.fbi');
  const draw = () => { sh.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === k)); t.placeholder = k === 'bug' ? 'Que faisais-tu, et que s\'est-il passé ?' : 'Qu\'est-ce qui te manque ?'; sh.querySelector('.fbinfo').textContent = ck.checked ? info : ''; };
  draw(); t.value = pref('fbDraft', ''); t.oninput = () => setPref('fbDraft', t.value); ck.onchange = draw;
  sh.querySelector('.fbk').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { k = b.dataset.k; draw(); } };
  sh.querySelector('.fbgo').onclick = async e => {
    const msg = t.value.trim(); if (msg.length < 3) { toast('Écris quelques mots.'); return; }
    if (!navigator.onLine) { toast('Pas de connexion : ton message est gardé, réessaie plus tard.'); return; }
    const b = e.currentTarget; b.disabled = true;
    let error; try { ({ error } = await sb.from('feedback').insert({ kind: k, msg, info: ck.checked ? info : null })); } catch (x) { error = x; }
    if (error) { b.disabled = false; toast(/trop_de/.test(error.message || '') ? 'Tu as déjà envoyé beaucoup de messages aujourd\'hui.' : 'Envoi impossible : ton message est gardé, réessaie.'); return; }
    setPref('fbDraft', ''); sh.remove(); toast('Merci ! Ton message est envoyé.');
  };
}
// L'administrateur est prévenu (au plus une fois par jour) : messages à lire, sauvegarde en retard
async function adminDaily() {
  if (!isAdmin || !sb || !navigator.onLine || Date.now() - +pref('admDay', '0') < DAY) return;
  setPref('admDay', String(Date.now()));
  const [f, b] = await Promise.all([sb.rpc('admin_feedback'), sb.functions.invoke('backup', { body: { op: 'list' } })]);
  const n = (Array.isArray(f.data) ? f.data : []).filter(x => !x.done).length, l = b.data && b.data.list;
  const late = l && (!l.length || Date.now() - new Date(l[0].at) > 2 * DAY);
  if (n || late) actionToast([n && n + ' message' + (n > 1 ? 's' : '') + ' à lire', late && 'sauvegarde automatique en retard'].filter(Boolean).join(' · '), 'Voir', () => adminSheet(), 9000);
}
function helpSheet() {
  const sh = sheet(`<p>Aide et à propos</p><button class="alt htour">Revoir les premiers pas</button>
    <h4>Astuces</h4>
    <details class="hdet"><summary>Se repérer dans l'app</summary><ul>
      <li><b>Menu « ⋯ »</b> en haut d'une page : dupliquer, enregistrer comme modèle, ranger dans un dossier, supprimer…</li>
      <li><b>Balayer</b> vers la droite pour revenir ; entre onglets et entre chants d'un set.</li>
      <li><b>Bouton retour</b> du téléphone : il ferme la fenêtre ou revient en arrière ; sur l'accueil, appuie deux fois pour quitter l'app.</li>
      <li><b>Annuler</b> (flèche en haut) défait la dernière action ; la <b>corbeille</b> garde 20 jours ce qui est supprimé.</li>
      <li><b>Appui long</b> sur une pastille, un chant ou un enregistrement dans une note pour le déplacer.</li>
      <li><b>Recherche</b> : les chants dont le titre correspond passent avant ceux trouvés dans les paroles.</li>
      <li><b>Couleur des tonalités</b> : chaque tonalité a sa teinte, pour repérer d'un coup d'œil les enchaînements d'un set.</li></ul></details>
    <details class="hdet"><summary>Chants et notes</summary><ul>
      <li><b>À côté de la recherche</b> : dans Chants, trier, choisir plusieurs chants à la fois ou importer ; dans Notes, filtrer (épinglées, avec audio, cette semaine).</li>
      <li><b>« Aa »</b> : dans une note, gras, italique, souligné et ligne de structure ; dans les paroles et en mode scène, taille du texte, capo et notation des accords.</li>
      <li><b>Importer</b> : fichiers ChordPro, OnSong, partitions NoteWorthy (.nwc, .nwctxt) ou archives .zip, depuis « ⋯ » à côté de la recherche des chants, ou la fiche d'un chant.</li></ul></details>
    <details class="hdet"><summary>Sets et répétitions</summary><ul>
      <li><b>Ordre des chants</b> : « Ordre » au-dessus de la liste, puis les flèches ; ou garde le doigt sur un chant et fais-le glisser.</li>
      <li><b>Parties d'un set</b> : « + Partie » sous la liste des chants (Réception, Cérémonie…). Touche l'intitulé pour le renommer, le déplacer ou le retirer ; il reste à sa place quand tu réordonnes les chants.</li>
      <li><b>Écouter un set</b> : bouton « Écouter » d'un set pour lire les vidéos YouTube des chants dans l'app.</li>
      <li><b>Hors ligne</b> : bouton « Hors ligne » d'un set pour tout télécharger avant le culte.</li>
      <li><b>Répétition</b> : « ⇅ Ordre » pour déplacer les chants en glissant ; « 📝 Pense-bête » pour noter ce qu'il faut retravailler (proposé aussi en fin de répétition, retrouvé sur la page du set).</li>
      <li><b>Mes répétitions</b> (agenda en haut à droite) : la pastille dorée compte celles des 7 prochains jours. « 📅 Agenda / partager » envoie une ou plusieurs répétitions (cochées) sur WhatsApp, SMS… avec un lien Google Agenda pour chacune.</li>
      <li><b>Rappels</b> : Réglages › Rappels. Une notification la veille à 19h et le jour même (2 h avant) pour les répétitions et les sets. Sur iPhone et iPad, ajoute d'abord l'app à l'écran d'accueil (Partager › Sur l'écran d'accueil).</li></ul></details>
    <details class="hdet"><summary>Enregistrer</summary><ul>
      <li><b>Enregistrement sauvage</b> : appui long sur +, le raccourci choisi dans les Réglages, ou ⌘/Ctrl + Maj + E. Il est rangé dans « Enregistrements sauvages » (l'icône en forme de bac, en haut de chaque page) : lie-le à un chant, mets-le dans un chant d'un set (« 🎵 Dans un set »), ou fais-en une note.</li>
      <li><b>Repères 📍</b> : dans « Travailler » (⇄ sur un enregistrement) ou le lecteur de répétition, « Repère ici » marque un moment (Refrain, Solo…) ; touche-le pour y revenir, appui long pour le renommer ou le supprimer.</li>
      <li><b>Écouteurs Bluetooth</b> : si le son devient faible et de mauvaise qualité après un enregistrement (Android), ferme complètement l'app puis rouvre-la : le téléphone était resté en « mode appel ».</li></ul></details>
    <details class="hdet"><summary>Mode scène, accordeur et Ableton</summary><ul>
      <li><b>Mode scène</b> : « Diriger » fait suivre ton défilement et envoie des repères à l'équipe ; un minuteur affiche la durée.</li>
      <li><b>Accordeur</b> : Réglages › Accordeur, ou 🎚 en répétition et en mode scène. Guitare, basses 4, 5 et 6 cordes, ukulélé ou chromatique, plusieurs accordages (Drop D, ½ ton…), La = 440 Hz réglable. Touche une corde pour la verrouiller et entendre sa note.</li>
      <li><b>Ableton Live</b> : sur le Mac des séquences, ouvre l'app dans Chrome, mode scène › « Ableton ». Changer de chant lance la scène dans Ableton, et un clip MIDI dans Ableton fait changer de chant ; touche « Diriger » pour que tous les musiciens suivent (il faut être responsable, ou autorisé dans Membres › fiche du membre). Le guide pas à pas est dans la fenêtre.</li>
      <li><b>Séquences</b> : sur la fiche d'un chant, « 🎛 Fiche séquence » note ce que joue Ableton (clic, pads, décompte, durée, consigne) ; c'est affiché en mode scène. Sur le Mac relié : boutons Lecture / Stop, repères envoyés à Ableton, et la partie en cours s'allume chez tous les musiciens.</li></ul></details>
    <h4>À propos</h4>
    <details class="hdet"><summary>Confidentialité</summary><ul>
      <li>Tes chants, sets et notes perso ne sont visibles que par toi.</li>
      <li>Ce qui est dans une équipe est visible par ses membres ; seuls les responsables le modifient.</li>
      <li>Tes « notes perso » sur un chant d'équipe restent visibles par toi seul.</li>
      <li>Les données sont stockées chez Supabase (base) et Cloudflare (enregistrements), et sur ton appareil pour marcher sans Internet.</li>
      <li>L'administrateur de l'app peut techniquement accéder aux données pour assurer le service et le dépannage.</li>
      <li>La base est sauvegardée chaque nuit. Une donnée supprimée peut rester dans une ancienne sauvegarde jusqu'à un an.</li>
      <li>Tu peux télécharger une sauvegarde ou supprimer ton compte à tout moment (Réglages).</li></ul></details>
    <small class="rqh">Sets & Notes · ${esc(((document.querySelector('.ver') || {}).textContent || '').replace(/[·\s]/g, ''))} · une question ? Demande au responsable de ton équipe.</small><button class="alt hfb">Signaler un problème ou une idée</button><button class="cancel">Fermer</button>`);
  sh.querySelector('.htour').onclick = () => { sh.remove(); tourSheet(); };
  sh.querySelector('.hfb').onclick = () => { sh.remove(); feedbackSheet(); };
}

// ---------- Raccourci d'enregistrement choisi dans les Réglages ----------
// Depuis n'importe quel écran de l'app : bouton micro flottant, double tape à deux doigts, ou
// secouer le téléphone. Lance une note vocale ; le même geste l'arrête.
const SC_HELP = {
  '': 'Toujours disponibles : appui long sur « + », ou ⌘/Ctrl + Maj + E au clavier.',
  fab: 'Un bouton micro rouge reste en bas à gauche, sur tous les écrans : un toucher pour enregistrer, un autre pour arrêter.',
  two: 'Tape deux fois rapidement avec deux doigts, n\'importe où dans l\'app, pour enregistrer (et pareil pour arrêter).',
  shake: 'Secoue franchement le téléphone pour enregistrer ; secoue encore pour arrêter.'
};
async function setRecShortcut(v) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // l'autorisation des mouvements n'est demandée que sur iPhone / iPad (Android n'en a pas besoin)
  if (v === 'shake' && ios && window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') {
    try { if (await DeviceMotionEvent.requestPermission() !== 'granted') { toast('Autorise les mouvements du téléphone pour utiliser « Secouer ».'); return; } } catch (e) { toast('Mouvements du téléphone non disponibles ici.'); return; }
  }
  setPref('recShortcut', v); recFabSync(); haptic();
  toast({ '': 'Raccourci : appui long sur « + »', fab: 'Raccourci : bouton micro', two: 'Raccourci : double tape à deux doigts', shake: 'Raccourci : secouer le téléphone' }[v]);
}
let scBusy = 0;
function shortcutFire() {
  if (Date.now() - scBusy < 1200 || document.querySelector('.sheet:not(.ytminimode):not(.floatmini)')) return; // pas deux fois de suite, pas par-dessus une fenêtre
  scBusy = Date.now(); quickVoiceNote();
}
function recFabSync() {
  const v = curView(), on = pref('recShortcut', '') === 'fab' && v !== 'editor' && v !== 'stage';
  $('#recfab').classList.toggle('hidden', !on);
  $('#recfab').classList.toggle('on', !!rec);
}
$('#recfab').addEventListener('click', () => { haptic(); quickVoiceNote(); setTimeout(recFabSync, 300); });
// double tape à deux doigts
{
  let last = 0, start = null;
  document.addEventListener('touchstart', e => { start = e.touches.length === 2 ? { at: Date.now(), x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (pref('recShortcut', '') !== 'two' || !start || e.touches.length) return;
    const quick = Date.now() - start.at < 300; start = null; if (!quick) return;
    if (Date.now() - last < 450) { last = 0; shortcutFire(); } else last = Date.now();
  }, { passive: true });
}
// secouer le téléphone : deux secousses fortes en moins d'une demi-seconde
{
  let peaks = [];
  addEventListener('devicemotion', e => {
    if (pref('recShortcut', '') !== 'shake') return;
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
    const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0), now = Date.now();
    if (g > 24) { peaks = peaks.filter(t => now - t < 600); if (!peaks.length || now - peaks[peaks.length - 1] > 120) peaks.push(now); if (peaks.length >= 2) { peaks = []; shortcutFire(); } }
  });
}
function openRecLink() {
  if (!/(^#|[&#])rec\b/.test(location.hash)) return false;
  try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
  setTimeout(quickVoiceNote, 300); return true;
}
addEventListener('hashchange', openRecLink);

// ---------- Démarrage ----------
const roToken = (location.hash.match(/lire=([A-Za-z0-9]{20,40})/) || [])[1];
if (roToken && sb) { openShared(roToken); return; }
await migrateLocal();
// =====================================================================
// ================  Mes répétitions (bouton en haut à droite)  ================
// =====================================================================
// Une répétition = date, heure, lieu, avec qui, petite note, et un lien vers un set ou une note.
// Rangées comme mes notes perso (type « reh ») : synchronisées sur mes appareils, visibles par moi seul.
const rehs = () => { const l = [...pnotes.values()].filter(o => o.type === 'reh' && !o.deleted); for (const o of l) rehIds.add(o.id); return l; };
const rehWhen = r => (r.date || '9999-12-31') + ' ' + (r.time || '99:99');
const rehUpcoming = () => { const t = todayISO(); return rehs().filter(r => (r.date || '9999') >= t).sort((a, b) => rehWhen(a).localeCompare(rehWhen(b))); };
function rehBadge() {
  const b = $('#rehb'); if (!b) return;
  const t = todayISO(), week = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const n = rehUpcoming().filter(r => r.date && r.date >= t && r.date <= week).length;
  const i = b.querySelector('i'); i.textContent = n || ''; i.classList.toggle('hidden', !n);
}
const rehDateTxt = r => { const d = dParse(r.date); return [d ? d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Date à fixer', r.time && r.time.replace(':', 'h')].filter(Boolean).join(' · '); };
let rehNoteTitles = new Map();
async function rehLoadNotes() { try { rehNoteTitles = new Map((await allNotes()).filter(n => !n.deleted).map(n => [n.id, clean(n.title || '') || 'Note sans titre'])); } catch (e) {} }
const rehLink = r => r.setId && sets.get(r.setId) ? '🎵 ' + (clean(sets.get(r.setId).name || '') || 'Set sans nom') : r.noteId && rehNoteTitles.has(r.noteId) ? '📝 ' + rehNoteTitles.get(r.noteId) : '';
// Répétitions partagées avec l'équipe : chaque membre répond « je viens / peut-être / absent »
// (document « rsvp » à son nom, que lui seul peut modifier).
const RSVP = { yes: ['✓', 'Je viens'], maybe: ['?', 'Peut-être'], no: ['✗', 'Absent'] };
const rsvpPre = r => 'rv-' + r.id + '-';
const rsvpsOf = r => [...rsvps.values()].filter(x => !x.deleted && x.rehId === r.id && x.ans);
const myRsvp = r => user ? rsvps.get(rsvpPre(r) + user.id) : null;
function setRsvp(r, ans) {
  if (!user || !r.team) return;
  const id = rsvpPre(r) + user.id; let o = rsvps.get(id);
  if (!o) { o = { id, rehId: r.id, ans: '', name: '', team: r.team, _ts: {}, ver: 0, seq: 0 }; rsvps.set(id, o); }
  edit('rsvp', o, { ans, name: memberName(r.team, user.id) });
  pushSoon(200); haptic();
}
// Résumé des réponses : qui vient, peut-être, absent, et qui n'a pas encore répondu
function rsvpSummary(r) {
  const got = rsvpsOf(r), by = k => got.filter(x => x.ans === k).map(x => x.name || 'un membre');
  const answered = new Set(got.map(x => x.id.slice(rsvpPre(r).length)));
  const none = (members || []).filter(m => m.team_id === r.team && !answered.has(m.user_id)).map(m => m.name || 'un membre');
  return { yes: by('yes'), maybe: by('maybe'), no: by('no'), none };
}
function rehRow(r, past) {
  const d = dParse(r.date), link = rehLink(r);
  return `<button type="button" class="setc rhc${past ? ' past' : ''}" data-reh="${esc(r.id)}"><span class="dt">${d ? `<small>${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b>` : '<small>&nbsp;</small><b>?</b>'}</span><span class="bd"><b>${esc(link ? link.slice(3) : clean(r.title || '') || 'Répétition')}</b><span>${esc([rehDateTxt(r).replace(/^\S+ /, m => m), r.place].filter(Boolean).join(' · '))}</span>${(r.with || []).length ? `<span class="rhw">avec ${esc(r.with.join(', '))}</span>` : ''}${r.team ? (() => { const sm = rsvpSummary(r), me = myRsvp(r); return `<span class="rhl rhsh">👥 ${esc((teamOf(r.team) || {}).name || 'Équipe')} · ✓ ${sm.yes.length}${sm.maybe.length ? ' · ? ' + sm.maybe.length : ''}${sm.no.length ? ' · ✗ ' + sm.no.length : ''}${!past && !(me && me.ans) ? ' · <em>à toi de répondre</em>' : ''}</span>`; })() : ''}${link ? `<span class="rhl">${link.slice(0, 2)} lié</span>` : ''}</span></button>`;
}
// Évènement d'agenda d'une répétition
function rehEvent(r) {
  const set = r.setId && sets.get(r.setId), nt = r.noteId && rehNoteTitles.get(r.noteId);
  const desc = [(r.with || []).length ? 'Avec : ' + r.with.join(', ') : '', r.text || '', set ? 'Set « ' + (clean(set.name || '') || 'sans nom') + ' » :\n' + calText(set) : nt ? 'Note : ' + nt : ''].filter(Boolean).join('\n\n');
  return { uid: r.id, title: 'Répétition' + (set ? ' – ' + (clean(set.name || '') || 'set') : nt ? ' – ' + nt : ''), date: r.date, time: r.time || '', dur: 120, place: r.place || '', desc,
    with: r.with || [], note: r.text || '', songs: set ? itemsOf(set.id).map(it => itemTitle(it) + (itemKey(it) ? ' (' + keyLabel(itemKey(it)) + ')' : '')) : [] };
}
// Choix de plusieurs répétitions à mettre dans l'agenda (toutes les prochaines cochées)
function rehCalPick() {
  const up = rehUpcoming().filter(r => r.date);
  if (!up.length) { toast('Aucune répétition à venir avec une date.'); return; }
  if (up.length === 1) { calendarEvents([rehEvent(up[0])]); return; }
  const sh = sheet(`<p>Quelles répétitions ?</p><div class="rhpick">${up.map(r => `<label><input type="checkbox" checked value="${esc(r.id)}"><span><b>${esc(rehEvent(r).title)}</b><small>${esc([rehDateTxt(r), r.place].filter(Boolean).join(' · '))}</small></span></label>`).join('')}</div><button type="button" class="ok rgo">Continuer</button><button class="cancel">Annuler</button>`);
  sh.classList.add('rhedit');
  const upd = () => { const n = sh.querySelectorAll('.rhpick input:checked').length; const b = sh.querySelector('.rgo'); b.textContent = 'Continuer (' + n + ')'; b.disabled = !n; };
  sh.addEventListener('change', upd); upd();
  sh.querySelector('.rgo').onclick = () => { const ids = [...sh.querySelectorAll('.rhpick input:checked')].map(i => i.value); sh.remove(); calendarEvents(ids.map(id => rehEvent(pnotes.get(id)))); };
}
// Abonnement d'agenda : un lien personnel à ajouter une seule fois dans son agenda ; il affiche
// ensuite tout seul mes répétitions (personnelles et partagées) et suit leurs modifications.
async function calSubscribe(reset) {
  if (!sb || !user) { toast('Connecte-toi d\'abord (Réglages) : le lien est lié à ton compte.'); return; }
  let tok;
  try { const { data, error } = await sb.rpc('my_cal_token', { p_reset: !!reset }); if (error) throw error; tok = data; }
  catch (e) { toast('Impossible de créer le lien : vérifie ta connexion.'); return; }
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  let w = pref('calW', 'rs');
  const base = 'https://hblqrpppbtljrncpjrsy.supabase.co/functions/v1/agenda?t=' + tok + (tz ? '&tz=' + encodeURIComponent(tz) : '');
  const httpsOf = () => base + (w === 'rs' ? '' : '&w=' + w), calName = () => ({ r: 'Répétitions', s: 'Sets' }[w] || 'Sets & Notes');
  const ios = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent), android = /Android/i.test(navigator.userAgent);
  const apple = `<button type="button" class="${ios ? 'ok' : 'alt'} csa">Apple Calendrier<small>iPhone, iPad, Mac : « S'abonner »</small></button>`;
  const google = `<button type="button" class="${android ? 'ok' : 'alt'} csg">Google Agenda<small>Android, Samsung (compte Google), ordinateur</small></button>`;
  const sh = sheet(`<p>S'abonner dans mon agenda</p><small class="calsum">À faire une seule fois : tes répétitions et tes sets (et ceux de tes équipes) apparaîtront ensuite tout seuls dans ton agenda, avec la liste des chants, et suivront les changements.</small>
    <div class="seg small calw"><button type="button" data-w="rs">Tout</button><button type="button" data-w="r">Répétitions</button><button type="button" data-w="s">Sets</button></div>
    <div class="calbtns">${ios ? apple + google : google + apple}
    <button type="button" class="alt cso">Outlook<small>Microsoft, Hotmail</small></button>
    <button type="button" class="alt csc">Copier le lien<small>pour un autre agenda (« Ajouter par URL »)</small></button></div>
    <small class="rqh">Google : si l'ajout ne se propose pas sur le téléphone, fais-le une fois sur un ordinateur (calendar.google.com › Autres agendas › À partir de l'URL) avec le lien copié. L'agenda se met à jour tout seul, parfois avec quelques heures de décalage chez Google.</small>
    <button type="button" class="alt csr">Créer un nouveau lien (l'ancien ne marchera plus)</button><button class="cancel">Fermer</button>`);
  sh.classList.add('calsheet');
  const drawW = () => sh.querySelectorAll('.calw button').forEach(b => b.classList.toggle('on', b.dataset.w === w));
  drawW();
  const open = u => { if (!window.open(u, '_blank', 'noopener')) location.href = u; };
  sh.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const https = httpsOf(), webcal = https.replace(/^https:/, 'webcal:');
    if (b.dataset.w) { w = b.dataset.w; setPref('calW', w); drawW(); return; }
    if (b.classList.contains('csa')) { location.href = webcal; }
    else if (b.classList.contains('csg')) open('https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(webcal));
    else if (b.classList.contains('cso')) open('https://outlook.live.com/calendar/0/addfromweb?url=' + encodeURIComponent(https) + '&name=' + encodeURIComponent(calName()));
    else if (b.classList.contains('csc')) { try { await navigator.clipboard.writeText(https); toast('Lien copié'); } catch (x) { valueSheet('Lien de l\'agenda', https, {}, () => {}); } }
    else if (b.classList.contains('csr')) ask('Créer un nouveau lien ? Les agendas abonnés avec l\'ancien lien ne recevront plus tes répétitions ni tes sets.', () => { sh.remove(); calSubscribe(true); }, 'Nouveau lien');
  });
}
let rehOpen = null;
async function rehSheet() {
  await rehLoadNotes();
  const sh = sheet('<p>Mes répétitions</p><div class="row2 rhtop"><button type="button" class="ok rhnew">+ Nouvelle</button><button type="button" class="alt rhcal">📅 Agenda / partager</button></div><div class="rhlist"></div><button type="button" class="alt rhsub">🔔 S\'abonner dans mon agenda</button><button class="cancel">Fermer</button>');
  sh.classList.add('rhsheet'); rehOpen = sh;
  let showPast = false;
  const draw = () => {
    const t = todayISO(), up = rehUpcoming(), past = rehs().filter(r => r.date && r.date < t).sort((a, b) => rehWhen(b).localeCompare(rehWhen(a)));
    html(sh.querySelector('.rhlist'), (up.length ? up.map(r => rehRow(r)).join('') : '<p class="empty-st rhempty">Aucune répétition prévue.</p>')
      + (past.length ? `<button type="button" class="rhpast">${showPast ? 'Masquer' : 'Voir'} les passées (${past.length})</button>` + (showPast ? past.map(r => rehRow(r, true)).join('') : '') : ''));
  };
  sh.__draw = draw; draw();
  sh.addEventListener('click', e => {
    if (e.target.closest('.rhnew')) { rehEdit(null); return; }
    if (e.target.closest('.rhcal')) { rehCalPick(); return; }
    if (e.target.closest('.rhsub')) { calSubscribe(); return; }
    if (e.target.closest('.rhpast')) { showPast = !showPast; draw(); return; }
    const c = e.target.closest('[data-reh]'); if (c) rehEdit(pnotes.get(c.dataset.reh));
  });
}
function rehRefresh() { rehBadge(); if (rehOpen && rehOpen.isConnected && rehOpen.__draw) rehOpen.__draw(); }
// Personnes proposées : les membres de mes équipes + les noms déjà utilisés
function rehPeople() {
  const names = new Set();
  for (const m of members || []) if (m.name && (!user || m.user_id !== user.id)) names.add(clean(m.name));
  for (const r of rehs()) for (const n of r.with || []) names.add(n);
  return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr'));
}
function rehEdit(r, preset) {
  const isNew = !r;
  const v = r ? { ...r, with: [...(r.with || [])] } : { date: todayISO(), time: '', place: '', with: [], text: '', setId: '', noteId: '', ...(preset || {}) };
  const places = [...new Set(rehs().map(x => clean(x.place || '')).filter(Boolean))];
  const setList = [...sets.values()].filter(s => !s.template && !s.deleted).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 60);
  const noteList = [...rehNoteTitles.entries()].slice(0, 60);
  const ro = !!(r && r.team && !canEdit(r.team));
  const sh = sheet(`<p>${isNew ? 'Nouvelle répétition' : ro ? 'Répétition de l\'équipe' : 'Répétition'}</p>
    <div class="rsvpbox hidden"></div>
    <div class="row2 rhdt"><label><small>Date</small><input type="date" class="fld rd" value="${esc(v.date || '')}"></label><label><small>Heure</small><input type="time" class="fld rt" value="${esc(v.time || '')}"></label></div>
    <label><small>Lieu</small><input class="fld rp" list="rh-places" placeholder="Ex. Église, salle 2…" value="${esc(v.place || '')}"></label>
    <datalist id="rh-places">${places.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
    <small>Pour</small><div class="seg small rhk"><button type="button" data-k="">Rien</button><button type="button" data-k="set">Un set</button><button type="button" data-k="note">Une note</button></div>
    <select class="fld rhsel hidden"></select>
    <label class="rhshare hidden"><input type="checkbox" class="rshare"><span></span></label>
    <small>Avec qui</small><div class="chips rhppl"></div><input class="fld rho" placeholder="Ajouter une personne…" enterkeyhint="done">
    <label><small>Note</small><textarea class="fld rx" rows="2" placeholder="Ex. apporter l'ampli, travailler le pont">${esc(v.text || '')}</textarea></label>
    <div class="rhgo"></div>
    <button type="button" class="ok rsave">Enregistrer</button>${isNew ? '' : '<button type="button" class="alt rdel">Supprimer</button>'}<button class="cancel">Annuler</button>`);
  sh.classList.add('rhedit');
  if (ro) { sh.classList.add('rhro'); sh.querySelector('.cancel').textContent = 'Fermer'; sh.querySelectorAll('input,textarea,select').forEach(x => { x.disabled = true; }); sh.querySelectorAll('.rsave,.rdel').forEach(x => x.remove()); }
  let kind = v.setId ? 'set' : v.noteId ? 'note' : '';
  let share = !!(r && r.team);
  const sel = sh.querySelector('.rhsel');
  // partager : possible quand la répétition est liée à un set d'une équipe dont je suis responsable
  const shareTeam = () => { const st = kind === 'set' && sets.get(v.setId); return st && st.team && canEdit(st.team) ? st.team : r && r.team && canEdit(r.team) ? r.team : null; };
  const drawShare = () => {
    const tm = shareTeam(), lab = sh.querySelector('.rhshare');
    lab.classList.toggle('hidden', !tm || ro);
    if (tm) { lab.querySelector('span').textContent = 'Partager avec l\'équipe « ' + ((teamOf(tm) || {}).name || 'équipe') + ' » : chacun la voit et répond s\'il vient'; sh.querySelector('.rshare').checked = share; }
  };
  sh.querySelector('.rshare').addEventListener('change', e => { share = e.target.checked; });
  const drawRsvp = () => {
    const box = sh.querySelector('.rsvpbox'); if (!r || !r.team) return;
    box.classList.remove('hidden');
    const sm = rsvpSummary(r), me = myRsvp(r), line = (k, l) => l.length ? `<p class="rsl"><b>${RSVP[k] ? RSVP[k][0] : '…'}</b> ${esc(l.join(', '))}</p>` : '';
    html(box, `<small>Ta réponse</small><div class="seg rsvpseg">${Object.entries(RSVP).map(([k, [i, t]]) => `<button type="button" data-rsvp="${k}" class="${me && me.ans === k ? 'on' : ''}">${i} ${t}</button>`).join('')}</div>`
      + `<div class="rslist">${line('yes', sm.yes)}${line('maybe', sm.maybe)}${line('no', sm.no)}${sm.none.length ? `<p class="rsl none"><b>…</b> pas encore répondu : ${esc(sm.none.join(', '))}</p>` : ''}</div>`);
  };
  drawRsvp();
  const drawKind = () => {
    sh.querySelectorAll('.rhk button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
    sel.classList.toggle('hidden', !kind);
    if (kind === 'set') sel.innerHTML = '<option value="">Choisir un set…</option>' + setList.map(s => { const d = dParse(s.date); return `<option value="${esc(s.id)}"${s.id === v.setId ? ' selected' : ''}>${esc((clean(s.name || '') || 'Set sans nom') + (d ? ' – ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : ''))}</option>`; }).join('');
    else if (kind === 'note') sel.innerHTML = '<option value="">Choisir une note…</option>' + noteList.map(([id, t]) => `<option value="${esc(id)}"${id === v.noteId ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const go = sh.querySelector('.rhgo'), lid = kind === 'set' ? v.setId : kind === 'note' ? v.noteId : '';
    go.innerHTML = (!isNew ? '<button type="button" class="alt rcal">📅 Ajouter à l\'agenda / partager</button>' : '') + (!isNew && lid ? `<button type="button" class="alt ropen">Ouvrir ${kind === 'set' ? 'le set' : 'la note'}</button>` : '');
  };
  const drawPpl = () => {
    const all = ro ? v.with : [...new Set([...rehPeople(), ...v.with])].sort((a, b) => a.localeCompare(b, 'fr'));
    sh.querySelector('.rhppl').innerHTML = ro && !all.length ? '<span class="empty-st">—</span>' : all.length ? all.map(n => `<button type="button" class="${v.with.includes(n) ? 'on' : ''}" data-p="${esc(n)}">${esc(n)}</button>`).join('') : '<span class="empty-st">Tape un prénom ci-dessous.</span>';
  };
  drawKind(); drawPpl(); drawShare();
  const addOther = () => { const i = sh.querySelector('.rho'), n = clean(i.value); if (n && !v.with.includes(n)) v.with.push(n); i.value = ''; drawPpl(); };
  sh.querySelector('.rho').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addOther(); } });
  sh.querySelector('.rho').addEventListener('change', addOther);
  sel.addEventListener('change', () => { if (kind === 'set') v.setId = sel.value; else v.noteId = sel.value; drawShare(); });
  sh.addEventListener('click', async e => {
    const rv = e.target.closest('[data-rsvp]'); if (rv) { setRsvp(r, rv.dataset.rsvp); drawRsvp(); rehRefresh(); return; }
    if (ro && (e.target.closest('[data-k]') || e.target.closest('[data-p]'))) return;
    const k = e.target.closest('[data-k]'); if (k) { kind = k.dataset.k; drawKind(); drawShare(); return; }
    const p = e.target.closest('[data-p]'); if (p) { const n = p.dataset.p; v.with = v.with.includes(n) ? v.with.filter(x => x !== n) : [...v.with, n]; drawPpl(); return; }
    if (e.target.closest('.ropen')) {
      document.querySelectorAll('.sheet:not(.floatmini)').forEach(x => x.remove());
      if (kind === 'set' && sets.get(v.setId)) { nav = []; go('set', { id: v.setId }); }
      else if (kind === 'note') { const n = await get('notes', v.noteId); if (n && !n.deleted) { tab = 'notes'; setPref('tab', tab); nav = []; openNote(n); } }
      return;
    }
    if (e.target.closest('.rcal')) { calendarEvents([rehEvent({ ...r, date: sh.querySelector('.rd').value, time: sh.querySelector('.rt').value, place: clean(sh.querySelector('.rp').value), with: v.with, text: sh.querySelector('.rx').value.trim(), setId: kind === 'set' ? v.setId : '', noteId: kind === 'note' ? v.noteId : '' })]); return; }
    if (e.target.closest('.rdel')) { remove('pnote', r); pushSoon(300); sh.remove(); rehRefresh(); toast('Répétition supprimée'); return; }
    if (e.target.closest('.rsave')) {
      addOther();
      const f = { type: 'reh', date: sh.querySelector('.rd').value, time: sh.querySelector('.rt').value, place: clean(sh.querySelector('.rp').value),
        with: v.with, text: sh.querySelector('.rx').value.trim(), setId: kind === 'set' ? v.setId || '' : '', noteId: kind === 'note' ? v.noteId || '' : '' };
      const tm = share ? shareTeam() : null;
      if (isNew) rehIds.add(create('pnote', f, tm).id);
      else if ((r.team || null) !== (tm || null)) { remove('pnote', r); rehIds.add(create('pnote', f, tm).id); } // partage activé ou retiré : nouvelle fiche
      else edit('pnote', r, f);
      pushSoon(300); sh.remove(); rehRefresh(); haptic(); toast(isNew ? 'Ajouté : répétition du ' + (dParse(f.date) ? dParse(f.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '…') : 'Enregistré');
    }
  });
}
$('#rehb').onclick = () => { haptic(); rehSheet(); };
// =====================================================================
// =====================  Accordeur (micro)  ===========================
// =====================================================================
// Détection de hauteur reprise de l'app « Musique » : méthode de McLeod (NSDF) sur un signal
// sous-échantillonné, puis affinage sur la fondamentale isolée par un passe-bas. Plage élargie
// (≈ 30 à 1 200 Hz) pour les basses, guitares, claviers et voix.
// Instruments et accordages (notes MIDI, de la corde la plus grave à la plus aiguë ; ukulélé : ordre des cordes)
const INSTR = [
  { id: 'chrom', n: 'Chromatique', t: [] },
  { id: 'gtr', n: 'Guitare 6 cordes', t: [['Standard', [40, 45, 50, 55, 59, 64]], ['Drop D', [38, 45, 50, 55, 59, 64]], ['½ ton plus bas', [39, 44, 49, 54, 58, 63]], ['Open G', [38, 43, 50, 55, 59, 62]], ['DADGAD', [38, 45, 50, 55, 57, 62]]] },
  { id: 'b4', n: 'Basse 4 cordes', t: [['Standard', [28, 33, 38, 43]], ['Drop D', [26, 33, 38, 43]], ['½ ton plus bas', [27, 32, 37, 42]]] },
  { id: 'b5', n: 'Basse 5 cordes', t: [['Standard', [23, 28, 33, 38, 43]], ['Aigu (Mi La Ré Sol Do)', [28, 33, 38, 43, 48]], ['½ ton plus bas', [22, 27, 32, 37, 42]]] },
  { id: 'b6', n: 'Basse 6 cordes', t: [['Standard', [23, 28, 33, 38, 43, 48]], ['½ ton plus bas', [22, 27, 32, 37, 42, 47]], ['Drop A', [21, 28, 33, 38, 43, 48]]] },
  { id: 'uke', n: 'Ukulélé', t: [['Standard', [67, 60, 64, 69]], ['Low G', [55, 60, 64, 69]]] }];
const PCN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const midiName = m => keyLabel(PCN[((m % 12) + 12) % 12]);
function pitchDetect(b, sr) {
  const D = Math.max(1, Math.round(sr / 12000)), N = Math.floor(b.length / D), x = new Float32Array(N); let mean = 0, rms = 0;
  for (let i = 0; i < b.length; i++) mean += b[i]; mean /= b.length;
  for (let i = 0; i < N; i++) { let s = 0; for (let k = 0; k < D; k++) s += b[i * D + k]; x[i] = s / D - mean; rms += x[i] * x[i]; }
  rms = Math.sqrt(rms / N); if (rms < 0.004) return null;
  const s2 = sr / D, minL = Math.max(2, Math.floor(s2 / 1200)), maxL = Math.min(Math.ceil(s2 / 28), (N >> 1) - 1), n = N - maxL - 1, r = new Float32Array(maxL + 2);
  for (let l = 1; l <= maxL + 1; l++) { let s = 0, e = 0; for (let i = 0; i < n; i++) { const p = x[i], q = x[i + l]; s += p * q; e += p * p + q * q; } r[l] = e ? 2 * s / e : 0; }
  let l = 1; while (l <= maxL && r[l] > 0) l++;
  const pk = []; let best = 0, bl = 0;
  for (; l <= maxL; l++) { if (r[l] > 0) { if (r[l] > best) { best = r[l]; bl = l; } } else if (best) { if (bl >= minL) pk.push([bl, best]); best = 0; } }
  if (best && bl >= minL && bl < maxL) pk.push([bl, best]);
  if (!pk.length) return null; const mx = Math.max(...pk.map(p => p[1])); if (mx < 0.5) return null;
  const L = pk.find(p => p[1] >= 0.9 * mx)[0], a = r[L - 1], c = r[L], d = r[L + 1], dn = a - 2 * c + d, P = (L + (dn ? (a - d) / (2 * dn) : 0)) * D;
  const w = Math.tan(Math.PI * Math.min(0.45, 1.4 / P)), k1 = 1 / (1 + Math.SQRT2 * w + w * w), g = w * w * k1, z = new Float32Array(b.length);
  for (let pass = 0; pass < 2; pass++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < z.length; i++) { const x0 = pass ? z[i] : b[i] - mean, y = g * (x0 + 2 * x1 + x2) - 2 * (w * w - 1) * k1 * y1 - (1 - Math.SQRT2 * w + w * w) * k1 * y2; x2 = x1; x1 = x0; y2 = y1; y1 = y; z[i] = y; } }
  const y = z.subarray(Math.min(z.length >> 2, Math.round(3 * P))), lo = Math.max(2, Math.round(P) - D - 1), hi = Math.round(P) + D + 1, m = y.length - hi - 2;
  if (m < hi) return { f: sr / P, clarity: mx };
  const q = []; for (let k = lo - 1; k <= hi + 1; k++) { let s = 0, e = 0; for (let i = 0; i < m; i++) { const u = y[i], v = y[i + k]; s += u * v; e += u * u + v * v; } q.push([k, e ? 2 * s / e : 0]); }
  let j = 1; for (let i = 2; i < q.length - 1; i++) if (q[i][1] > q[j][1]) j = i;
  const A_ = q[j - 1][1], C = q[j][1], B = q[j + 1][1], dd = A_ - 2 * C + B;
  return { f: sr / (q[j][0] + (dd ? (A_ - B) / (2 * dd) : 0)), clarity: mx };
}
function tunerSheet() {
  // instrument (INSTR) + accordage ; ancien réglage « tunerMode » repris une fois
  let ii = pref('tunInst', null);
  if (ii == null) ii = ['chrom', 'gtr', 'b4', 'b5', 'uke'][+pref('tunerMode', '0')] || 'gtr';
  let inst = INSTR.find(x => x.id === ii) || INSTR[1], tj = Math.min(+pref('tunTun:' + inst.id, '0') || 0, Math.max(0, inst.t.length - 1));
  let A4 = +pref('tunerA4', '440'); if (!(A4 >= 430 && A4 <= 450)) A4 = 440;
  const sh = sheet(`<div class="tuntop"><button type="button" class="tinst"><span><b></b><small></small></span><i>›</i></button><button type="button" class="tauto" aria-label="Détection automatique de la corde" title="Détection automatique de la corde">⚡</button></div>
    <div class="tuner idle"><div class="tnote"><b>–</b><sub></sub></div><div class="ttgt">&nbsp;</div>
    <svg class="tgauge" viewBox="0 0 320 178" aria-hidden="true"><path class="tarc" d="${tArc(-90, 90, 140)}"/><path class="tok" d="${tArc(-5.4, 5.4, 140)}"/>${tTicks()}<path class="twedge" d=""/><line class="tneedle" x1="160" y1="160" x2="160" y2="28"/><circle class="thub" cx="160" cy="160" r="9"/></svg>
    <div class="thz">–</div><div class="tdir" aria-live="polite">Touche « Activer le micro », puis joue une note</div></div>
    <div class="thead"></div>
    <div class="tbtns"><button type="button" class="ok tmic">🎤 Activer le micro</button><button type="button" class="alt tplay" aria-label="Écouter la note de la corde">🔊</button></div>
    <div class="tpick hidden"></div><button class="cancel">Fermer</button>`);
  sh.classList.add('tunsheet');
  const $t = q => sh.querySelector(q), el = $t('.tuner');
  const fq = m => A4 * 2 ** ((m - 69) / 12), dec = v => v.toFixed(1).replace('.', ',');
  const T = { on: false, ctx: null, an: null, buf: null, stream: null, hist: [], last: 0, hit: 0, prev: 0, note: null, cents: 0, shown: 0, raf: 0, lock: null, cur: null, osc: null };
  const strs = () => inst.t.length ? inst.t[tj][1] : null;
  const drawTop = () => { $t('.tinst b').textContent = inst.n; $t('.tinst small').textContent = inst.t.length ? inst.t[tj][0] + ' · La ' + A4 + ' Hz' : 'Toutes les notes · La ' + A4 + ' Hz'; $t('.tauto').classList.toggle('on', T.lock == null); $t('.tauto').classList.toggle('hidden', !strs()); $t('.tplay').classList.toggle('hidden', !strs() && T.cur == null); };
  const drawHead = () => { const st = strs(); html($t('.thead'), st ? headSVG(st, inst.id) : ''); sh.classList.toggle('chrom', !st); markStr(); };
  const markStr = () => { sh.querySelectorAll('[data-s]').forEach(b => { const j = +b.dataset.s; b.classList.toggle('on', j === T.cur); b.classList.toggle('lock', j === T.lock); }); sh.querySelectorAll('[data-ps]').forEach(x => x.classList.toggle('on', +x.dataset.ps === T.cur)); };
  const reset = msg => { T.hist = []; T.hit = 0; T.note = null; T.cents = T.shown = 0; if (T.lock == null) T.cur = null; el.classList.remove('ok', 'lo', 'hi'); el.classList.add('idle'); $t('.tnote b').textContent = T.cur != null ? midiName(strs()[T.cur]) : '–'; $t('.tnote sub').textContent = T.cur != null ? octOf(strs()[T.cur]) : ''; $t('.ttgt').innerHTML = T.cur != null ? dec(fq(strs()[T.cur])) : '&nbsp;'; $t('.thz').textContent = '–'; $t('.tdir').textContent = msg; needle(0); markStr(); drawTop(); };
  const needle = c => { const a = Math.max(-90, Math.min(90, c * 1.8)); $t('.tneedle').setAttribute('transform', `rotate(${a.toFixed(2)} 160 160)`); $t('.twedge').setAttribute('d', Math.abs(a) < 0.5 ? '' : `M160 160 L${tPt(a < 0 ? a : 0, 140)} A140 140 0 0 1 ${tPt(a < 0 ? 0 : a, 140)} Z`); };
  drawTop(); drawHead();
  // choix de l'instrument et de l'accordage
  const drawPick = () => html($t('.tpick'), `<small>Instrument</small><div class="tpi tpinst">${INSTR.map(x => `<button type="button" data-in="${x.id}" class="${x === inst ? 'on' : ''}"><span class="tpic">${x.t.length ? headSVG(x.t[0][1], x.id, 1) : chromIcon}</span><b>${esc(x.n.replace(/ \d cordes/, ''))}</b><em>${x.t.length ? x.t[0][1].length + ' cordes' : 'toutes les notes'}</em></button>`).join('')}</div>`
    + (inst.t.length > 1 ? `<small>Accordage</small><div class="tpi">${inst.t.map((x, j) => `<button type="button" data-tj="${j}" class="${j === tj ? 'on' : ''}">${esc(x[0])}<em>${x[1].map(midiName).join(' ')}</em></button>`).join('')}</div>` : '')
    + `<small>Référence</small><div class="tpref"><button type="button" data-a4="-1">−</button><b>La = ${A4} Hz</b><button type="button" data-a4="1">+</button></div><button type="button" class="ok tpok">OK</button>`);
  $t('.tinst').onclick = () => { const p = $t('.tpick'); p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) { drawPick(); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
  sh.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.in) { inst = INSTR.find(x => x.id === b.dataset.in); tj = Math.min(+pref('tunTun:' + inst.id, '0') || 0, Math.max(0, inst.t.length - 1)); setPref('tunInst', inst.id); T.lock = null; drawHead(); drawPick(); reset(T.on ? 'Joue une note' : 'Touche « Activer le micro »'); haptic(); }
    else if (b.dataset.tj) { tj = +b.dataset.tj; setPref('tunTun:' + inst.id, String(tj)); T.lock = null; drawHead(); drawPick(); reset(T.on ? 'Joue une corde' : 'Touche « Activer le micro »'); haptic(); }
    else if (b.dataset.a4) { A4 = Math.max(430, Math.min(450, A4 + +b.dataset.a4)); setPref('tunerA4', String(A4)); drawPick(); drawTop(); }
    else if (b.classList.contains('tpok')) $t('.tpick').classList.add('hidden');
    else if (b.dataset.s != null) { const j = +b.dataset.s; T.lock = T.lock === j ? null : j; T.cur = T.lock != null ? j : T.cur; reset(T.lock != null ? 'Corde verrouillée : joue-la (⚡ pour revenir en auto)' : 'Détection automatique'); if (T.lock != null) playRef(strs()[j]); haptic(); }
    else if (b.classList.contains('tauto')) { T.lock = null; reset('Détection automatique'); haptic(); }
    else if (b.classList.contains('tplay')) { const st = strs(), m = st && T.cur != null ? st[T.cur] : T.note; if (m != null) playRef(m); else toast('Choisis une corde (touche-la) ou joue une note d\'abord'); }
  });
  // note de référence (son doux, 1,8 s), coupée si le micro écoute
  const playRef = m => {
    if (T.on) return;
    try { const AC = window.AudioContext || window.webkitAudioContext, c = T.rctx || (T.rctx = new AC()); if (c.state === 'suspended') c.resume();
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), t0 = c.currentTime, f = fq(m) * (m < 40 ? 2 : 1);
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f / (m < 40 ? 2 : 1); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.25, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.8);
      o.connect(g); o2.connect(g); g.connect(c.destination); o.start(t0); o2.start(t0); o.stop(t0 + 1.85); o2.stop(t0 + 1.85);
    } catch (e) {}
  };
  const loop = t => {
    if (!T.on) return; T.raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (t - (T.prev || t)) / 1000); T.prev = t; const live = T.hit && t - T.hit < 1500;
    if (live) { T.shown += (T.cents - T.shown) * Math.min(1, dt * 9); needle(Math.max(-50, Math.min(50, T.shown))); }
    el.classList.toggle('idle', !live);
    if (t - T.last < 45) return; T.last = t;
    T.an.getFloatTimeDomainData(T.buf); const r = pitchDetect(T.buf, T.ctx.sampleRate);
    if (!r || r.f < 27 || r.f > 1200) { if (t - T.hit > 250) T.hist = []; return; }
    let mf = 69 + 12 * Math.log2(r.f / A4);
    const st = strs();
    // cordes graves : le micro du téléphone capte souvent l'octave (harmonique 2) → ramené sur la corde
    if (st) { const near = x => Math.min(...st.map(m => Math.abs(m - x))); const ref = T.lock != null ? x => Math.abs(st[T.lock] - x) : near;
      for (const k of [-12, 12, -24]) if (ref(mf) > 1.5 && ref(mf + k) < 1.2) { mf += k; break; } }
    if (T.hist.length && Math.abs(mf - T.hist[T.hist.length - 1]) > 0.7) T.hist = [];
    T.hist.push(mf); if (T.hist.length > 7) T.hist.shift(); if (T.hist.length < 2 && !T.hit) return;
    const md = [...T.hist].sort((a, b) => a - b)[T.hist.length >> 1];
    let tgt;
    if (st) { let jb = T.lock; if (jb == null) { jb = 0; st.forEach((m, j) => { if (Math.abs(m - md) < Math.abs(st[jb] - md)) jb = j; }); } tgt = st[jb]; if (T.cur !== jb) { T.cur = jb; markStr(); } }
    else { if (T.note == null || Math.abs(md - T.note) > 0.6) T.note = Math.round(md); tgt = T.note; }
    const c = (md - tgt) * 100, ok = Math.abs(c) <= 3; if (!T.hit || Math.abs(c - T.cents) > 25) T.shown = c; T.cents = c; T.hit = t;
    $t('.tnote b').textContent = midiName(tgt); $t('.tnote sub').textContent = octOf(tgt); $t('.ttgt').textContent = dec(fq(tgt));
    $t('.thz').textContent = dec(fq(md)) + ' Hz';
    el.classList.toggle('ok', ok); el.classList.toggle('lo', !ok && c < 0); el.classList.toggle('hi', !ok && c > 0);
    $t('.tdir').textContent = ok ? '✓ Juste' : Math.abs(c) > 50 ? (c < 0 ? 'Beaucoup trop bas : accorder plus aigu' : 'Beaucoup trop haut : accorder plus grave') : (c < 0 ? 'Accorder plus aigu' : 'Accorder plus grave') + ' · ' + (c > 0 ? '+' : '−') + Math.abs(Math.round(c)) + ' cents';
    if (ok && !T.okAt) { T.okAt = t; haptic(); } else if (!ok) T.okAt = 0;
  };
  const stop = () => {
    if (!T.on) return; T.on = false; cancelAnimationFrame(T.raf);
    try { T.stream && T.stream.getTracks().forEach(x => x.stop()); } catch (e) {}
    acClose(T.ctx); // micro et moteur son libérés (écouteurs Bluetooth)
    T.ctx = T.stream = null; audioSess('playback'); $t('.tmic').textContent = '🎤 Activer le micro'; keepAwake(awakeWanted()); reset('Touche « Activer le micro »');
  };
  $t('.tmic').onclick = async () => {
    if (T.on) { stop(); return; }
    if (rec) { toast('Un enregistrement est en cours : arrête-le d\'abord.'); return; }
    try {
      audioSess('play-and-record');
      T.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); T.stream.__keep = 1;
      const AC = window.AudioContext || window.webkitAudioContext; T.ctx = new AC();
      const src = T.ctx.createMediaStreamSource(T.stream), hp = T.ctx.createBiquadFilter(), lp = T.ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 22; lp.type = 'lowpass'; lp.frequency.value = 1500;
      T.an = T.ctx.createAnalyser(); T.an.fftSize = 8192; src.connect(hp); hp.connect(lp); lp.connect(T.an);
      T.buf = new Float32Array(T.an.fftSize); T.on = true; T.prev = 0; $t('.tmic').textContent = '■ Arrêter le micro'; keepAwake(true); reset(strs() ? 'Joue une corde' : 'Joue une note');
      T.raf = requestAnimationFrame(loop); haptic();
    } catch (e) { toast('Accès au micro refusé ou indisponible.'); stop(); }
  };
  // fermer la fenêtre coupe le micro
  new MutationObserver((ms, ob) => { if (!sh.isConnected) { stop(); acClose(T.rctx); ob.disconnect(); } }).observe(document.body, { childList: true });
  return sh;
}
// Cadran : angle −90° (gauche, −50 cents) à +90° (droite, +50 cents), centre (160,160)
function tPt(a, r) { const t = (a - 90) * Math.PI / 180; return (160 + r * Math.cos(t)).toFixed(1) + ' ' + (160 + r * Math.sin(t)).toFixed(1); }
function tArc(a, b, r) { return `M${tPt(a, r)} A${r} ${r} 0 0 1 ${tPt(b, r)}`; }
function tTicks() {
  let s = '';
  for (let c = -50; c <= 50; c += 5) { const a = c * 1.8, big = c % 10 === 0; s += `<path class="ttk${big ? ' big' : ''}" d="M${tPt(a, 132)} L${tPt(a, big ? 120 : 125)}"/>`; if (c % 20 === 10 || c === 0) continue; if (big && c % 20 === 0) s += `<text x="${tPt(a, 104).split(' ')[0]}" y="${+tPt(a, 104).split(' ')[1] + 4}">${c > 0 ? '+' + c : c < 0 ? '−' + -c : ''}</text>`; }
  return s;
}
const octOf = m => String(Math.floor(m / 12) - 1);
// Tête de manche dessinée selon l'instrument : cordes graves à gauche (de bas en haut),
// aiguës à droite (de haut en bas). mini = vignette pour le choix de l'instrument.
const HEADS = {
  gtr: { wood: ['#d9a35f', '#a8692e'], edge: '#f1d2a4', face: '#2a1d16', wN: 40, hw: 44, asym: 0, crown: 'book', gap: 48 },
  b4: { wood: ['#8a5a3c', '#5c3824'], edge: '#d7ab90', face: 0, wN: 40, hw: 40, asym: 1, crown: 'horn', gap: 54 },
  b5: { wood: ['#9b6b4e', '#66402b'], edge: '#ddb39a', face: 0, wN: 44, hw: 46, asym: 1, crown: 'horn', gap: 50 },
  b6: { wood: ['#a57a62', '#6f4a35'], edge: '#e0b49d', face: 0, wN: 48, hw: 50, asym: 1, crown: 'horn', gap: 50 },
  uke: { wood: ['#e2b57a', '#b98245'], edge: '#f6dcb4', face: 0, wN: 34, hw: 36, asym: 0, crown: 'round', gap: 48 }
};
function headSVG(st, id, mini) {
  const D = HEADS[id] || HEADS.gtr, n = st.length, L = Math.ceil(n / 2), R = n - L, rows = Math.max(L, R);
  const top = 22, gap = D.gap, y0 = top + 40, H = y0 + (rows - 1) * gap + 62, W = 200, cx = 100, hw = D.hw, wN = D.wN;
  const y = k => y0 + k * gap;
  // bords de la tête : symétrique (guitare, ukulélé) ou décalée avec une corne en haut à droite (basses)
  const lx = k => cx - hw + (D.asym ? k * 2 : 0), rx = k => cx + hw - (D.asym ? (rows - 1 - k) * 3 + 6 : 0);
  const yb = y(rows - 1) + 20;
  let body;
  if (D.crown === 'horn') body = `M${cx - wN / 2} ${H} C${cx - wN / 2} ${H - 26} ${lx(rows - 1)} ${yb + 18} ${lx(rows - 1)} ${yb} L${lx(0)} ${top + 26} Q${lx(0)} ${top + 10} ${lx(0) + 16} ${top + 8} L${cx + hw - 6} ${top - 8} Q${cx + hw + 10} ${top - 10} ${cx + hw + 6} ${top + 16} L${rx(rows - 1)} ${yb} C${rx(rows - 1)} ${yb + 18} ${cx + wN / 2} ${H - 26} ${cx + wN / 2} ${H} Z`;
  else if (D.crown === 'book') body = `M${cx - wN / 2} ${H} C${cx - wN / 2} ${H - 22} ${cx - hw} ${yb + 14} ${cx - hw} ${yb} L${cx - hw - 3} ${top + 18} Q${cx - hw - 3} ${top + 2} ${cx - hw + 14} ${top + 2} Q${cx - 18} ${top} ${cx} ${top + 12} Q${cx + 18} ${top} ${cx + hw - 14} ${top + 2} Q${cx + hw + 3} ${top + 2} ${cx + hw + 3} ${top + 18} L${cx + hw} ${yb} C${cx + hw} ${yb + 14} ${cx + wN / 2} ${H - 22} ${cx + wN / 2} ${H} Z`;
  else body = `M${cx - wN / 2} ${H} C${cx - wN / 2} ${H - 18} ${cx - hw} ${yb + 12} ${cx - hw} ${yb} L${cx - hw} ${top + 22} C${cx - hw} ${top - 4} ${cx - 14} ${top - 4} ${cx} ${top + 8} C${cx + 14} ${top - 4} ${cx + hw} ${top - 4} ${cx + hw} ${top + 22} L${cx + hw} ${yb} C${cx + hw} ${yb + 12} ${cx + wN / 2} ${H - 18} ${cx + wN / 2} ${H} Z`;
  const lo = Math.min(...st), hi = Math.max(...st), sw = m => (hi > lo ? 1.1 + 2.4 * (hi - m) / (hi - lo) : 1.6) * (id[0] === 'b' ? 1.15 : 1);
  const nx = j => cx - wN / 2 + 6 + (wN - 12) * (n > 1 ? j / (n - 1) : .5);
  const g = 'tw' + id; let pegs = '', strings = '', btn = '';
  const order = [...Array(L).keys()].reverse().map(j => ({ j, side: -1 })).concat([...Array(R).keys()].map(k => ({ j: L + k, side: 1 })));
  order.forEach(({ j, side }, idx) => {
    const k = side < 0 ? idx : idx - L, py = y(k), ex = side < 0 ? lx(k) : rx(k), px = side < 0 ? ex + 22 : ex - 22, wx = ex + side * 30;
    pegs += `<g class="hpeg" data-ps="${j}"><rect x="${Math.min(ex, ex + side * 14)}" y="${py - 3}" width="14" height="6" rx="2" class="hshaft"/><path d="M${wx - side * 14} ${py} C${wx - side * 8} ${py - 15} ${wx + side * 14} ${py - 17} ${wx + side * 17} ${py} C${wx + side * 14} ${py + 17} ${wx - side * 8} ${py + 15} ${wx - side * 14} ${py} Z"/><circle cx="${ex + side * 2}" cy="${py}" r="5" class="hbush"/></g>`;
    strings += `<line class="hstr" data-ps="${j}" x1="${px}" y1="${py}" x2="${nx(j)}" y2="${H}" stroke-width="${sw(st[j]).toFixed(2)}"/><circle class="hpost" data-ps="${j}" cx="${px}" cy="${py}" r="6.5"/>`;
    if (!mini) btn += `<button type="button" class="tsb ${side < 0 ? 'l' : 'r'}" data-s="${j}" style="top:${(py / (H + 34) * 100).toFixed(1)}%">${esc(midiName(st[j]))}<sub>${octOf(st[j])}</sub></button>`;
  });
  const frets = [10, 30].map(d => `<rect class="hfret" x="${cx - wN / 2 - 1}" y="${H + d}" width="${wN + 2}" height="2.2"/>`).join('');
  const svg = `<svg class="hsvg" viewBox="0 0 ${W} ${H + 34}" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="${D.wood[0]}"/><stop offset=".55" stop-color="${D.wood[1]}"/><stop offset="1" stop-color="${D.wood[0]}"/></linearGradient><linearGradient id="${g}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    ${pegs}<path class="hbody" d="${body}" fill="url(#${g})" stroke="${D.edge}"/>${D.face ? `<path d="${body}" fill="${D.face}" opacity=".55" transform="translate(${cx} ${H}) scale(.9) translate(${-cx} ${-H})"/>` : ''}<path d="${body}" fill="url(#${g}s)"/>
    ${id === 'uke' ? '' : `<path class="htruss" d="M${cx - 7} ${H - 22} Q${cx} ${H - 32} ${cx + 7} ${H - 22} L${cx + 9} ${H - 8} L${cx - 9} ${H - 8} Z"/>`}
    <rect class="hneck" x="${cx - wN / 2}" y="${H}" width="${wN}" height="34"/>${frets}<circle class="hdot" cx="${cx}" cy="${H + 20}" r="2.6"/><rect class="hnut" x="${cx - wN / 2 - 1}" y="${H - 4}" width="${wN + 2}" height="6" rx="1.5"/>${strings}</svg>`;
  return mini ? svg : `<div class="thwrap" style="height:min(36vh,${Math.round((H + 34) * 1.05)}px)">${svg}${btn}</div>`;
}
const chromIcon = '<svg class="hsvg" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="78" fill="#1f2a3a" stroke="#2f8cf0" stroke-width="6"/><path d="M118 52v76a22 18 0 1 1-10-15V64l-34 8v66a22 18 0 1 1-10-15V60z" fill="#eef0f4"/></svg>';
// Champs date et heure : affichage à la française (jj/mm/aaaa, 24 h) quel que soit le réglage de
// langue du téléphone. Le champ d'origine reste dessous (calendrier et roue du téléphone), seul le
// texte affiché est remplacé ; pendant la saisie au clavier (ordinateur), le champ normal réapparaît.
const FR_DONE = new WeakSet(), VALUE_DESC = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
function frField(inp) {
  if (FR_DONE.has(inp) || !inp.parentNode) return; FR_DONE.add(inp);
  const wrap = document.createElement('span'), lab = document.createElement('span');
  wrap.className = 'frdt'; lab.className = 'frv'; lab.setAttribute('aria-hidden', 'true');
  inp.parentNode.insertBefore(wrap, inp); wrap.append(inp, lab);
  const show = () => {
    const v = VALUE_DESC.get.call(inp), date = inp.type === 'date';
    lab.textContent = v ? (date ? v.split('-').reverse().join('/') : v.slice(0, 5)) : (date ? 'jj/mm/aaaa' : '--:--');
    wrap.classList.toggle('frnone', !v);
  };
  try { Object.defineProperty(inp, 'value', { configurable: true, get() { return VALUE_DESC.get.call(this); }, set(x) { VALUE_DESC.set.call(this, x); show(); } }); } catch (e) {}
  inp.addEventListener('input', show); inp.addEventListener('change', show); show();
}
const frFields = root => root.querySelectorAll && root.querySelectorAll('input[type=date],input[type=time]').forEach(frField);
frFields(document);
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) frFields(n); }).observe(document.body, { childList: true });
undoStack = []; // le démarrage n'est pas une action à annuler
await loadDocs();
applyTheme(true); applyTextSize();
applySeason(); render(); recFabSync(); requestAnimationFrame(() => setTimeout(syncBarColor)); setTimeout(() => slimDocs().catch(e => console.warn('allègement', e)), 9000); rehBadge(); wildBadge(); setTimeout(() => recoverRec().catch(() => {}), 3000);
splashOff();
if (!pref('fabShone', '')) { setPref('fabShone', '1'); $('#new').classList.add('shine'); setTimeout(() => $('#new').classList.remove('shine'), 4200); }
if (!pref('toured', '') && !songs.size && !sets.size && !(await allNotes()).length && !roToken) setTimeout(tourSheet, 600);
else if (!roToken) {
  const ouv = (location.hash.match(/ouvrir=([^&]+)/) || [])[1];
  if (ouv) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} setTimeout(() => openFromNotif(decodeURIComponent(ouv)), 600); }
  else { setTimeout(newsCheck, 1200); if (!new URLSearchParams(location.search).has('rec') && !location.hash.slice(1)) setTimeout(() => resumeOffer().catch(() => {}), 900); }
}
setTimeout(() => pushRefresh().catch(() => {}), 4000);
openRecLink(); // ouverte par le raccourci « Note vocale »
if (sb) {
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') setTimeout(() => newPasswordSheet('Choisis ton nouveau mot de passe'), 300);
    // Jeton pas encore renouvelé (réseau absent ou trop lent) : le compte reste reconnu, les échanges reprendront tout seuls
    if (!session && ev !== 'SIGNED_OUT' && savedUser()) { syncUI(); return; }
    const was = user && user.id, before = authFor; user = session ? session.user : null; const id = authFor = user ? user.id : null;
    // Lien d'invitation ouvert sans être connecté : on explique et on ouvre la connexion
    if (!user && pref('pendingJoin', '') && !document.querySelector('.sheet:not(.ytminimode):not(.floatmini)')) {
      setTimeout(() => { cloudSheet(); toast('Pour rejoindre l\'équipe, crée ton compte (ou connecte-toi). L\'invitation s\'ouvrira ensuite.'); }, 400);
    }
    if (id === was && id === before) { syncUI(); return; }
    live();
    if (user) {
      for (const f of linkCbs.splice(0)) f();
      if (id !== was) refreshUI(true);
      loadTeams(true).then(() => { checkPendingJoin(); setTimeout(() => adminDaily().catch(() => {}), 5000); }); sync(true).then(() => roleLink()).catch(() => {});
    } else {
      // déconnexion voulue ; sinon (jeton refusé), l'équipe reste affichée : ce qui est sur l'appareil doit rester utilisable
      if (leaving) { teams = []; members = []; space = ''; setPref('space', ''); }
      else if (was) toast('Ta connexion a expiré sur cet appareil : reconnecte-toi (☁️). Rien n\'est perdu.');
      leaving = false;
      refreshUI(true);
    }
    syncUI();
  });
  let day0 = todayISO();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    noteGen++; syncSoon(100);
    if (!rtOk || Date.now() - teamsAt > 5 * 60000) loadTeams();
    if (day0 !== todayISO()) { day0 = todayISO(); refreshUI(true); } // nouveau jour : « Aujourd'hui », « Demain »…
  });
  addEventListener('online', () => { if (user && !linked()) sb.auth.getSession().catch(() => {}); syncSoon(100); }); addEventListener('offline', syncUI);
  // Chaque minute ; toutes les 3 min seulement quand le temps réel est branché (il apporte tout aussitôt)
  setInterval(() => { if (!document.hidden && (!rtOk || syncErr || audioErr || Date.now() - pulledAt > 170000)) sync(); }, 60000);
} else checkPendingJoin();
document.addEventListener('click', e => { if (e.target.closest('[data-nretry]')) { haptic(); renderTab(); } });
syncUI();
})();
