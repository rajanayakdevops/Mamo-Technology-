import { useState, useRef, useEffect } from "react";
import { supabase } from "../utils/supabaseClient";

// ── icons (inline SVG to avoid any import changes in App.jsx) ─────────────────
const IconBot = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
    <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
  </svg>
);
const IconMic = ({ active }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={active ? "#ef4444" : "none"} stroke={active ? "#ef4444" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="2" width="6" height="12" rx="3"/>
    <path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>
  </svg>
);
const IconSend = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);
const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconStop = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <rect x="4" y="4" width="16" height="16" rx="2"/>
  </svg>
);

function renderMarkdown(text) {
  const lines = text.split("\n");
  const elements = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\* |^- /.test(line)) {
      const items = [];
      while (i < lines.length && /^\* |^- /.test(lines[i])) {
        items.push(lines[i].replace(/^\* |^- /, ""));
        i++;
      }
      elements.push(<ul key={i} style={{ margin: "4px 0", paddingLeft: 16 }}>{items.map((it, j) => <li key={j}>{inlineFormat(it)}</li>)}</ul>);
    } else if (line.trim() === "") {
      elements.push(<br key={i} />);
      i++;
    } else {
      elements.push(<p key={i} style={{ margin: "2px 0" }}>{inlineFormat(line)}</p>);
      i++;
    }
  }
  return elements;
}

function inlineFormat(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*")) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}

// ── styles (scoped, injected once) ────────────────────────────────────────────
const CSS = `
.ai-fab {
  position: fixed; z-index: 9000;
  width: 52px; height: 52px; border-radius: 50%;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  border: none; cursor: pointer; color: #fff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 20px rgba(99,102,241,0.45);
  transition: box-shadow 0.2s;
}
.ai-fab:hover { box-shadow: 0 6px 28px rgba(99,102,241,0.55); }

.ai-panel {
  position: fixed; z-index: 9000;
  width: 360px; max-width: calc(100vw - 40px);
  background: var(--surface1, #fff);
  border: 1.5px solid var(--border, #e5e7eb);
  border-radius: 16px;
  box-shadow: 0 12px 48px rgba(0,0,0,0.16);
  display: flex; flex-direction: column;
  overflow: hidden;
  animation: ai-slide-up 0.2s ease;
}
@keyframes ai-slide-up {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}

.ai-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px 12px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #fff;
}
.ai-header-title { font-size: 0.9rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.ai-header-close { background: none; border: none; color: #fff; cursor: pointer; opacity: 0.8; padding: 2px; display: flex; }
.ai-header-close:hover { opacity: 1; }

.ai-messages {
  flex: 1; overflow-y: auto; padding: 14px 14px 8px;
  display: flex; flex-direction: column; gap: 10px;
  min-height: 220px; max-height: 340px;
}

.ai-msg { display: flex; gap: 8px; align-items: flex-start; }
.ai-msg--user { flex-direction: row-reverse; }
.ai-msg-bubble {
  max-width: 82%; padding: 9px 13px; border-radius: 12px;
  font-size: 0.83rem; line-height: 1.5;
}
.ai-msg--bot .ai-msg-bubble {
  background: var(--surface2, #f3f4f6); color: var(--text, #111);
  border-bottom-left-radius: 4px;
}
.ai-msg--user .ai-msg-bubble {
  background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff;
  border-bottom-right-radius: 4px;
}
.ai-msg-avatar {
  width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 0.7rem; font-weight: 700;
}
.ai-msg--bot .ai-msg-avatar { background: #ede9fe; color: #6366f1; }
.ai-msg--user .ai-msg-avatar { background: #6366f1; color: #fff; }

.ai-typing { display: flex; gap: 4px; align-items: center; padding: 4px 0; }
.ai-typing span {
  width: 7px; height: 7px; border-radius: 50%; background: #a5b4fc;
  animation: ai-bounce 1.2s infinite;
}
.ai-typing span:nth-child(2) { animation-delay: 0.2s; }
.ai-typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes ai-bounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-6px); }
}

.ai-input-area {
  padding: 10px 12px 12px;
  border-top: 1px solid var(--border, #e5e7eb);
  display: flex; flex-direction: column; gap: 8px;
}
.ai-input-row { display: flex; gap: 8px; align-items: flex-end; }
.ai-textarea {
  flex: 1; resize: none; border: 1.5px solid var(--border, #e5e7eb);
  border-radius: 10px; padding: 8px 11px; font-size: 0.83rem;
  font-family: inherit; line-height: 1.45; outline: none;
  background: var(--surface2, #f9fafb); color: var(--text, #111);
  max-height: 100px; min-height: 38px;
  transition: border-color 0.15s;
}
.ai-textarea:focus { border-color: #6366f1; }
.ai-textarea::placeholder { color: var(--muted, #9ca3af); }

.ai-btn-mic {
  width: 38px; height: 38px; border-radius: 50%; border: 1.5px solid var(--border, #e5e7eb);
  background: var(--surface2, #f3f4f6); cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: border-color 0.15s, background 0.15s;
}
.ai-btn-mic:hover { border-color: #6366f1; }
.ai-btn-mic--active { border-color: #ef4444 !important; background: #fff1f2 !important; animation: ai-pulse 1.2s infinite; }
@keyframes ai-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.3); } 50% { box-shadow: 0 0 0 6px rgba(239,68,68,0); } }

.ai-btn-send {
  width: 38px; height: 38px; border-radius: 50%; border: none;
  background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: opacity 0.15s;
}
.ai-btn-send:disabled { opacity: 0.45; cursor: not-allowed; }

.ai-mic-hint {
  font-size: 0.72rem; color: #ef4444; text-align: center;
  display: flex; align-items: center; justify-content: center; gap: 6px;
}
.ai-error { font-size: 0.75rem; color: #ef4444; padding: 2px 4px; }
.ai-suggestions {
  display: flex; flex-wrap: wrap; gap: 6px; padding: 0 12px 10px;
}
.ai-suggestion-btn {
  font-size: 0.72rem; padding: 4px 10px; border-radius: 20px;
  border: 1px solid var(--border, #e5e7eb);
  background: var(--surface2, #f3f4f6); color: var(--text, #374151);
  cursor: pointer; transition: border-color 0.15s, background 0.15s;
  white-space: nowrap;
}
.ai-suggestion-btn:hover { border-color: #6366f1; background: #eef2ff; color: #6366f1; }
`;

function injectStyles() {
  if (document.getElementById("ai-assistant-styles")) return;
  const el = document.createElement("style");
  el.id = "ai-assistant-styles";
  el.textContent = CSS;
  document.head.appendChild(el);
}

const SUGGESTIONS = [
  "Pending payments?",
  "Total revenue this month",
  "Top customers",
  "Pending expense approvals",
  "GST collected",
  "Recent invoices",
];

const UpgradeCard = () => (
  <div style={{
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    borderRadius: 12, padding: "14px 16px", color: "#fff",
    display: "flex", flexDirection: "column", gap: 8,
  }}>
    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>Pro Feature</div>
    <div style={{ fontSize: "0.8rem", opacity: 0.92, lineHeight: 1.5 }}>
      This feature is available on the <strong>Pro plan</strong>. Upgrade now to unlock advanced billing automation, invoice creation, expense management, and much more.
    </div>
    <div style={{
      marginTop: 4, background: "#fff", color: "#6366f1",
      borderRadius: 8, padding: "7px 14px", fontSize: "0.8rem",
      fontWeight: 700, textAlign: "center", cursor: "default",
    }}>Upgrade to Pro</div>
  </div>
);


export default function AIAssistant({ companyId }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ right: 28, bottom: 28 });
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, startRight: 0, startBottom: 0 });

  function onHeaderMouseDown(e) {
    e.preventDefault();
    const d = dragRef.current;
    d.dragging = true;
    d.startX = e.clientX;
    d.startY = e.clientY;
    d.startRight = pos.right;
    d.startBottom = pos.bottom;

    function onMouseMove(ev) {
      if (!d.dragging) return;
      const dx = ev.clientX - d.startX;
      const dy = ev.clientY - d.startY;
      setPos({
        right: Math.max(8, d.startRight - dx),
        bottom: Math.max(8, d.startBottom - dy),
      });
    }
    function onMouseUp() {
      d.dragging = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    }
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }
  const [messages, setMessages] = useState([
    { role: "bot", text: "Hi! I'm your Smart Billing Desk assistant. Ask me anything about your invoices, payments, expenses, or customers." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState("");
  const [history, setHistory] = useState([]); // OpenAI message history

  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const textareaRef = useRef(null);

  useEffect(() => { injectStyles(); }, []);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!loading && open) textareaRef.current?.focus();
  }, [loading, open]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 100) + "px";
  }, [input]);

  async function getToken() {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }

  async function sendMessage(text) {
    const msg = text.trim();
    if (!msg || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: msg }]);
    setInput("");
    setLoading(true);

    try {
      const token = await getToken();
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: msg, history, companyId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Request failed");

      const reply = data.reply || "Sorry, I couldn't get a response.";
      setMessages((prev) => [...prev, { role: "bot", text: reply }]);
      // Update history for context
      setHistory((prev) => [
        ...prev,
        { role: "user", content: msg },
        { role: "assistant", content: reply },
      ].slice(-12));
    } catch (err) {
      setMessages((prev) => [...prev, { role: "bot", text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  // ── Microphone (Web Speech API first, fallback to MediaRecorder + Whisper) ──
  async function toggleMic() {
    setMicError("");

    // Try Web Speech API (Chrome/Edge — free, no server round-trip)
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SR();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setRecording(true);
      recognition.start();

      recognition.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        setRecording(false);
        sendMessage(transcript);
      };
      recognition.onerror = (e) => {
        setRecording(false);
        setMicError("Mic error: " + e.error);
      };
      recognition.onend = () => setRecording(false);
      return;
    }

    // Fallback: MediaRecorder → Whisper via OpenAI
    if (!recording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const mr = new MediaRecorder(stream);
        mediaRecorderRef.current = mr;
        mr.ondataavailable = (e) => audioChunksRef.current.push(e.data);
        mr.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
          await transcribeAndSend(blob);
        };
        mr.start();
        setRecording(true);
      } catch {
        setMicError("Microphone access denied.");
      }
    } else {
      mediaRecorderRef.current?.stop();
      setRecording(false);
    }
  }

  async function transcribeAndSend(blob) {
    setLoading(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append("file", blob, "audio.webm");
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (data.text) sendMessage(data.text);
      else setMicError("Could not transcribe audio.");
    } catch {
      setMicError("Transcription failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Floating button */}
      <button
        className="ai-fab"
        onClick={() => setOpen((o) => !o)}
        title="AI Assistant"
        type="button"
        style={{ bottom: pos.bottom, right: pos.right }}
      >
        {open ? <IconClose /> : <IconBot />}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="ai-panel" style={{ bottom: pos.bottom + 64, right: pos.right }}>
          {/* Header */}
          <div className="ai-header" onMouseDown={onHeaderMouseDown} style={{ cursor: "grab" }}>
            <div className="ai-header-title">
              <IconBot /> AI Assistant
            </div>
            <button className="ai-header-close" onClick={() => setOpen(false)} type="button">
              <IconClose />
            </button>
          </div>

          {/* Messages */}
          <div className="ai-messages">
            {messages.map((m, i) => (
              <div key={i} className={`ai-msg ai-msg--${m.role}`}>
                <div className="ai-msg-avatar">{m.role === "bot" ? "AI" : "You"}</div>
                <div className="ai-msg-bubble">{m.role === "bot" ? (m.text === "__UPGRADE_TO_PRO__" ? <UpgradeCard /> : renderMarkdown(m.text)) : m.text}</div>
              </div>
            ))}
            {loading && (
              <div className="ai-msg ai-msg--bot">
                <div className="ai-msg-avatar">AI</div>
                <div className="ai-msg-bubble">
                  <div className="ai-typing"><span /><span /><span /></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick suggestions (shown only at start) */}
          {messages.length <= 1 && (
            <div className="ai-suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="ai-suggestion-btn" type="button" onClick={() => sendMessage(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input area */}
          <div className="ai-input-area">
            {recording && (
              <div className="ai-mic-hint">
                <IconStop /> Listening… tap mic to stop
              </div>
            )}
            {micError && <div className="ai-error">{micError}</div>}
            <div className="ai-input-row">
              {/* Mic button */}
              <button
                type="button"
                className={`ai-btn-mic${recording ? " ai-btn-mic--active" : ""}`}
                onClick={toggleMic}
                title={recording ? "Stop recording" : "Speak your question"}
              >
                <IconMic active={recording} />
              </button>

              {/* Text input */}
              <textarea
                ref={textareaRef}
                className="ai-textarea"
                rows={1}
                placeholder="Ask anything… (Enter to send)"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading || recording}
              />

              {/* Send button */}
              <button
                type="button"
                className="ai-btn-send"
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading || recording}
                title="Send"
              >
                <IconSend />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
