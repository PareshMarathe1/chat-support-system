let socket = null;
let sessionId = null;
let backend = 'http://localhost:4000';

const $ = (id) => document.getElementById(id);
const historyEl = $('history');
const sessionInfoEl = $('sessionInfo');

function logMessage(type, text) {
  const div = document.createElement('div');
  div.className = `msg ${type}`;
  div.textContent = text;
  historyEl.appendChild(div);
  historyEl.scrollTop = historyEl.scrollHeight;
}

$('startBtn').addEventListener('click', async () => {
  backend = $('backendUrl').value || backend;
  const apiKey = $('apiKey').value.trim();
  if (!apiKey) return alert('Enter API Key');

  try {
    const res = await fetch(`${backend}/api/start-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to start session');
    sessionId = data.sessionId;
    sessionInfoEl.textContent = `Session: ${sessionId} | Agent: ${data.agentId}`;
    logMessage('system', 'Session started');
  } catch (err) {
    alert(err.message);
  }
});

$('joinBtn').addEventListener('click', async () => {
  const apiKey = $('apiKey').value.trim();
  if (!apiKey) return alert('Enter API Key');
  if (!sessionId) return alert('Start a session first');

  // Fetch history
  try {
    const res = await fetch(`${backend}/api/messages/${sessionId}`, {
      headers: { 'x-api-key': apiKey }
    });
    const data = await res.json();
    if (res.ok) {
      historyEl.innerHTML = '';
      (data.messages || []).forEach(m => {
        logMessage(m.sender, `[${new Date(m.timestamp).toLocaleTimeString()}] ${m.sender}: ${m.text}`);
      });
    }
  } catch {}

  socket = io(backend, { auth: { apiKey } });

  const role = $('role').value;
  const name = $('name').value || role;

  socket.on('connect_error', (err) => alert('Socket error: ' + err.message));
  socket.on('joined', ({ role }) => logMessage('system', `Joined as ${role}`));
  socket.on('system', (msg) => logMessage('system', msg.text));
  socket.on('message', (msg) => {
    logMessage(msg.sender, `[${new Date(msg.timestamp).toLocaleTimeString()}] ${msg.sender}: ${msg.text}`);
  });
  socket.on('error', (e) => logMessage('system', 'Error: ' + (e.error || e)));

  socket.emit('join', { sessionId, role, name });
});

$('sendBtn').addEventListener('click', () => {
  if (!socket || !sessionId) return alert('Join first');
  const text = $('messageInput').value.trim();
  if (!text) return;
  const sender = $('role').value;
  socket.emit('message', { sessionId, sender, text });
  $('messageInput').value = '';
});

$('endBtn').addEventListener('click', async () => {
  if (!sessionId) return;
  const apiKey = $('apiKey').value.trim();
  if (!apiKey) return alert('Enter API Key');
  try {
    const res = await fetch(`${backend}/api/end-session/${sessionId}`, {
      method: 'POST',
      headers: { 'x-api-key': apiKey }
    });
    if (res.ok) {
      logMessage('system', 'Session ended (HTTP)');
    }
  } catch {}
  if (socket) socket.emit('end-session', { sessionId });
});
