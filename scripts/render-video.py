#!/usr/bin/env python3
"""Render SealedClear pitch slides (not a screen recording) to video/sealedclear-pitch.mp4.
Slides from proven facts in README.md / docs/LIVE-PROOF.md only. PIL + ffmpeg, synth tone audio."""
import os, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "video")
TMP = os.path.join(OUT_DIR, "_slides")
os.makedirs(TMP, exist_ok=True)
W, H = 1280, 720
BG, CARD, TEXT, MUTED, ACC, OK = (11,15,20),(19,26,34),(232,238,244),(147,165,181),(240,185,11),(63,185,127)
FB="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FM="/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
def font(p,s): return ImageFont.truetype(p,s)

SLIDES=[
 ("SealedClear", ACC, [
   "Bids stay sealed.",
   "Only the clearing price clears.",
   "",
   "Vickrey sealed-bid allocation on BNB Smart Chain testnet",
   "with Zama FHE  -  BNB Privacy Hackathon, Zama track",
   "",
   "Pitch slides (not a screen recording)",
 ]),
 ("The problem", TEXT, [
   "A sealed-bid auction on a public chain must either:",
   "",
   "1. Reveal every bid at reveal time, or",
   "2. Trust an auctioneer who sees them all.",
   "",
   "Losing bids leak strategy.",
   "The winning bid invites anchoring and retaliation.",
 ]),
 ("How it works", TEXT, [
   "Each bid is encrypted (euint64) with the Zama SDK.",
   "Contract tracks highest, second-highest and winner",
   "index entirely on ciphertext: FHE compare + select.",
   "",
   "At close, ONLY winner index + second price become",
   "publicly decryptable. KMS signatures verified on chain.",
   "Losing bids never revealed. Winning bid never revealed.",
 ]),
 ("Live proof - BSC testnet chain 97", OK, [
   "Contract:",
   "0xAcC6aC572126FD5e888FAd24776263F2DAd475b1",
   "Deploy tx:",
   "0x73e7dfd1df2428fe176c8d819b6c41068bef4e8dd923736ef08e25aa6d1284e9",
   "",
   "Two live lots, three sealed bids each (420, 610, 530 micro).",
   "Public decryption: winner index 2, clearing 530 micro only.",
 ]),
 ("Lot 2 completed: Paid", OK, [
   "Lot 2 ran the full sealed flow to payment.",
   "Phase: Paid. Clearing price: 530 micro (0.00053 tBNB).",
   "Pay tx:",
   "0x6e028c9809c9c603331bfbefb217ab5ed266cc3db6c491dfe6849cc347a04314",
   "",
   "16 local tests pass: auction rules vs brute-force Vickrey,",
   "visibility (no view leaks a bid), contract properties.",
 ]),
 ("Honest limits", ACC, [
   "Tiny bids, ephemeral wallets funded by seller:",
   "proves the FHE flow end to end, not market demand.",
   "Bids are not escrowed (a public deposit leaks a bound).",
   "Lot 1: ~0.0298 tBNB stranded in ephemeral wallets after",
   "a script crash lost the keys. Fixed in lot 2.",
   "Local demo page is a mirror of the rules, NOT FHE.",
   "Addresses/timing public: confidentiality, not anonymity.",
 ]),
]
DUR=10  # 6 slides x 10s = 60s

paths=[]
for i,(title,tcol,lines) in enumerate(SLIDES):
    img=Image.new("RGB",(W,H),BG); d=ImageDraw.Draw(img)
    d.rectangle([0,0,W,10],fill=ACC)
    d.rounded_rectangle([60,60,W-60,H-60],radius=24,fill=CARD,outline=(36,48,64),width=2)
    d.text((100,95),title,font=font(FB,54 if i==0 else 44),fill=tcol)
    y=185
    for line in lines:
        if not line: y+=18; continue
        mono = line.startswith("0x") and len(line)>20
        f=font(FM,22) if mono else font(FR,30)
        # wrap long lines
        for part in textwrap.wrap(line,width=68) or [""]:
            d.text((100,y),part,font=f,fill=TEXT if not mono else MUTED); y+=42
    d.text((100,H-105),f"SealedClear  |  {i+1}/{len(SLIDES)}  |  BSC testnet chain 97",font=font(FR,20),fill=MUTED)
    p=os.path.join(TMP,f"slide{i}.png"); img.save(p); paths.append(p)

out=os.path.join(OUT_DIR,"sealedclear-pitch.mp4")
# soft original synth chord pad, low volume; stillimage tune, 10fps (slides)
inputs=[]
for p in paths:
    inputs+=["-loop","1","-t",str(DUR),"-i",p]
n=len(paths)
fc="".join(f"[{i}:v]" for i in range(n))+f"concat=n={n}:v=1:a=0,fps=10,format=yuv420p[v];"
fc+=f"[{n}:a][{n+1}:a]amix=inputs=2,volume=0.04,afade=t=in:st=0:d=2,afade=t=out:st=57:d=3[a]"
cmd=["ffmpeg","-y"]+inputs+[
 "-f","lavfi","-i","sine=frequency=220:duration=60",
 "-f","lavfi","-i","sine=frequency=330:duration=60",
 "-filter_complex",fc,
 "-map","[v]","-map","[a]","-c:v","libx264","-preset","ultrafast","-tune","stillimage",
 "-c:a","aac","-b:a","96k","-shortest",out]
subprocess.run(cmd,check=True)
print(out)
