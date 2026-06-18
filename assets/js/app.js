// app.js — Hybrid AI Assistant (KIRO style frontend)

const API_BASE = 'https://orchestrator-api.jimsimrodev.uk/api/v1';

/* =====================================================================
   API CLIENT  (unchanged endpoints / logic)
   ===================================================================== */

/**
 * Sends a query to the Orchestrator API.
 * @param {string} pregunta - The user's question
 * @returns {Promise<string>} - Resolves with the answer string
 */
async function queryOrchestrator(pregunta) {
  let response;
  try {
    response = await fetch(`${API_BASE}/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pregunta }),
    });
  } catch (_networkError) {
    throw new Error('Error de conexión: no se pudo contactar con el servidor.');
  }

  if (!response.ok) {
    throw new Error('HTTP error: ' + response.status);
  }

  const data = await response.json();
  return data.respuesta;
}

/* =====================================================================
   CHAT UI
   ===================================================================== */

function getChatInner() {
  return document.querySelector('#chat-container .chat__inner');
}

function scrollToBottom() {
  const container = document.getElementById('chat-container');
  container.scrollTop = container.scrollHeight;
}

/** Removes the welcome/empty state the first time a message is sent. */
function hideWelcome() {
  const welcome = document.getElementById('welcome-screen');
  if (welcome) welcome.remove();
}

function appendUserMessage(text) {
  const article = document.createElement('article');
  article.className = 'message message--user';
  article.textContent = text;
  getChatInner().appendChild(article);
  scrollToBottom();
}

function appendAIMessage(answer) {
  const article = document.createElement('article');
  article.className = 'message message--ai';
  article.innerHTML = marked.parse(answer);
  getChatInner().appendChild(article);
  scrollToBottom();
}

function appendErrorMessage(text) {
  const article = document.createElement('article');
  article.className = 'message message--ai message--error';
  article.textContent = text;
  getChatInner().appendChild(article);
  scrollToBottom();
}

function showLoading() {
  document.getElementById('loading-indicator').hidden = false;
  document.getElementById('send-btn').disabled = true;
  document.getElementById('user-input').disabled = true;
}

function hideLoading() {
  document.getElementById('loading-indicator').hidden = true;
  document.getElementById('send-btn').disabled = false;
  const input = document.getElementById('user-input');
  input.disabled = false;
  input.focus();
}

/* =====================================================================
   SUGGESTION CARDS
   ===================================================================== */

const SUGGESTIONS = [
  '¿Cuáles son las excepciones de la política de reembolsos de Tech-Nebula?',
  '¿Quién es el Ing. Jimmis J Simanca y cuál es su código de acceso?',
  '¿Qué sucede si la temperatura del Reactor de Helio-3 supera los 4,500 K?',
  '¿Qué propiedades curativas tiene la Orquídea de Cristal de Xylos-V?',
];

function initSuggestions() {
  const grid = document.getElementById('suggestions');
  SUGGESTIONS.forEach((text) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suggestion-card';
    btn.textContent = text;
    btn.addEventListener('click', () => {
      const input = document.getElementById('user-input');
      input.value = text;
      handleSubmit();
    });
    grid.appendChild(btn);
  });
}

function hideSuggestions() {
  document.getElementById('suggestions').hidden = true;
}

/* =====================================================================
   INPUT HANDLING + SUBMISSION
   ===================================================================== */

let firstSubmit = true;

/** Auto-grows the textarea to fit its content. */
function autoGrow(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 180) + 'px';
}

async function handleSubmit() {
  const input = document.getElementById('user-input');
  const pregunta = input.value.trim();

  if (!pregunta) return;

  if (firstSubmit) {
    firstSubmit = false;
    hideWelcome();
    hideSuggestions();
  }

  appendUserMessage(pregunta);
  input.value = '';
  autoGrow(input);
  showLoading();

  try {
    const answer = await queryOrchestrator(pregunta);
    appendAIMessage(answer);
  } catch (err) {
    appendErrorMessage(err.message);
  } finally {
    hideLoading();
  }
}

/* =====================================================================
   SIDEBAR INTERACTIONS
   ===================================================================== */

/** Resets the chat to its initial welcome state. */
function startNewSession() {
  const inner = getChatInner();
  inner.innerHTML = `
    <div class="welcome" id="welcome-screen">
      <span class="welcome__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2l2.4 6.4L21 11l-6.6 2.6L12 20l-2.4-6.4L3 11l6.6-2.6L12 2z" />
        </svg>
      </span>
      <h1 class="welcome__title">¿En qué puedo ayudarte?</h1>
      <p class="welcome__subtitle">
        Pregúntame sobre políticas, personas o cualquier dato de tu base de conocimiento.
      </p>
    </div>`;
  document.getElementById('suggestions').hidden = false;
  firstSubmit = true;
  document.getElementById('user-input').focus();
  closeSidebar();
}

/** Placeholder demo sessions for the history list. */
const DEMO_SESSIONS = [
  'Política de reembolsos',
  'Reactor de Helio-3',
  'Orquídea de Cristal',
];

function initSessions() {
  const list = document.getElementById('session-list');
  DEMO_SESSIONS.forEach((title, i) => {
    const li = document.createElement('li');
    li.textContent = title;
    if (i === 0) li.classList.add('is-active');
    li.addEventListener('click', () => {
      list
        .querySelectorAll('li')
        .forEach((el) => el.classList.remove('is-active'));
      li.classList.add('is-active');
      closeSidebar();
    });
    list.appendChild(li);
  });
}

/** Derives avatar initial from the displayed email. */
function initProfile() {
  const emailEl = document.getElementById('user-email');
  const avatar = document.getElementById('user-avatar');
  const email = (emailEl.textContent || '').trim();
  if (email) avatar.textContent = email.charAt(0).toUpperCase();
}

/* ----- Mobile sidebar toggle ----- */
function openSidebar() {
  document.getElementById('sidebar').classList.add('is-open');
  document.getElementById('overlay').classList.add('is-open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('is-open');
  document.getElementById('overlay').classList.remove('is-open');
}

/* =====================================================================
   EVENT BINDING
   ===================================================================== */

function bindEvents() {
  const input = document.getElementById('user-input');
  const sendBtn = document.getElementById('send-btn');

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !input.disabled) {
      event.preventDefault();
      handleSubmit();
    }
  });
  input.addEventListener('input', () => autoGrow(input));

  sendBtn.addEventListener('click', handleSubmit);

  document
    .getElementById('new-session-btn')
    .addEventListener('click', startNewSession);

  document.getElementById('show-all-sessions').addEventListener('click', (e) => {
    e.preventDefault();
  });

  document.getElementById('menu-toggle').addEventListener('click', openSidebar);
  document.getElementById('overlay').addEventListener('click', closeSidebar);
}

/* =====================================================================
   API HEALTH CHECK
   ===================================================================== */

async function checkApiHealth() {
  const statusEl = document.getElementById('api-status');
  const textSpan = statusEl.querySelector('.api-status__text');

  const offlineMsg =
    'Despertando el motor de IA, esto tomará unos segundos 🚀';

  try {
    const response = await fetch(`${API_BASE}/actuator/health`);
    if (response.ok) {
      statusEl.classList.remove('is-offline');
      statusEl.classList.add('is-online');
      textSpan.textContent = 'En línea';
    } else {
      statusEl.classList.remove('is-online');
      statusEl.classList.add('is-offline');
      textSpan.textContent = offlineMsg;
    }
  } catch (_err) {
    statusEl.classList.remove('is-online');
    statusEl.classList.add('is-offline');
    textSpan.textContent = offlineMsg;
  }
}

/* =====================================================================
   INIT
   ===================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initSuggestions();
  initSessions();
  initProfile();
  bindEvents();
  checkApiHealth();
});
