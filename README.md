# Ajremin Jusufi — Faqja Zyrtare (Front-end + Back-end)

> ⚠️ **SHUMË E RËNDËSISHME:** Ky projekt ka backend real (Node.js + Socket.io). **MOS e hap me "Live Server" të VS Code** (adresa `127.0.0.1:5500`) — ai vetëm shërben skedarë statikë dhe s'ka asnjë ide për API-të, terminet, ose chat-in, prandaj asgjë prej tyre s'do të funksionojë atje. Gjithmonë nise me `npm start` dhe hape te **http://localhost:3000**.

Projekt i plotë, funksional, për **Ajremin Jusufi** — IFBB Pro Athlete & Personal Trainer.

## Çka përmban projekti

- **Front-end** (`/public`): faqja publike — hero me video reale të xhiruar me kamerë, banner me tekst që lëviz (majtas → djathtas), blloku motivues (video + tekste që ndryshojnë e zmadhohen dramatikisht kur klikon, me "flash" drite), biografia, tabelat e rezultateve, galeria e fotove që **lëviz vetë** (disa foto notojnë lart-poshtë, disa rrotullohen lehtë), galeria e videove, seksioni "Plani & Trupi" (me tekst për programet e personalizuara/sekrete — jo një orar fiks), seksioni i **Transformimit** (rrotullim 360° + statistika ilustruese), **terminet me klikim** (admini krijon terminet e lira, klienti thjesht klikon dhe rezervon), dhe **bisedë live në stil Instagram** me Ajreminin. 3 gjuhë: Shqip / English / Македонски (flamujt lart djathtas).
- **Back-end** (`server.js`): Express + Socket.io. **Funksionon me të vërtetë** — jo mockup:
  - Admini krijon termine të lira (datë + orë) → klientët i shohin dhe klikojnë për të rezervuar → nëse dikush tjetër e rezervon ndërkohë, të tjerëve u zhduket automatikisht nga lista (live, pa refresh).
  - Klientët dërgojnë mesazhe → admini i sheh live dhe përgjigjet → klienti e sheh përgjigjen live (pa refresh).
  - Admini sheh sa vizitorë janë aktivë në faqe në kohë reale.
- **Paneli i Adminit** (`/admin`): i mbrojtur me fjalëkalim, krijon/fshin/liron termine, përgjigjet në bisedat, sheh prezencën live.

## Si ta ekzekutosh lokalisht (në VS Code)

```bash
npm install
cp .env.example .env
# hap .env dhe vendos nje fjalekalim admini sipas dëshirës (ADMIN_PASSWORD)
npm start
```

Pastaj hap:
- Faqja publike: **http://localhost:3000**
- Paneli i adminit: **http://localhost:3000/admin** (fjalëkalimi default: `ajremin2026` — **NDRYSHOJE** në `.env`)

Baza e të dhënave është një skedar i thjeshtë `data/db.json` që krijohet/ përditësohet automatikisht — s'ke nevojë ta prekësh dorazi.

**E rëndësishme:** për t'i parë terminet të rezervueshme në faqen publike, fillimisht hyr te paneli i adminit dhe shto disa termine të lira (data + ora) te tabi "📅 Terminet" — pa to, klientët do të shohin mesazhin "ende s'ka termine të lira".

## Struktura e projektit

```
ajremin-fitness/
├── server.js              # Backend: API + Socket.io
├── package.json
├── .env.example           # Kopjoje si .env dhe vendos fjalëkalimin e adminit
├── data/
│   └── db.json            # Krijohet automatikisht (terminet, mesazhet, prezenca)
├── public/                 # Faqja publike (front-end)
│   ├── index.html
│   ├── css/style.css
│   ├── js/i18n.js          # Përkthimet SQ/EN/MK + citatet motivuese
│   ├── js/main.js          # Animacionet, formulari, biseda live
│   └── assets/
│       ├── images/
│       └── videos/
└── admin/                  # Paneli i adminit
    ├── index.html
    └── admin.js
```

## Ta ngarkosh në GitHub

```bash
cd ajremin-fitness
git init
git add .
git commit -m "Faqja e Ajremin Jusufi - projekt fillestar"
git branch -M main
git remote add origin https://github.com/<username-yt>/ajremin-fitness.git
git push -u origin main
```

`.env` dhe `data/db.json` **NUK ngarkohen** në GitHub (janë në `.gitignore`) — kështu fjalëkalimi dhe të dhënat e klientëve mbeten private.

## Ta vendosësh online (live link për klientët)

Ky projekt ka **back-end real** (server Node.js që ruan të dhëna dhe mban lidhje live/Socket.io), prandaj **nuk mund të hostohet vetëm si faqe statike** (p.sh. vetëm GitHub Pages nuk mjafton, sepse ai shërben vetëm skedarë statikë, jo server).

Rekomandimi më i thjeshtë dhe **falas**:

1. **Render.com** (ose Railway.app) — lidhet direkt me repo-n tënde në GitHub:
   - Krijo llogari → "New Web Service" → zgjidh repo-n `ajremin-fitness`.
   - Build command: `npm install`
   - Start command: `npm start`
   - Shto Environment Variables: `ADMIN_PASSWORD` dhe `JWT_SECRET` (vlerat e tua private, jo ato shembull).
   - Pas disa minutash merr një link publik (p.sh. `https://ajremin-jusufi.onrender.com`) që funksionon plotësisht — terminet, mesazhet, gjithçka reale.
2. Çdo push i ri në GitHub → Render e rifreskon automatikisht faqen (nëse aktivizon "Auto-Deploy").

Nëse më vonë do një domain personal (p.sh. `ajreminjusufi.com`), e lidh te Render pa problem.

## Gjërat për t'i personalizuar/plotësuar

- **Video kryesore (hero)**: `public/assets/videos/ajremin5.mp4` — ndrysho emrin e skedarit në `index.html` nëse do ta zëvendësosh me një tjetër.
- **Video motivuese**: `public/assets/videos/ajremin2.mp4`.
- **Video të tjera** (nën seksionin "Video"): `ajremin1.mp4`, `ajremin3.mp4`, `ajremin4.mp4` — shto/hiq blloqe `.video-wide` në `index.html` sipas dëshirës.
- **Citatet motivuese**: `public/js/i18n.js`, objekti `MOTIVATIONAL_QUOTES` (shto sa citate të duash për çdo gjuhë).
- **Teksti i banner-it (marquee)**: `public/js/i18n.js`, çelësi `marquee.text`.
- **Statistikat e Transformimit**: `public/js/i18n.js`, çelësat `transform.stat1.*` deri `transform.stat3.*` — janë shembuj ilustrues, ndryshoji me shifra reale kur t'i kesh.
- **Terminet**: krijohen vetëm nga paneli i adminit (`/admin` → "📅 Terminet") — s'ka më formular të lirë datë/orë për klientin.
- **Numrin e garës "162"**: qëllimisht s'është vendosur askund në hero/fillim të faqes — rezultatet janë rindërtuar si tabela të pastra, pa numra gare të padëshiruar.
- **Fjalëkalimi i adminit**: gjithmonë ndryshoje te `.env` para se ta vesh online.

## Siguri (e rëndësishme)

- Mos e ndaj kurrë `.env`-në me askënd.
- Ndrysho `ADMIN_PASSWORD` dhe `JWT_SECRET` para se ta bësh publike faqen.
- Nëse numri i klientëve rritet shumë, në një moment ia vlen të kalosh nga `db.json` te një bazë të dhënash e vërtetë (p.sh. PostgreSQL) — struktura e kodit e lejon këtë ndryshim pa prekur front-end-in.
