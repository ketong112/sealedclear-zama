# SealedClear, paket approval lengkap, track Zama, 18 Des 2026

Status: lengkap lokal, belum push, belum deploy, belum posting X, belum
submit HackQuest. Semua langkah publik butuh izin eksplisit user satu per
satu, dengan platform, handle akun, dan isi persis ditunjukkan dulu.

## Produk
Lelang Vickrey sealed bid dengan Zama FHE di BNB Smart Chain testnet.
Setiap bid euint64 terenkripsi. Kontrak mencari pemenang dan harga kedua
sepenuhnya di ciphertext. Sesudah close hanya winner index dan clearing
price yang dibuka publik, KMS signature diverifikasi on chain. Bid kalah
dan bid menang tidak pernah dibuka. Seller tidak dapat akses bid apa pun,
auditor opsional hanya dapat winning bid sesudah close.

## Bukti live
Contract: 0xAcC6aC572126FD5e888FAd24776263F2DAd475b1, BSC testnet chain 97.
Deploy tx: 0x73e7dfd1df2428fe176c8d819b6c41068bef4e8dd923736ef08e25aa6d1284e9
Dua lot live, tiga bid sealed tiap lot, 420, 610, 530 micro. Dekripsi
publik hanya winner index 2 dan clearing 530 micro. Lot 2 sampai Paid,
pay tx 0x6e028c9809c9c603331bfbefb217ab5ed266cc3db6c491dfe6849cc347a04314.
16 test lolos. Detail: docs/LIVE-PROOF.md.

## Limit jujur, wajib tetap di semua teks publik
Bid live kecil, bidder wallet ephemeral didanai seller, bukti mekanisme
FHE bukan demand pasar. Bid tidak di escrow, deposit publik membocorkan
batas atas bid. Lot 1 sekitar 0,0298 tBNB nyangkut di wallet ephemeral
karena script crash dan kunci hilang, diperbaiki di lot 2. Halaman demo
adalah mirror aturan lokal, bukan FHE di browser. Alamat dan timing
publik, confidentiality bukan anonymity. Trusted parties Zama coprocessor
network dan threshold KMS di bawah ACL.

## Paket file siap
Video screen recording 53 detik, 1280x720:
video/sealedclear-demo-screenrec.mp4. Video slide lama
video/sealedclear-pitch.mp4 tidak dipakai.
Website lokal: index.html plus src/engine.mjs, HTTP 200 tercek.
Logo: logo.png, 1024x1024, sudah dilihat bersih.
Images HackQuest 4 file 1280x720 di images/: hero dan honest status,
tiga bid terpasang tanpa nominal bocor, reveal Bob menang bayar clearing
0.53, tabel trust shift. Screenshot UI lokal asli, interaksi sungguhan.
Codebase: CODEBASE-MANIFEST.md, secret scan bersih 18 Des 2026. Catatan
review sebelum push: scripts/live-demo.mjs menulis kunci ephemeral demo
ke /tmp mode 600 saat runtime lalu menghapusnya sesudah sweep, baris 56
sampai 57 dan 117. Tidak ada kunci di folder repo, .gitignore menutup
burn-key dan node_modules.

## Draft X persis, 272 dari 280, placeholder link dihitung 23
SealedClear encrypts bids with Zama FHE on BNB Chain testnet. The contract finds the winner and second price from ciphertext, so losing bids and the winning bid stay sealed. Lot 2 reached Paid. Built for the BNB Privacy Hackathon, Zama track. Demo: [link]

Placeholder [link] diganti URL demo sesudah push dan deploy, hitungan
dicek lagi di composer. Posting hanya sesudah handle akun utama
dicocokkan dengan akun login dan izin eksplisit posting itu diberikan.

## Field HackQuest siap isi
Track: Zama, Confidential Onchain Finance.
Title: SealedClear.
Ecosystem Deployed: BNB Smart Chain. Testnet atau Mainnet: Testnet.
Contract address and deployed link: contract dan deploy tx di atas,
explorer https://testnet.bscscan.com.
Short description: Sealed bid allocation on BNB Smart Chain testnet with
Zama FHE. Bids stay sealed, only the clearing price clears.
Long description, why confidentiality, proof dan limit: persis
SUBMISSION-DRAFT-FINAL.md, dibaca ulang sebelum submit.
Team Intro: ardi ketong, solo builder.
Logo: logo.png. Images: empat file di images/.
Wallet connect: Wallet HackQuest Ketong, wallet burn yang sama dengan
QuietTill dan deployer kontrak ini, alamat
0x627d592c2C23681119Ccc68211F1520A92a71A23. Jangan buat wallet baru.
Codebase, Website, X post, Video: placeholder sampai langkah publik
di bawah disetujui dan selesai, link asli masuk sebelum submit.

## Urutan sesudah approval kualitas, izin terpisah tiap langkah
1. Push codebase ke repo publik ketong112, nama repo disebut dulu.
2. Deploy website statis index.html plus src/engine.mjs, platform disebut.
3. Upload video screen recording, link masuk draft X dan HackQuest.
4. Posting X, handle dicocokkan, teks persis di atas, izin eksplisit.
5. Submit HackQuest, semua field dan link ditunjukkan, izin eksplisit,
   connect Wallet HackQuest Ketong, isi logo, images, team intro,
   target skor 100 seperti QuietTill.

Catatan aturan: batas entry per orang belum tertulis resmi di teks
hackathon, submit track kedua belum tentu diterima aturan. Deadline
15 Jan 2027 23.59 UTC.
