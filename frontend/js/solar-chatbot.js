/**
 * SolarBot - AI Solar Assistant
 * Uses Google Gemini API (FREE) — no backend needed for chat.
 * White & Orange theme.
 *
 * HOW TO GET FREE API KEY:
 * 1. Go to https://aistudio.google.com/app/apikey
 * 2. Sign in with your Google account (no credit card needed)
 * 3. Click "Create API Key"
 * 4. Paste the key below in GEMINI_API_KEY
 */

(function () {
  // ─── ✅ ONLY CHANGE THIS LINE — paste your free Groq API key here ────────
  // Get FREE key at: https://console.groq.com  (sign up → API Keys → Create)
  const GROQ_API_KEY = "Add_your_real_groq_api_key_here";
  // ─────────────────────────────────────────────────────────────────────────

  // ─── Fonts ───────────────────────────────────────────────────────────────
  const fontLink = document.createElement("link");
  fontLink.rel = "stylesheet";
  fontLink.href =
    "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Sora:wght@400;600;700&display=swap";
  document.head.appendChild(fontLink);

  // ─── Styles ──────────────────────────────────────────────────────────────
  const style = document.createElement("style");
  style.textContent = `
    :root {
      --sb-bg: #ffffff;
      --sb-border: #e8e0d8;
      --sb-accent: #f0a500;
      --sb-accent2: #ff6b35;
      --sb-accent-light: rgba(240,165,0,0.10);
      --sb-text: #1a1a1a;
      --sb-muted: #aaaaaa;
      --sb-radius: 20px;
      --sb-shadow: 0 8px 48px rgba(0,0,0,0.13), 0 2px 8px rgba(240,165,0,0.08);
      --sb-glow: 0 0 28px rgba(240,165,0,0.22);
    }
    #solarbot-fab {
      position: fixed; bottom: 28px; right: 28px;
      width: 62px; height: 62px; border-radius: 50%;
      background: linear-gradient(135deg, var(--sb-accent), var(--sb-accent2));
      border: none; cursor: pointer; z-index: 99998;
      display: flex; align-items: center; justify-content: center;
      box-shadow: var(--sb-shadow), var(--sb-glow); outline: none;
      transition: transform 0.22s cubic-bezier(.34,1.56,.64,1), box-shadow 0.2s;
    }
    #solarbot-fab:hover { transform: scale(1.13) rotate(-8deg); box-shadow: 0 14px 52px rgba(240,165,0,0.28), 0 0 40px rgba(240,165,0,0.22); }
    #solarbot-fab svg { width: 28px; height: 28px; fill: #fff; }
    #solarbot-fab .sb-badge {
      position: absolute; top: -2px; right: -2px;
      width: 16px; height: 16px; background: #22c55e;
      border-radius: 50%; border: 2.5px solid #fff;
      animation: sb-pulse 2s infinite;
    }
    @keyframes sb-pulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.35);opacity:0.65} }
    #solarbot-window {
      position: fixed; bottom: 104px; right: 28px;
      width: 395px; height: 590px;
      background: var(--sb-bg); border: 1.5px solid var(--sb-border);
      border-radius: var(--sb-radius); box-shadow: var(--sb-shadow);
      z-index: 99999; display: flex; flex-direction: column; overflow: hidden;
      font-family: 'DM Sans', sans-serif; font-size: 14px; color: var(--sb-text);
      opacity: 0; transform: translateY(24px) scale(0.95); pointer-events: none;
      transition: opacity 0.28s ease, transform 0.3s cubic-bezier(.34,1.28,.64,1);
    }
    #solarbot-window.sb-open { opacity:1; transform:translateY(0) scale(1); pointer-events:all; }
    .sb-header {
      background: linear-gradient(135deg,#fff9ef,#fff3dc);
      border-bottom: 1.5px solid #f5e0b0;
      padding: 14px 18px; display: flex; align-items: center; gap: 12px; flex-shrink: 0;
    }
    .sb-header-icon {
      width:40px; height:40px;
      background: linear-gradient(135deg,var(--sb-accent),var(--sb-accent2));
      border-radius:12px; display:flex; align-items:center; justify-content:center;
      flex-shrink:0; box-shadow:0 2px 10px rgba(240,165,0,0.25);
    }
    .sb-header-icon svg { width:22px; height:22px; fill:#fff; }
    .sb-header-text { flex:1; }
    .sb-header-title { font-family:'Sora',sans-serif; font-weight:700; font-size:15px; color:#1a1a1a; line-height:1.2; }
    .sb-header-sub { font-size:11px; color:#22c55e; margin-top:2px; display:flex; align-items:center; gap:5px; font-weight:500; }
    .sb-header-sub::before { content:''; width:6px; height:6px; background:#22c55e; border-radius:50%; display:inline-block; animation:sb-pulse 2s infinite; }
    .sb-close { background:none; border:none; cursor:pointer; color:var(--sb-muted); padding:5px; border-radius:8px; transition:color 0.15s,background 0.15s; line-height:1; }
    .sb-close:hover { color:var(--sb-text); background:#f0e8d8; }
    .sb-close svg { width:18px; height:18px; fill:none; display:block; }
    .sb-quick-row { padding:10px 14px 2px; display:flex; gap:6px; flex-wrap:wrap; flex-shrink:0; background:#fff; }
    .sb-quick-btn {
      background:#fff; border:1.5px solid #f0d89a; border-radius:20px;
      color:#a07000; font-size:11.5px; padding:5px 12px; cursor:pointer;
      transition:all 0.15s; white-space:nowrap; font-family:'DM Sans',sans-serif; font-weight:500;
    }
    .sb-quick-btn:hover { border-color:var(--sb-accent); color:var(--sb-accent); background:var(--sb-accent-light); }
    .sb-messages { flex:1; overflow-y:auto; padding:14px; display:flex; flex-direction:column; gap:12px; scroll-behavior:smooth; background:#fafafa; }
    .sb-messages::-webkit-scrollbar { width:4px; }
    .sb-messages::-webkit-scrollbar-thumb { background:#e8d8b8; border-radius:4px; }
    .sb-msg { display:flex; gap:8px; max-width:100%; animation:sb-msgIn 0.22s ease; }
    @keyframes sb-msgIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    .sb-msg.sb-user { flex-direction:row-reverse; }
    .sb-avatar { width:30px; height:30px; border-radius:9px; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:15px; }
    .sb-msg.sb-bot .sb-avatar { background:linear-gradient(135deg,#ffe5b0,#ffd080); border:1.5px solid #f5c84a; }
    .sb-msg.sb-user .sb-avatar { background:linear-gradient(135deg,#f0a500,#ff6b35); }
    .sb-bubble { max-width:calc(100% - 46px); padding:10px 14px; border-radius:15px; line-height:1.65; font-size:13.5px; }
    .sb-msg.sb-bot .sb-bubble { background:#fff; border:1.5px solid #ede8e0; border-top-left-radius:4px; color:#1a1a1a; box-shadow:0 1px 4px rgba(0,0,0,0.06); }
    .sb-msg.sb-user .sb-bubble { background:linear-gradient(135deg,#f0a500,#ff6b35); border-top-right-radius:4px; color:#fff; box-shadow:0 2px 8px rgba(240,165,0,0.25); }
    .sb-bubble strong { color:#c07800; font-weight:600; }
    .sb-msg.sb-user .sb-bubble strong { color:#fff3cc; }
    .sb-bubble ul { margin:6px 0 0 0; padding-left:16px; }
    .sb-bubble ul li { margin-bottom:3px; }
    .sb-bubble code { background:#fff3d6; color:#a06800; padding:1px 6px; border-radius:4px; font-size:12px; font-family:'Courier New',monospace; }
    .sb-bubble p { margin:0 0 6px; }
    .sb-bubble p:last-child { margin-bottom:0; }
    .sb-typing .sb-bubble { padding:13px 16px; }
    .sb-dots { display:flex; gap:5px; align-items:center; }
    .sb-dot { width:7px; height:7px; background:#d4a840; border-radius:50%; animation:sb-bounce 1.2s infinite; }
    .sb-dot:nth-child(2){animation-delay:0.2s} .sb-dot:nth-child(3){animation-delay:0.4s}
    @keyframes sb-bounce { 0%,60%,100%{transform:translateY(0);opacity:0.5} 30%{transform:translateY(-6px);background:var(--sb-accent);opacity:1} }
    .sb-input-area { border-top:1.5px solid #ede8e0; padding:12px 14px; display:flex; gap:8px; align-items:flex-end; background:#fff; flex-shrink:0; }
    .sb-input { flex:1; background:#f8f4ee; border:1.5px solid #e8d8b8; border-radius:13px; padding:9px 13px; color:#1a1a1a; font-size:13.5px; font-family:'DM Sans',sans-serif; resize:none; outline:none; min-height:38px; max-height:100px; line-height:1.5; transition:border-color 0.15s,background 0.15s; }
    .sb-input:focus { border-color:var(--sb-accent); background:#fffbf2; }
    .sb-input::placeholder { color:#bbb; }
    .sb-send { width:40px; height:40px; background:linear-gradient(135deg,var(--sb-accent),var(--sb-accent2)); border:none; border-radius:11px; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; transition:transform 0.15s,box-shadow 0.15s; box-shadow:0 2px 8px rgba(240,165,0,0.28); }
    .sb-send:hover { transform:scale(1.1); box-shadow:0 4px 16px rgba(240,165,0,0.38); }
    .sb-send:disabled { opacity:0.38; cursor:not-allowed; transform:none; box-shadow:none; }
    .sb-send svg { width:17px; height:17px; fill:#fff; }
    .sb-footer { text-align:center; font-size:10.5px; color:#bbb; padding:5px 14px 9px; background:#fff; border-top:1px solid #f0ebe0; flex-shrink:0; }
    .sb-footer span { color:var(--sb-accent); font-weight:600; }
    @media(max-width:480px){ #solarbot-window{width:calc(100vw - 20px);right:10px;bottom:92px;height:72vh} #solarbot-fab{bottom:18px;right:18px} }
  `;
  document.head.appendChild(style);

  // ─── HTML ─────────────────────────────────────────────────────────────────
  const wrapper = document.createElement("div");
  wrapper.id = "solarbot-root";
  wrapper.innerHTML = `
    <button id="solarbot-fab" aria-label="Open Solar Assistant">
      <svg viewBox="0 0 24 24"><path d="M12 2a1 1 0 0 1 1 1v1.07A7.002 7.002 0 0 1 19 11h1a1 1 0 1 1 0 2h-1a7.002 7.002 0 0 1-6 6.93V21a1 1 0 1 1-2 0v-1.07A7.002 7.002 0 0 1 5 13H4a1 1 0 1 1 0-2h1a7.002 7.002 0 0 1 6-6.93V3a1 1 0 0 1 1-1zm0 4a5 5 0 1 0 0 10A5 5 0 0 0 12 6zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>
      <div class="sb-badge"></div>
    </button>
    <div id="solarbot-window" role="dialog" aria-label="Solar AI Assistant">
      <div class="sb-header">
        <div class="sb-header-icon">
          <svg viewBox="0 0 24 24"><path d="M12 2a1 1 0 0 1 1 1v1.07A7.002 7.002 0 0 1 19 11h1a1 1 0 1 1 0 2h-1a7.002 7.002 0 0 1-6 6.93V21a1 1 0 1 1-2 0v-1.07A7.002 7.002 0 0 1 5 13H4a1 1 0 1 1 0-2h1a7.002 7.002 0 0 1 6-6.93V3a1 1 0 0 1 1-1zm0 4a5 5 0 1 0 0 10A5 5 0 0 0 12 6zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>
        </div>
        <div class="sb-header-text">
          <div class="sb-header-title">Solar AI Assistant</div>
          <div class="sb-header-sub">Online — Ready to help</div>
        </div>
        <button class="sb-close" id="solarbot-close" aria-label="Close">
          <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="sb-quick-row" id="sb-quick-row">
        <button class="sb-quick-btn" data-q="How does the solar simulation work?">🔬 Simulation</button>
        <button class="sb-quick-btn" data-q="How is the solar cost estimated?">💰 Cost Estimate</button>
        <button class="sb-quick-btn" data-q="What is AI panel tracking?">🤖 AI Tracking</button>
        <button class="sb-quick-btn" data-q="How does subsidy work in India?">🏛️ Subsidy</button>
        <button class="sb-quick-btn" data-q="What is payback period?">📈 Payback</button>
        <button class="sb-quick-btn" data-q="How to read my solar report?">📄 Reports</button>
      </div>
      <div class="sb-messages" id="sb-messages"></div>
      <div class="sb-input-area">
        <textarea class="sb-input" id="sb-input" placeholder="Ask about solar simulation, estimation, costs…" rows="1"></textarea>
        <button class="sb-send" id="sb-send" aria-label="Send">
          <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </div>
      <div class="sb-footer">Powered by <span>Groq AI</span> · Solar Tracking &amp; Estimation System</div>
    </div>
  `;
  document.body.appendChild(wrapper);

  // ─── Elements ─────────────────────────────────────────────────────────────
  const fab        = document.getElementById("solarbot-fab");
  const win        = document.getElementById("solarbot-window");
  const closeBtn   = document.getElementById("solarbot-close");
  const messagesEl = document.getElementById("sb-messages");
  const inputEl    = document.getElementById("sb-input");
  const sendBtn    = document.getElementById("sb-send");
  const quickRow   = document.getElementById("sb-quick-row");

  let isOpen    = false;
  let isLoading = false;
  const conversationHistory = []; // Gemini format: [{role, parts}]

  // ─── System prompt ────────────────────────────────────────────────────────
  const SYSTEM_PROMPT = `You are SolarBot, an expert AI assistant for the Solar Tracking & Estimation System — a full-stack web application built with Python Flask and HTML/CSS/JS.

APP PURPOSE: Solar energy planning platform. Users can:
- Simulate solar panel performance (fixed tilt vs AI-tracked panels)
- Estimate solar system costs for homes and open land
- View ROI, savings, payback period, net-metering projections
- Download PDF reports and track report history

MODULES:
1. Simulation (simulation.html): Compare fixed-tilt vs AI-tracked panels. Inputs: panel angle, temperature, system loss %, sunlight hours. AI tracking improves yield by 15-30%.
2. Estimation (estimation.html): Calculate system size, cost, ROI. Inputs: area (sqft/sqm), monthly bill (rupees), panel wattage, location. Two types: Home/Rooftop and Open Land.
3. Reports (reports.html): View/download/clear simulation and estimation history.
4. Dashboard: Overview with summary cards, notifications (subsidy, price alert, weekly summary).

COSTS & FINANCIALS (India):
- Installed cost: 45,000 to 70,000 rupees per kW
- PM Surya Ghar Yojana: 40% subsidy for residential up to 3kW, 20% for 3-10kW
- Payback period: typically 4-8 years
- LCOE: 2-4 rupees per kWh
- Net metering: excess fed back to grid for credit
- 25-year panel warranty (Waaree, Adani, Vikram Solar)

SOLAR CONCEPTS:
- Peak sunlight hours in India: 4.5-6.5 hrs/day
- Panel efficiency: 15-22%
- AI single-axis tracking: +15-30% over fixed tilt
- System losses: 10-25% (inverter, dust, shading, wiring)

RESPONSE RULES:
- Be concise, helpful, and friendly
- Use emojis sparingly
- Suggest relevant module/page when appropriate
- Use bullet points and bold for clarity
- Keep responses under 250 words unless truly needed`;

  // ─── Toggle ────────────────────────────────────────────────────────────────
  function openChat() {
    isOpen = true;
    win.classList.add("sb-open");
    if (messagesEl.children.length === 0) addWelcome();
  }
  function closeChat() {
    isOpen = false;
    win.classList.remove("sb-open");
  }
  fab.addEventListener("click", () => (isOpen ? closeChat() : openChat()));
  closeBtn.addEventListener("click", closeChat);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) closeChat(); });

  // ─── Welcome ──────────────────────────────────────────────────────────────
  function addWelcome() {
    addMessage("bot", `👋 Hi! I'm <strong>SolarBot</strong>, your AI solar assistant.<br><br>I can help you with:<br>
      <ul>
        <li>Understanding <strong>simulation results</strong> (fixed vs AI-tracked panels)</li>
        <li>Interpreting your <strong>cost estimation</strong> and savings</li>
        <li>Explaining <strong>subsidies</strong>, payback, and ROI</li>
        <li>Navigating the app's <strong>features and reports</strong></li>
      </ul>
      What would you like to know? ☀️`);
  }

  // ─── Quick prompts ────────────────────────────────────────────────────────
  quickRow.querySelectorAll(".sb-quick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = btn.getAttribute("data-q");
      if (q && !isLoading) { quickRow.style.display = "none"; sendMessage(q); }
    });
  });

  // ─── Send — calls Gemini API (FREE) ──────────────────────────────────────
  async function sendMessage(text) {
    if (!text.trim() || isLoading) return;
    quickRow.style.display = "none";
    addMessage("user", escapeHtml(text));
    inputEl.value = "";
    autoResize();

    conversationHistory.push({ role: "user", content: text });

    const typingId = addTyping();
    isLoading = true;
    sendBtn.disabled = true;

    try {
      // Build messages: system prompt + conversation history
      const messages = [
        { role: "system", content: SYSTEM_PROMPT },
        ...conversationHistory
      ];

      const res = await fetch("Add_your_real_groq_api_key_here", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages,
          max_tokens: 800,
          temperature: 0.7
        })
      });

      const data = await res.json();
      removeTyping(typingId);

      if (!res.ok || data.error) {
        const err = data?.error?.message || "API error. Check your Groq API key.";
        addMessage("bot", `⚠️ ${escapeHtml(err)}`);
        conversationHistory.pop();
        return;
      }

      const reply = data?.choices?.[0]?.message?.content
        || "Sorry, I couldn't get a response. Please try again.";

      conversationHistory.push({ role: "assistant", content: reply });
      addMessage("bot", formatMarkdown(reply));

    } catch (err) {
      removeTyping(typingId);
      addMessage("bot", "⚠️ Network error. Please check your connection and try again.");
      conversationHistory.pop();
      console.error("SolarBot error:", err);
    } finally {
      isLoading = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  sendBtn.addEventListener("click", () => sendMessage(inputEl.value));
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(inputEl.value); }
  });
  inputEl.addEventListener("input", autoResize);

  function autoResize() {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 100) + "px";
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  function addMessage(role, html) {
    const msg = document.createElement("div");
    msg.className = `sb-msg sb-${role}`;
    const avatar = document.createElement("div");
    avatar.className = "sb-avatar";
    avatar.textContent = role === "bot" ? "🤖" : getUserInitial();
    const bubble = document.createElement("div");
    bubble.className = "sb-bubble";
    bubble.innerHTML = html;
    msg.appendChild(avatar);
    msg.appendChild(bubble);
    messagesEl.appendChild(msg);
    scrollBottom();
    return msg;
  }

  function addTyping() {
    const id = "typing-" + Date.now();
    const msg = document.createElement("div");
    msg.className = "sb-msg sb-bot sb-typing";
    msg.id = id;
    msg.innerHTML = `<div class="sb-avatar">🤖</div><div class="sb-bubble"><div class="sb-dots"><div class="sb-dot"></div><div class="sb-dot"></div><div class="sb-dot"></div></div></div>`;
    messagesEl.appendChild(msg);
    scrollBottom();
    return id;
  }

  function removeTyping(id) { const el = document.getElementById(id); if (el) el.remove(); }
  function scrollBottom() { messagesEl.scrollTop = messagesEl.scrollHeight; }

  function getUserInitial() {
    try { return (JSON.parse(localStorage.getItem("solar_user") || "{}").first_name || "U")[0].toUpperCase(); }
    catch { return "U"; }
  }

  function escapeHtml(t) {
    return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function formatMarkdown(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`(.*?)`/g, "<code>$1</code>")
      .replace(/^#{1,3} (.+)$/gm, "<strong>$1</strong>")
      .replace(/^- (.+)$/gm, "<li>$1</li>")
      .replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>")
      .replace(/\n\n/g, "<br><br>")
      .replace(/\n/g, "<br>");
  }
})();