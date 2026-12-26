CITY ESTATE: BLYTH EDITION • Web / PWA • 0.1.2
Created by Christos A. Kazantzoglou • CK My Apps

Αποσυμπίεσε το ZIP και άνοιξε το index.html για τοπικό παιχνίδι.
Για εγκατάσταση PWA άνοιξε τη φιλοξενούμενη έκδοση μέσω HTTPS.
Στο iPhone επίλεξε Κοινοποίηση > Προσθήκη στην οθόνη Αφετηρίας.
Το City Estate Original ανοίγει πρώτα μια περιγραφή. Το δεύτερο κουμπί
ανοίγει το αρχικό παιχνίδι σε ξεχωριστή καρτέλα.
Οι σύνδεσμοι Google Maps και το online παιχνίδι χρειάζονται δίκτυο.

Local play • Extract the archive and open index.html. Keep all assets beside it.
Blyth only • 32 spaces, 21 properties, 2 transport hubs, GBP, 20 events.
Prices, events and board order are fictional. Maps open externally.
2–4 players • computer or pass-and-play • Classic or 15-round Quick.
Separate local saves, settings and statistics. EN / EL.
Original menu music, sound effects and donation options retained.

Static PWA • Serve index.html, manifest.webmanifest, sw.js and the
PNG, WebP and MP3 assets together under a dedicated HTTPS path.
Use a separate path or hostname from the original game. The manifest and
service worker resolve files relative to the game directory. Local play
works offline after cache installation. Direct file opening cannot install a PWA.

Online • The server source and wrangler.toml are for a dedicated Cloudflare
Worker at the root of its own hostname. The ROOMS binding uses EstateRoom.
ONLINE opens https://city-estate-blyth.ckmyapps-cityestate.workers.dev/?online=1
Tests from this directory with Node 22+:
node server/test-blyth.mjs
node server/test.mjs
node server/test-pwa.mjs
