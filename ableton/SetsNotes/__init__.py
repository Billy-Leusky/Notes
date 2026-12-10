# Sets & Notes — script de contrôle pour Ableton Live 12 (Mac)
#
# Laisse l'app Sets & Notes (ouverte dans Chrome sur le même Mac) piloter Live par le bus IAC :
# lancer un chant (scène ou repère), lecture / stop, tempo, couper une piste (clic, guide…),
# et renvoie à l'app l'état de Live (scènes, repères, pistes, tempo, position) pour qu'elle suive.
#
# Installation : copier le dossier « SetsNotes » dans
#   Musique › Ableton › User Library › Remote Scripts
# puis, dans Live › Réglages › Link, Tempo et MIDI : Surface de contrôle « SetsNotes »,
# Entrée et Sortie « Gestionnaire IAC (Bus 1) ».
#
# Messages : SysEx F0 7D 53 4E <sens> <n° message> <morceau> <nb morceaux> <JSON ASCII> F7
#   sens 1 = app → Live, 2 = Live → app (chacun ignore ce qu'il a lui-même envoyé sur le bus).

import json

from _Framework.ControlSurface import ControlSurface

MAN = (0x7D, 0x53, 0x4E)
TO_LIVE = 0x01
TO_APP = 0x02
CHUNK = 200
VERSION = 1


def create_instance(c_instance):
    return SetsNotes(c_instance)


class SetsNotes(ControlSurface):

    def __init__(self, c_instance):
        ControlSurface.__init__(self, c_instance)
        self._parts = {}
        self._queue = [{'op': 'hello', 'v': VERSION}]
        self._dirty = True
        self._tick = 0
        self._msg_id = 0
        self._scene_cbs = []
        s = self.song()
        s.add_tempo_listener(self._mark)
        s.add_is_playing_listener(self._mark)
        s.add_scenes_listener(self._scenes_changed)
        s.add_tracks_listener(self._mark)
        s.add_cue_points_listener(self._mark)
        s.add_signature_numerator_listener(self._mark)
        self._watch_scenes()
        self.show_message('Sets & Notes : prêt')

    def disconnect(self):
        s = self.song()
        for name, cb in (('tempo', self._mark), ('is_playing', self._mark), ('scenes', self._scenes_changed),
                         ('tracks', self._mark), ('cue_points', self._mark), ('signature_numerator', self._mark)):
            try:
                if getattr(s, name + '_has_listener')(cb):
                    getattr(s, 'remove_' + name + '_listener')(cb)
            except Exception:
                pass
        self._unwatch_scenes()
        ControlSurface.disconnect(self)

    # ---- écoute de Live ----
    def _mark(self):
        self._dirty = True

    def _scenes_changed(self):
        self._watch_scenes()
        self._dirty = True

    def _unwatch_scenes(self):
        for sc, trig in self._scene_cbs:
            try:
                if sc.is_triggered_has_listener(trig):
                    sc.remove_is_triggered_listener(trig)
                if sc.name_has_listener(self._mark):
                    sc.remove_name_listener(self._mark)
            except Exception:
                pass
        self._scene_cbs = []

    def _watch_scenes(self):
        self._unwatch_scenes()
        for i, sc in enumerate(self.song().scenes):
            def trig(i=i, sc=sc):
                try:
                    if sc.is_triggered:
                        self._queue.append({'op': 'fired', 'i': i, 'n': sc.name})
                except Exception:
                    pass
            try:
                sc.add_is_triggered_listener(trig)
                sc.add_name_listener(self._mark)
                self._scene_cbs.append((sc, trig))
            except Exception:
                pass

    def update_display(self):
        ControlSurface.update_display(self)
        q, self._queue = self._queue, []
        for ev in q:
            self._send(ev)
        if self._dirty:
            self._dirty = False
            self._send(self._state())
        s = self.song()
        if s.is_playing:
            self._tick += 1
            if self._tick >= 3:  # ~ toutes les 0,3 s
                self._tick = 0
                self._send({'op': 'pos', 'b': round(s.current_song_time, 2)})

    def _state(self):
        s = self.song()
        scenes = []
        for sc in s.scenes:
            t = 0
            try:
                if getattr(sc, 'tempo_enabled', True):
                    t = float(getattr(sc, 'tempo', 0) or 0)
            except Exception:
                t = 0
            scenes.append({'n': sc.name, 't': t if t > 0 else 0})
        cues = sorted(s.cue_points, key=lambda c: c.time)
        tracks = []
        for tr in s.tracks:
            try:
                tracks.append({'n': tr.name, 'm': bool(tr.mute)})
            except Exception:
                tracks.append({'n': tr.name, 'm': False})
        return {'op': 'state', 'v': VERSION, 'tempo': round(s.tempo, 2), 'playing': bool(s.is_playing),
                'sig': [s.signature_numerator, s.signature_denominator],
                'scenes': scenes, 'cues': [{'n': c.name, 'b': c.time} for c in cues], 'tracks': tracks}

    # ---- messages ----
    def _send(self, obj):
        data = json.dumps(obj, ensure_ascii=True, separators=(',', ':')).encode('ascii')
        self._msg_id = (self._msg_id + 1) % 128
        parts = [data[i:i + CHUNK] for i in range(0, len(data), CHUNK)] or [b'']
        n = len(parts)
        if n > 127:
            return
        for k, p in enumerate(parts):
            self._send_midi((0xF0,) + MAN + (TO_APP, self._msg_id, k, n) + tuple(p) + (0xF7,))

    def receive_midi(self, midi_bytes):
        if midi_bytes and midi_bytes[0] == 0xF0:
            self.handle_sysex(midi_bytes)
            return
        ControlSurface.receive_midi(self, midi_bytes)

    def handle_sysex(self, midi_bytes):
        b = tuple(midi_bytes)
        if len(b) < 9 or b[1:4] != MAN or b[4] != TO_LIVE:
            return
        mid, k, n = b[5], b[6], b[7]
        if k == 0:
            self._parts[mid] = {}
        buf = self._parts.setdefault(mid, {})
        buf[k] = bytes(b[8:-1])
        if len(buf) < n:
            return
        del self._parts[mid]
        try:
            msg = json.loads(b''.join(buf[i] for i in range(n)).decode('ascii'))
        except Exception:
            return
        try:
            self._do(msg)
        except Exception as e:
            self.log_message('Sets & Notes : ' + repr(e))

    def _do(self, m):
        s = self.song()
        op = m.get('op')
        if op == 'hello':
            self._queue.append({'op': 'hello', 'v': VERSION})
            self._dirty = True
        elif op == 'ping':
            self._queue.append({'op': 'pong'})
        elif op == 'state':
            self._dirty = True
        elif op == 'play':
            s.start_playing()
        elif op == 'cont':
            s.continue_playing()
        elif op == 'stop':
            s.stop_playing()
        elif op == 'stopclips':
            s.stop_all_clips()
        elif op == 'tempo':
            s.tempo = max(20.0, min(999.0, float(m['v'])))
        elif op == 'scene':
            scenes = list(s.scenes)
            i = int(m['i'])
            if 0 <= i < len(scenes):
                if m.get('tempo'):
                    s.tempo = max(20.0, min(999.0, float(m['tempo'])))
                scenes[i].fire()
                self.show_message('Sets & Notes : scène « %s »' % scenes[i].name)
        elif op == 'cue':
            cues = sorted(s.cue_points, key=lambda c: c.time)
            i = int(m['i'])
            if 0 <= i < len(cues):
                c = cues[i]
                if m.get('tempo'):
                    s.tempo = max(20.0, min(999.0, float(m['tempo'])))
                try:
                    s.back_to_arranger = False
                except Exception:
                    pass
                if s.is_playing:
                    c.jump()
                else:
                    s.current_song_time = c.time
                    s.continue_playing()
                self.show_message('Sets & Notes : repère « %s »' % c.name)
        elif op == 'mute':
            tracks = list(s.tracks)
            i = int(m['i'])
            if 0 <= i < len(tracks):
                tracks[i].mute = bool(m.get('v'))
                self._dirty = True
