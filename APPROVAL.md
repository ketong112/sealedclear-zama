# SealedClear, paket approval lokal (belum ada yang diposting/dipush/disubmit)

## Produk
Lelang Vickrey sealed bid FHE di BSC testnet. Bid terenkripsi, kontrak cari
pemenang dan harga kedua di ciphertext, hanya pemenang dan clearing price
yang dibuka. Bid kalah dan bid menang tidak pernah dibuka.

## Kenapa track Zama
Tanpa FHE, lelang sealed bid di chain publik harus membuka semua bid atau
percaya auctioneer. Kerahasiaan bid adalah produknya, bukan tambahan.

## Bukti live
- BSC testnet chain 97, kontrak 0xAcC6aC572126FD5e888FAd24776263F2DAd475b1
- Deploy tx 0x73e7dfd1df2428fe176c8d819b6c41068bef4e8dd923736ef08e25aa6d1284e9
- Dua lot live, tiga bid sealed tiap lot (420, 610, 530 micro), dekripsi
  publik hanya winner index 2 dan clearing 530 micro
- Lot 2 sampai Paid. Detail: docs/LIVE-PROOF.md
- npm test 18 Des 2026: 16 pass, 0 fail

## Limit jujur
Bid live kecil, wallet ephemeral didanai seller, jadi bukti mekanisme FHE,
bukan demand pasar. Bid tidak di escrow. Lot 1 sekitar 0,0298 tBNB nyangkut
di wallet ephemeral karena script crash dan kunci hilang, diperbaiki di
lot 2. Halaman demo lokal adalah mirror aturan, bukan FHE. Alamat dan
timing publik: confidentiality, bukan anonymity.

## Checklist paket
- [x] Video pitch slide: video/sealedclear-pitch.mp4, 60 detik, 1280x720,
  h264+aac, bukan screen recording, kontrak dan limit tampil di slide.
  Script: scripts/render-video.py. Frame cek: video/frame-5.png,
  frame-35.png, frame-55.png
- [x] Website lokal: index.html + src/engine.mjs, terverifikasi HTTP 200
  lokal. Cara jalan dan file deploy: WEBSITE.md. URL publik: [isi sesudah approval]
- [x] Codebase siap push tanpa push: .gitignore, CODEBASE-MANIFEST.md,
  secret scan bersih, README ada install/test/demo
- [x] Draft X final: X-DRAFT-FINAL.md, placeholder [SESUDAH APPROVAL]
- [x] Draft submit final: SUBMISSION-DRAFT-FINAL.md, placeholder [SESUDAH APPROVAL]

## Yang butuh izin eksplisit user, satu per satu
1. Push codebase ke repo publik (sebut repo dan isinya dulu)
2. Deploy website (sebut platform dan file dulu)
3. Posting X di akun utama (sebut handle cocok login dan teks persis dulu)
4. Upload video ke platform mana pun
5. Submit HackQuest (tunjukkan isi persis dan semua link dulu)

## Keputusan user
[ ] Setujui semua langkah di atas  [ ] Setujui sebagian: ____  [ ] Tahan / batal
