# Becak Malam: Antar Penumpang, Kejar Setoran

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/abdulkemal76-tech/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/abdulkemal76-tech/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Game arcade pasar malam Indonesia untuk lomba make.fun **"Make the best arcade game"**. Kayuh becakmu melewati pasar malam yang ramai: jemput penumpang di kios yang menyala, antar mereka sebelum sabarnya habis, dan kejar setoran tiap malam.

## Cara main

- **WASD / Panah** — mengayuh becak
- **Spasi** — bel becak (mengusir kerumunan)
- **R** — restart instan
- **Klik mouse** — tombol menu

Jemput penumpang di kios yang menyala, antar ke tujuannya sebelum patience meter habis. Antar beruntun selagi rantai masih panas untuk melipatgandakan ongkos (x2–x5). Hindari gerobak, genangan, dan kucing yang berkeliaran. Setiap malam punya target setoran — kalau tidak tercapai, malam berakhir.

## Fitur

- Ekonomi patience + fare-chain: tip menyusut seiring patience, rantai panas melipatgandakan ongkos
- Gelombang malam dengan target setoran yang naik, kerumunan makin padat, dan hujan gerimis (jalan licin) mulai malam ke-2
- 12 kios neon bernama (Sate Ayam, Bakso, Es Teh, Martabak, ...), 3 kucing bernama (Oyen, Mochi, Kiko)
- Musik gamelan pentatonik + efek suara via WebAudio, tanpa file audio eksternal
- Sepenuhnya offline: semua file statis di `game/`, tanpa network request

## Menjalankan

Buka `game/index.html` lewat static server apa pun, mis. `npx serve game/` atau `python3 -m http.server` di dalam `game/`, lalu buka di desktop Chrome.

## Entri make.fun

Dibangun untuk kompetisi [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000). `main.ts` di root menyalin `game/` dan `screenshots/` ke `/output` dan menulis `dossier.json`.
