# Chat Support System (Node.js + Express + Socket.io)

A mini chat support system with an Express backend, Socket.io real-time messaging, Winston logging, and a super simple HTML/JS frontend.

## Features
- Express server with configurable port via `.env`
- Middlewares:
  - HTTP logging (method, URL, response time, timestamp) via Morgan + Winston
  - Simple API key auth (`x-api-key`)
  - JSON error handler
- Chat logic:
  - `POST /api/start-session` → creates chat session and assigns an agent (max 2 sessions per agent)
  - Real-time messaging with Socket.io (each session uses a room)
  - Only participants (user/agent) join the room
- Logging with Winston to console + `server/logs/app.log`
- Endpoints:
  - `POST /api/start-session`
  - `POST /api/end-session/:sessionId` (bonus)
  - `GET /api/messages/:sessionId`
  - `GET /api/health`
- Frontend:
  - Plain HTML/JS client to start session, join room, send/receive messages, and view history

## Folder Structure
```
chat-support-system/
├─ server/
│  ├─ .env.example
│  ├─ package.json
│  ├─ logs/
│  │  └─ app.log (created at runtime)
│  └─ src/
│     ├─ index.js
│     ├─ utils/logger.js
│     ├─ services/chatStore.js
│     ├─ middlewares/
│     │  ├─ auth.js
│     │  ├─ error.js
│     │  └─ logger.js
│     └─ routes/
│        ├─ health.js
│        ├─ messages.js
│        └─ startSession.js
└─ client/
   ├─ index.html
   ├─ main.js
   └─ style.css
```

## Getting Started (Backend)
```bash
cd server
cp .env.example .env
# Edit .env if needed (PORT, API_KEY, ALLOWED_ORIGINS)

npm install
npm run start   # or: npm run dev
```
The server logs to console and `server/logs/app.log`.

## Getting Started (Frontend)
You can open the `client/index.html` directly in your browser, or serve it with a simple static server. It talks to the backend at the URL you provide in the UI.

## API (use Postman)
All protected routes require `x-api-key: <API_KEY>` header.

- **POST /api/start-session**
  - Body: `{ "userId": "optional-user-id" }`
  - Response: `{ "sessionId": "...", "agentId": "agent-1" }`

- **POST /api/end-session/:sessionId**
  - Response: `{ "success": true }`

- **GET /api/messages/:sessionId**
  - Response: `{ "sessionId": "...", "messages": [ {id, sender, text, timestamp}, ... ] }`

- **GET /api/health**
  - Response: `{ "status": "ok", "time": "..." }`

## Socket.io Events
- **Client → Server**
  - `join` `{ sessionId, role: "user" | "agent", name }`
  - `message` `{ sessionId, sender: "user" | "agent", text }`
  - `end-session` `{ sessionId }`

- **Server → Client**
  - `joined` `{ sessionId, role }`
  - `message` `{ id, sender, text, timestamp }`
  - `system` `{ text, timestamp }`
  - `error` `{ error }`

> Socket authentication: pass `{ auth: { apiKey: '<API_KEY>' } }` when creating your `io` client instance.

## Notes
- This implementation uses in-memory storage. For a real app, replace `services/chatStore.js` with a MongoDB-backed store.
- Agents are seeded (`Agent 1..3`), with a limit of 2 active sessions per agent.
- Error handling returns JSON with appropriate HTTP status codes.
- Logging is centralized with Winston.

## Video Walkthrough Outline (5–10 min)
1. Repo & folder structure tour
2. Middlewares (auth, logger, error)
3. Winston log file demo
4. Postman: start-session, get messages, end-session
5. Frontend: start session, join room, send/receive
6. Challenges & decisions
```

