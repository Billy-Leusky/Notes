"""Clé de signature de l'app, calculée à partir de la phrase secrète CLE_ANDROID (secret GitHub) : toujours la même, rien d'autre à garder.
Android n'accepte une mise à jour que si elle est signée avec la même clé ; sinon il faut désinstaller.
Usage : CLE_ANDROID='…' CLE_PASS='…' python3 cle.py cle.p12   (n'écrit que ce fichier, protégé par CLE_PASS ; affiche l'empreinte publique)"""
import base64, hashlib, math, os, subprocess, sys, tempfile, unicodedata

def der(tag, *parts):
    b = b''.join(parts); n = len(b)
    return bytes([tag]) + (bytes([n]) if n < 128 else (lambda l: bytes([128 + len(l)]) + l)(n.to_bytes((n.bit_length() + 7) // 8, 'big'))) + b
def entier(n): return der(2, n.to_bytes(n.bit_length() // 8 + 1, 'big'))
def oid(h): return der(6, bytes.fromhex(h))
SHA256_RSA = der(0x30, oid('2a864886f70d01010b'), der(5)); E = 65537
PETITS = [p for p in range(3, 2000, 2) if all(p % q for q in range(3, int(p ** .5) + 1, 2))]

def premier(graine, nom, bits=1536):
    """Premier nombre premier d'une suite fixée par la graine : même phrase, même nombre, quelle que soit la machine."""
    def tire(quoi): return int.from_bytes(hashlib.shake_256(graine + nom + quoi).digest(bits // 8), 'big')
    i = 0
    while True:
        c = tire(b'n%d' % i) | 1 | 3 << (bits - 2); i += 1
        if any(c % p == 0 for p in PETITS) or math.gcd(c - 1, E) != 1: continue
        d, s = c - 1, 0
        while d % 2 == 0: d //= 2; s += 1
        def temoin(k):  # Miller-Rabin
            x = pow(tire(b't%d' % k) % (c - 3) + 2, d, c)
            if x in (1, c - 1): return True
            for _ in range(s - 1):
                x = x * x % c
                if x == c - 1: return True
            return False
        if all(temoin(k) for k in range(40)): return c

def cle(phrase):
    phrase = unicodedata.normalize('NFC', phrase).strip()
    if len(phrase) < 20: raise SystemExit('La phrase du secret CLE_ANDROID est trop courte : 20 caractères au moins.')
    g = hashlib.scrypt(phrase.encode(), salt=b'app.setsnotes signature v1', n=1 << 17, r=8, p=4, maxmem=1 << 29, dklen=64)
    p, q = sorted((premier(g, b'p'), premier(g, b'q')), reverse=True); n = p * q; d = pow(E, -1, math.lcm(p - 1, q - 1))
    prive = der(0x30, *map(entier, (0, n, E, d, p, q, d % (p - 1), d % (q - 1), pow(q, -1, p))))
    pub = der(0x30, entier(n), entier(E)); nom = der(0x30, der(0x31, der(0x30, oid('550403'), der(12, 'Sets & Notes'.encode()))))
    tbs = der(0x30, der(0xa0, entier(2)), entier(1), SHA256_RSA, nom, der(0x30, der(0x17, b'260101000000Z'), der(0x18, b'20760101000000Z')), nom,
              der(0x30, der(0x30, oid('2a864886f70d010101'), der(5)), der(3, b'\0' + pub)),
              der(0xa3, der(0x30, der(0x30, oid('551d0e'), der(4, der(4, hashlib.sha1(pub).digest()))))))
    h = der(0x30, der(0x30, oid('608648016503040201'), der(5)), der(4, hashlib.sha256(tbs).digest())); k = (n.bit_length() + 7) // 8
    sig = pow(int.from_bytes(b'\0\1' + b'\xff' * (k - len(h) - 3) + b'\0' + h, 'big'), d, n).to_bytes(k, 'big')
    return prive, der(0x30, tbs, SHA256_RSA, der(3, b'\0' + sig))

def pem(nom, b): return '-----BEGIN %s-----\n%s-----END %s-----\n' % (nom, base64.encodebytes(b).decode(), nom)
if __name__ == '__main__':
    prive, cert = cle(os.environ.get('CLE_ANDROID', '')); sortie = os.path.abspath(sys.argv[1])
    with tempfile.TemporaryDirectory() as t:
        os.chmod(t, 0o700); open(t + '/x.pem', 'w').write(pem('RSA PRIVATE KEY', prive) + pem('CERTIFICATE', cert))
        subprocess.run(['openssl', 'pkcs12', '-export', '-in', t + '/x.pem', '-out', sortie, '-name', 'cle', '-passout', 'env:CLE_PASS'], check=True)
    os.chmod(sortie, 0o600); print(':'.join('%02X' % b for b in hashlib.sha256(cert).digest()))
