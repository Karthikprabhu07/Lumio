# 💬 Lumio

**A minimalist, end-to-end encrypted real-time messaging platform built for private, invite-only conversations across web and Android.**

> Private by default. Encrypted on your device. Connected only by code.

🔗 **Live web app:** [lumio-eight-iota.vercel.app](https://lumio-eight-iota.vercel.app/)  
📱 **Android APK:** [Download latest release (lumio.apk)](https://github.com/Karthikprabhu07/lumio/releases/latest/download/lumio.apk)

[Live web app](https://lumio-eight-iota.vercel.app/) · [Download Android APK](https://github.com/Karthikprabhu07/lumio/releases/latest/download/lumio.apk) · [Report a bug](../../issues) · [Request a feature](../../issues)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-build-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?logo=socketdotio&logoColor=white)
![MongoDB](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?logo=mongodb&logoColor=white)
![Web Crypto](https://img.shields.io/badge/E2EE-Web%20Crypto%20API-10B981)
![Android](https://img.shields.io/badge/Mobile-Capacitor%20Android-3DDC84?logo=android&logoColor=white)
![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?logo=vercel)
![Render](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render&logoColor=black)

---

## Table of contents

- [Why Lumio?](#-why-lumio)
- [Platforms & direct download](#-platforms--direct-download)
- [Features](#-features)
- [How it works](#-how-it-works)
- [Privacy & security by design](#-privacy--security-by-design)
- [Tech stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting started](#-getting-started)
- [Deployment](#-deployment)
- [Project status & roadmap](#-project-status--roadmap)
- [Contributing](#-contributing)
- [Author](#-author)
- [License](#-license)

---

## 🛡️ Why Lumio?

Most modern messaging apps trade user privacy for social discovery—exposing public directories where anyone can look up strangers, send unsolicited messages, or leave readable plaintext logs on central servers.

Lumio takes a quieter, more deliberate approach:

- **No public user directory:** Strangers cannot search for or discover your account.
- **Invite-code-only connections:** Conversations begin only when two people share a unique `LM-XXXX-XXXX` connect code.
- **Client-side encryption:** Messages are encrypted in your browser or Android app before they ever reach the network.
- **Unified across devices:** One clean codebase powers both the responsive web app and the native Android APK.

---

## 📲 Platforms & direct download

| Platform | Access | Details |
|---|---|---|
| 🌐 **Web App** | [lumio-eight-iota.vercel.app](https://lumio-eight-iota.vercel.app/) | Works on desktop and mobile browsers with `⌘K` search and PWA support |
| 🤖 **Android App** | [Download `lumio.apk`](https://github.com/Karthikprabhu07/lumio/releases/latest/download/lumio.apk) | Direct GitHub Release APK built with Capacitor |

**Installing on Android:**
1. Tap [**Download `lumio.apk`**](https://github.com/Karthikprabhu07/lumio/releases/latest/download/lumio.apk) on your Android device.
2. Open the downloaded file and allow **Install unknown apps** for your browser or file manager if prompted.
3. Sign in once—persistent token auth keeps your session active across app restarts.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 **End-to-End Encryption** | Client-side **ECDH (P-256)** key exchange and **AES-GCM 256-bit** encryption via the native Web Crypto API. |
| 🎟️ **Invite-Code Connections** | Public user search is disabled. Connect exclusively using personal `LM-XXXX-XXXX` codes that can be regenerated anytime. |
| ⚡ **Real-Time Messaging** | Low-latency Socket.IO delivery with optimistic UI updates, live typing indicators, online presence, and read ticks. |
| 🖤 **Monolithic Black Quartz UI** | Architectural dark-first glassmorphism (`#060709` obsidian canvas, specular bevels, `Inter` + `JetBrains Mono`) with a Frosted Alabaster light mode. |
| 🔔 **Quartz Chime Audio** | Zero-dependency Web Audio API synthesizer generating subtle crystalline incoming chimes and tactile send ticks. |
| 📎 **Rich Chat Controls** | Group chats, quoted replies, message editing/deletion, Cloudinary file & image attachments, and `⌘K` local conversation search. |

---

## 🧭 How it works

| Step | Stage | What happens |
|:---:|---|---|
| 01 | 🔑 **Key Generation** | On sign-in, your device generates an ECDH P-256 keypair locally and publishes only your public key. |
| 02 | 🎟️ **Share Connect Code** | Copy your unique `LM-XXXX-XXXX` code from **Settings** or **New Chat** and share it with someone you trust. |
| 03 | 🤝 **Private Handshake** | Entering a valid connect code opens a private thread and derives a shared AES-GCM 256-bit session key on-device. |
| 04 | 🔒 **Encrypted Dispatch** | Outgoing messages are encrypted before leaving your device; the server and database store only ciphertext and IVs. |
| 05 | 📱 **Cross-Platform Sync** | Access your encrypted workspace from any desktop browser or the native Android APK. |

---

## 🔒 Privacy & security by design

Lumio is engineered so the server acts as a blind relay rather than a reader of your conversations:

- **Zero Stranger Discovery:** The public `/api/users/search` directory is locked down; connections require an exact, case-insensitive `connectCode` match.
- **On-Device Private Keys:** Private ECDH keys remain in local device storage and are never transmitted to Render or MongoDB Atlas.
- **Rotatable Identity Codes:** Users can invalidate and regenerate their `LM-XXXX-XXXX` code at any time in **Settings**.
- **Cross-Platform Auth Persistence:** Combines HTTP-only cookies with `Authorization: Bearer` token fallback so sessions stay authenticated reliably across browsers and Android WebViews.

> **Your keys stay on your device. Your conversations stay yours.**

---

## 🏗️ Tech stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS | Responsive web workspace and Monolithic Black Quartz UI |
| **Mobile** | Capacitor (Android) | Native Android APK wrapper (`https` scheme for Web Crypto support) |
| **Backend** | Node.js, Express, Socket.IO | REST API, JWT auth, and real-time WebSocket event relay |
| **Database & Media** | MongoDB Atlas, Cloudinary | Encrypted message storage, user profiles, and file/image hosting |
| **Security & Audio** | Web Crypto API, Web Audio API | Native browser/WebView E2EE and synthesized Quartz Chime notifications |
| **Hosting** | Vercel, Render, GitHub Releases | Frontend edge hosting, backend API service, and APK distribution |

---

## 🏛️ Architecture

Messages are encrypted on the client before being sent over HTTPS or Socket.IO, ensuring only ciphertext is persisted in MongoDB Atlas.

```mermaid
flowchart LR
    C1[Client A<br/>Web / Android APK] <-->|ECDH + AES-GCM<br/>Web Crypto API| E2EE[Client-Side<br/>Ciphertext + IV]
    E2EE <-->|HTTPS + Bearer JWT<br/>& Socket.IO| API[Render Backend<br/>Node + Express]
    API <--> DB[(MongoDB Atlas<br/>Ciphertext & Public Keys)]
    API <--> CL[Cloudinary<br/>Media & Files]
    API <-->|Socket.IO Relay| C2[Client B<br/>Web / Android APK]
```

---

## 🚀 Getting started

### Prerequisites

- Node.js 18+ and npm
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster URI
- A [Cloudinary](https://cloudinary.com/) account (for image and file attachments)
- Android Studio (optional, for building the Android APK locally)

### 1. Clone and install

```bash
git clone [https://github.com/Karthikprabhu07/lumio.git](https://github.com/Karthikprabhu07/lumio.git)
cd lumio

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure environment variables

Create `server/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_strong_jwt_secret
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Run locally

```bash
# Terminal 1 — Start backend server
cd server
npm run dev

# Terminal 2 — Start frontend dev server
cd client
npm run dev
```

### 4. Build the Android APK

```bash
cd client
npm run build
npx cap sync android
npx cap open android
```

In Android Studio, select **Build → Build Bundle(s) / APK(s) → Build APK(s)** to generate the installable APK.

---

## ▲ Deployment

### Web Frontend (Vercel)
1. Import the repository into [Vercel](https://vercel.com/new) with root directory set to `client`.
2. Add `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your Render backend URL.
3. Deploy to production ([lumio-eight-iota.vercel.app](https://lumio-eight-iota.vercel.app/)).

### Backend API & Socket Server (Render)
1. Create a Web Service on [Render](https://render.com) with root directory set to `server`.
2. Configure `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and Cloudinary environment variables.
3. Ensure CORS allows your Vercel domain alongside Capacitor origins (`https://localhost`, `capacitor://localhost`).

### Android APK (GitHub Releases)
1. Rename the generated Android APK to `lumio.apk`.
2. Create a new release under **Releases → Draft a new release** on GitHub and attach `lumio.apk`.
3. The direct download URL `https://github.com/Karthikprabhu07/lumio/releases/latest/download/lumio.apk` automatically serves the latest release.

---

## 🔮 Project status & roadmap

**Available now:**
- ✅ End-to-end encrypted direct messaging (Web Crypto ECDH P-256 + AES-GCM)
- ✅ Invite-code-only connections (`LM-XXXX-XXXX`) with code rotation
- ✅ Real-time direct & group messaging with quoted replies, edits, and read receipts
- ✅ Monolithic Black Quartz (Dark) & Frosted Alabaster (Light) themes
- ✅ Web Audio API Quartz Chime notifications
- ✅ Live Vercel web app & downloadable Capacitor Android APK

**Planned:**
- [ ] 🔐 Multi-device key backup & recovery passphrase
- [ ] 👥 Sender-key E2EE support for group chats
- [ ] 🔔 Native Android push notifications via Firebase Cloud Messaging (FCM)
- [ ] 🎙️ Encrypted voice notes
- [ ] ⏱️ Disappearing messages with configurable timers

---

## 🤝 Contributing

Contributions, bug reports, and UI/security suggestions are welcome.

1. Fork the repository and create a feature branch: `git checkout -b feature/your-feature`
2. Commit your changes clearly and push your branch
3. Open a pull request describing what changed and why

---

## 👤 Author

**Karthik Prabhu**  
B.E. Computer Science & Engineering student at the Mangalore Institute of Technology & Engineering (MITE), Moodabidri. Passionate about UI/UX design, full-stack web & mobile development, and security-focused applications.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Karthik%20Prabhu-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/karthik-prabhu-aba603330) [![GitHub](https://img.shields.io/badge/GitHub-Karthikprabhu07-181717?logo=github&logoColor=white)](https://github.com/Karthikprabhu07) [![Instagram](https://img.shields.io/badge/Instagram-Follow-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/__karthik_prabhu_/) [![Email](https://img.shields.io/badge/Email-Contact-D14836?logo=gmail&logoColor=white)](mailto:karthikprabhu2534@gmail.com)

---

---

## 🌱 Vision

Make private, encrypted communication effortless, minimal, and accessible across every screen.

**Generate → Connect → Encrypt → Converse**
