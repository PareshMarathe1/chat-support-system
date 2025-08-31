import { v4 as uuidv4 } from 'uuid';

class ChatStore {
  constructor() {
    this.sessions = new Map(); // sessionId -> { userId, agentId, messages: [], active: true, createdAt, endedAt }
    this.agents = new Map();   // agentId -> { name, activeSessions: Set }
    // Seed a few agents
    ['agent-1', 'agent-2', 'agent-3'].forEach((id, idx) => {
      this.agents.set(id, { name: `Agent ${idx+1}`, activeSessions: new Set() });
    });
    this.maxSessionsPerAgent = 2;
  }

  assignAgent() {
    let chosen = null;
    let minLoad = Infinity;
    for (const [id, info] of this.agents.entries()) {
      const load = info.activeSessions.size;
      if (load < this.maxSessionsPerAgent && load < minLoad) {
        minLoad = load;
        chosen = id;
      }
    }
    return chosen; // may be null if all at capacity
  }

  createSession(userId = null) {
    const agentId = this.assignAgent();
    if (!agentId) return null;
    const sessionId = uuidv4();
    const now = new Date().toISOString();
    this.sessions.set(sessionId, {
      sessionId,
      userId: userId || `user-${sessionId.slice(0, 6)}`,
      agentId,
      messages: [],
      active: true,
      createdAt: now,
      endedAt: null
    });
    this.agents.get(agentId).activeSessions.add(sessionId);
    return this.sessions.get(sessionId);
  }

  endSession(sessionId) {
    const sess = this.sessions.get(sessionId);
    if (!sess || !sess.active) return false;
    sess.active = false;
    sess.endedAt = new Date().toISOString();
    const agent = this.agents.get(sess.agentId);
    if (agent) agent.activeSessions.delete(sessionId);
    return true;
  }

  addMessage(sessionId, { sender, text }) {
    const sess = this.sessions.get(sessionId);
    if (!sess) return false;
    const msg = {
      id: uuidv4(),
      sender, // 'user' or 'agent'
      text: String(text || ''),
      timestamp: new Date().toISOString()
    };
    sess.messages.push(msg);
    return msg;
  }

  getMessages(sessionId) {
    const sess = this.sessions.get(sessionId);
    return sess ? sess.messages : null;
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  isParticipant(sessionId, role) {
    const sess = this.sessions.get(sessionId);
    if (!sess) return false;
    return role === 'user' || role === 'agent';
  }
}

export const chatStore = new ChatStore();
