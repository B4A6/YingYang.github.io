# ⛏️ MC Host — Minecraft Server Hosting Platform

## Architecture

```
GitHub Pages                    Ubuntu VPS
┌──────────────┐               ┌──────────────────┐
│  Frontend     │ ───API calls──▶  Backend (API)   │
│  (Static)     │   (fetch)    │  :3001            │
│               │               │  ├─ Auth         │
│  mc-hosting/  │               │  ├─ Plans        │
│  .github.io   │               │  └─ Servers      │
└──────────────┘               │       │           │
                                │  Docker │         │
                                │  ┌──────┐        │
                                │  │  MC  │        │
                                │  │Server│        │
                                │  └──────┘        │
                                └──────────────────┘
```

- **Frontend** → `client/` — React + Vite + Tailwind, deployed to **GitHub Pages**
- **Backend** → `server/` — Express + Dockerode, deployed on **your Ubuntu VPS**

## Setup

### 1. Backend (Ubuntu VPS)

```bash
cd server
cp .env.example .env   # set JWT_SECRET + CORS_ORIGIN to your GH Pages URL
npm install
npm run setup           # seeds DB
npm start               # runs on :3001
```

See `server/README.md` for full systemd service instructions.

### 2. Frontend (GitHub Pages)

```bash
cd client
# Edit src/lib/config.js — set your VPS IP
npm install
npm run build           # produces dist/
```

Deploy `client/dist/` to GitHub Pages.

### 3. Configure your VPS firewall

```bash
sudo ufw allow 3001       # API
sudo ufw allow 25565:65000/tcp  # Minecraft server ports
```
