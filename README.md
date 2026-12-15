# Lumio — Real-Time Messaging Platform (Swiss Editorial Dark UI + Phase 1 Setup)

Full-stack MERN + Socket.IO real-time messaging platform featuring private chats, group conversations, media sharing, and live presence.

## Included in This Package
- **Frontend (`client/`):** Complete responsive Swiss Editorial Dark UI (`#0F0F0E` carbon, `#161614` graphite, `#282825` 1px hairlines, `#F4F1EA` bone white, `#FF5722` signal vermilion):
  - Landing Page (`pages/LandingPage.jsx`)
  - 50/50 Split Auth Page (`pages/AuthPage.jsx`)
  - Profile & Settings Page (`pages/SettingsPage.jsx`)
  - 3-Zone Desktop & Responsive Mobile Dashboard (`TopCommandBar`, `ConversationSidebar`, `ChatWindow`, `MessageBubble`, `MessageComposer`, `InfoPanel`, `MobileBottomNav`, `SearchModal`)
- **Backend (`server/`):** Express + Node.js server with Helmet, CORS, MongoDB/Mongoose connection (`config/db.js`), `/api/health` route, and centralized error handling.

## Quick Start

### 1. Run Frontend (UI Preview)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` and use the top preview bar (`LANDING`, `AUTH`, `DASHBOARD`) or press `Ctrl+K` / `Cmd+K` for Spotlight Search.

### 2. Run Backend (with MongoDB Atlas or Local MongoDB)
Update `server/.env` with your `MONGO_URI`, then run:
```bash
cd server
npm install
npm run dev
```
