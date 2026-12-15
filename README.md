# Lumio — Private Real-Time Messaging

Privacy-first MERN + Socket.IO real-time messaging platform featuring Invite-Code-Only connections, client-side Web Crypto End-to-End Encryption, and universal Web PWA + Capacitor Android support.

## Live Platforms

- **Web App:** [https://lumio-eight-iota.vercel.app](https://lumio-eight-iota.vercel.app)
- **Android App (Direct APK Download):** [**Download lumio.apk (Latest Release)**](https://github.com/Karthikprabhu07/Lumio/releases/latest/download/lumio.apk)

[![Download Android APK](https://img.shields.io/badge/Android-Download%20lumio.apk-060709?style=for-the-badge&logo=android&logoColor=10B981)](https://github.com/Karthikprabhu07/Lumio/releases/latest/download/lumio.apk)

> **Android Install Note:** Download `lumio.apk` from the link above, then tap the downloaded file on your phone.  
> If prompted by Android, enable **"Install unknown apps"** for your browser or file manager to complete installation.

## Core Features

- **Monolithic Black Quartz UI:** Smoked obsidian glass surfaces with crisp bevel borders, dual Black/Alabaster Quartz themes, desktop split layout, and mobile safe-area ergonomics.
- **End-to-End Encryption (E2EE):** Native Web Crypto API (`ECDH` `P-256` key agreement + `AES-GCM` 256-bit encryption) for direct 1-on-1 chats with per-message random 12-byte IVs.
- **Invite-Code-Only Connections:** Connect privately using shareable/regenerable `LM-XXXX-XXXX` Connect Codes—public stranger search is disabled (`/api/users/search` returns existing co-participants only).
- **Real-Time Socket.IO Messaging:** Instant optimistic sending, typing indicators, quoted replies, message edit/delete, delivery/read ticks, Web Audio Quartz Chime alerts, and Cloudinary image/document uploads.
- **Cross-Platform Web + Android:** Single React 19 + Vite codebase powering both the standalone Vercel PWA and the Capacitor Android wrapper (`com.lumio.app`) backed by Node.js/Express + Socket.IO + MongoDB Atlas on Render.

## Local Development

### 1. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

### 2. Backend (`server/`)
Configure `server/.env` (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`), then run:
```bash
cd server
npm install
npm run dev
```
