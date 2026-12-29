import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  UserRound,
} from "lucide-react";
import { api } from "../lib/api";
import { apiFetch } from "../lib/apiClient";

type Citation = {
  documentId?: string;
  title: string;
  sourceClass: string;
  version: string;
  sourceRef?: string | null;
  publishingAuthority?: string | null;
  publicationDate?: string | null;
  effectiveDate?: string | null;
  jurisdiction?: string;
  documentType?: string;
  isNationalPolicy?: boolean;
};
type Message = {
  role: "assistant" | "user";
  text: string;
  meta?: string;
  citations?: Citation[];
  groundingStatus?: string;
  safetyFlags?: string[];
  error?: boolean;
};

const safeHref = (raw?: string | null) => {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
};

type Conversation = {
  id: string;
  title: string;
  createdAt: string;
  messages: Message[];
};

const WELCOME_MESSAGE: Message = {
  role: "assistant",
  text: "Hello. I am the Medilink AI assistant powered through the central Medilink Backend AI Gateway (/api/v1/ai). Ask about approved hospital policies, SOPs, or clinical workflows.",
};

export default function AiChatView() {
  const [conversations, setConversations] = useState<Conversation[]>([
    { id: "default", title: "New conversation", createdAt: new Date().toISOString(), messages: [WELCOME_MESSAGE] },
  ]);
  const [activeId, setActiveId] = useState("default");
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [routingPolicy, setRoutingPolicy] = useState<string>("LOCAL_ONLY");
  const [runtimeStatus, setRuntimeStatus] = useState<string>("CHECKING");
  const abortRef = useRef<AbortController | null>(null);

  const activeConv = conversations.find((c) => c.id === activeId) || conversations[0];
  const messages = activeConv.messages;

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([api.get("/api/v1/ai/settings"), api.get("/api/v1/ai/models/health")]).then(
      ([sRes, hRes]) => {
        if (!mounted) return;
        if (sRes.status === "fulfilled" && sRes.value.data?.routingPolicy) {
          setRoutingPolicy(String(sRes.value.data.routingPolicy));
        }
        if (hRes.status === "fulfilled" && hRes.value.data?.status) {
          setRuntimeStatus(String(hRes.value.data.status));
        } else {
          setRuntimeStatus("RUNTIME_UNAVAILABLE");
        }
      },
    );
    return () => {
      mounted = false;
      abortRef.current?.abort();
    };
  }, []);

  const updateActiveMessages = (updater: (prev: Message[]) => Message[], nextTitle?: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeId) return c;
        return {
          ...c,
          title: nextTitle && c.title === "New conversation" ? nextTitle.slice(0, 38) : c.title,
          messages: updater(c.messages),
        };
      }),
    );
  };

  const startNewConversation = () => {
    abortRef.current?.abort();
    const id = `conv-${Date.now()}`;
    setConversations((prev) => [
      { id, title: "New conversation", createdAt: new Date().toISOString(), messages: [WELCOME_MESSAGE] },
      ...prev.slice(0, 14),
    ]);
    setActiveId(id);
    setBusy(false);
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  const ask = async (event: FormEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setQuestion("");

    updateActiveMessages(
      (current) => [...current, { role: "user", text }, { role: "assistant", text: "", meta: "Connecting…" }],
      text,
    );
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let streamCitations: Citation[] = [];
    let streamGroundingStatus = "";
    let streamedText = "";

    try {
      const res = await apiFetch("/api/v1/ai/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ question: text, moduleId: 23, moduleName: "AI Assistant" }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.message || `AI Gateway returned HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) {
            currentEvent = "message";
            continue;
          }
          if (trimmed.startsWith("event:")) {
            currentEvent = trimmed.slice(6).trim();
            continue;
          }
          if (!trimmed.startsWith("data:")) continue;
          const raw = trimmed.slice(5).trim();
          if (!raw) continue;
          let payload: any = null;
          try {
            payload = JSON.parse(raw);
          } catch {
            continue;
          }

          if (currentEvent === "citations" && Array.isArray(payload?.citations)) {
            streamCitations = payload.citations;
            if (typeof payload?.groundingStatus === "string") {
              streamGroundingStatus = payload.groundingStatus;
            }
          } else if (currentEvent === "token" && typeof payload?.delta === "string") {
            streamedText += payload.delta;
            updateActiveMessages((curr) => {
              const next = [...curr];
              const last = next.length - 1;
              if (last >= 0 && next[last].role === "assistant") {
                next[last] = {
                  role: "assistant",
                  text: streamedText,
                  meta: `Streaming · ${routingPolicy}`,
                  citations: streamCitations,
                  groundingStatus: streamGroundingStatus || undefined,
                };
              }
              return next;
            });
          } else if (currentEvent === "done") {
            const failed = payload?.status === "FAILED" || payload?.status === "CANCELLED";
            updateActiveMessages((curr) => {
              const next = [...curr];
              const last = next.length - 1;
              if (last >= 0 && next[last].role === "assistant") {
                next[last] = failed
                  ? {
                      role: "assistant",
                      error: true,
                      text:
                        payload?.message ||
                        "No validated local or approved cloud AI runtime is currently available.",
                      meta: [payload?.errorCode || "UNAVAILABLE", routingPolicy].join(" · "),
                      citations: Array.isArray(payload?.citations) ? payload.citations : streamCitations,
                      groundingStatus: payload?.groundingStatus || streamGroundingStatus || undefined,
                      safetyFlags: Array.isArray(payload?.safetyFlags) ? payload.safetyFlags : undefined,
                    }
                  : {
                      role: "assistant",
                      text: payload?.text || streamedText || "No answer was returned.",
                      meta: [payload?.modelKey, payload?.deploymentUsed, payload?.advisoryLabel]
                        .filter(Boolean)
                        .join(" · "),
                      citations: Array.isArray(payload?.citations) ? payload.citations : streamCitations,
                      groundingStatus: payload?.groundingStatus || streamGroundingStatus || undefined,
                      safetyFlags: Array.isArray(payload?.safetyFlags) ? payload.safetyFlags : undefined,
                    };
              }
              return next;
            });
          } else if (currentEvent === "error") {
            throw new Error(payload?.message || "Streaming error.");
          }
        }
      }
    } catch (error: any) {
      if (error?.name === "AbortError") {
        updateActiveMessages((curr) => {
          const next = [...curr];
          const last = next.length - 1;
          if (last >= 0 && next[last].role === "assistant") {
            next[last] = {
              role: "assistant",
              error: true,
              text: streamedText || "Request cancelled.",
              meta: "CANCELLED_BY_USER",
              citations: streamCitations,
            };
          }
          return next;
        });
      } else {
        const msg = error?.message || "The AI Gateway is currently unavailable.";
        updateActiveMessages((curr) => {
          const next = [...curr];
          const last = next.length - 1;
          if (last >= 0 && next[last].role === "assistant") {
            next[last] = { role: "assistant", error: true, text: String(msg), meta: routingPolicy };
          }
          return next;
        });
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  return (
    <main className="ai-chat-page">
      <header className="ai-chat-header">
        <div className="ai-chat-brand">
          <span>
            <Bot size={25} />
          </span>
          <div>
            <small>MEDILINK HYBRID AI GATEWAY · /api/v1/ai · {routingPolicy}</small>
            <h1>Hospital Knowledge Assistant</h1>
            <p>
              Runtime:{" "}
              <strong>{runtimeStatus === "ONLINE" ? "ONLINE" : "UNAVAILABLE (No live model server)"}</strong>{" "}
              · Grounded in approved hospital documents.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="form-btn form-btn-cancel flex items-center gap-1.5"
            onClick={startNewConversation}
          >
            <MessageSquarePlus size={15} /> New Chat
          </button>
          <div className="ai-chat-safety">
            <ShieldCheck size={16} /> Advisory only · Human reviewed
          </div>
        </div>
      </header>

      <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
        {conversations.map((conv) => (
          <button
            key={conv.id}
            type="button"
            onClick={() => setActiveId(conv.id)}
            className={`px-3 py-1.5 rounded text-xs whitespace-nowrap border ${
              conv.id === activeId
                ? "bg-teal-600 text-white border-teal-600"
                : "border-slate-300 dark:border-slate-700 opacity-80 hover:opacity-100"
            }`}
          >
            {conv.title}
          </button>
        ))}
      </div>

      <section className="ai-chat-shell">
        <div className="ai-chat-messages" aria-live="polite">
          {messages.map((message, index) => (
            <article key={`${message.role}-${index}`} className={`ai-chat-message ${message.role}`}>
              <div className="ai-chat-avatar">
                {message.role === "assistant" ? (
                  message.error ? <AlertCircle size={16} /> : <Sparkles size={16} />
                ) : (
                  <UserRound size={16} />
                )}
              </div>
              <div>
                <small>
                  {message.role === "assistant" ? "Medilink AI" : "You"}
                  {message.meta ? ` · ${message.meta}` : ""}
                </small>
                <p>{message.text || (busy ? "Routing through authorized AI Gateway…" : "")}</p>
                {message.groundingStatus === "NO_APPROVED_SOURCE_FOUND" ? (
                  <div className="mt-2 px-2.5 py-1.5 rounded text-xs border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
                    <strong>No authoritative approved source found:</strong> No approved Kenyan policy or facility document matched this query. An administrator must review and approve an official source before policy answers are issued.
                  </div>
                ) : null}
                {message.safetyFlags?.some((f) =>
                  ["FABRICATED_CITATION_INDEX", "INCORRECT_KENYAN_ACRONYM_EXPANSION", "UNGROUNDED_POLICY_CLAIM"].includes(f),
                ) ? (
                  <div className="mt-2 px-2.5 py-1.5 rounded text-xs border border-red-400/60 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-200">
                    <strong>Grounding warning:</strong> {message.safetyFlags.join(", ")}. Verify against the cited official source before acting.
                  </div>
                ) : null}
                {message.citations && message.citations.length > 0 ? (
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="font-semibold opacity-80">Supporting Approved Sources ({message.citations.length})</div>
                    <div className="flex flex-wrap gap-1.5">
                      {message.citations.map((c, idx) => {
                        const href = safeHref(c.sourceRef);
                        const scopeBadge = c.isNationalPolicy || c.jurisdiction === "NATIONAL_KENYA"
                          ? "NATIONAL"
                          : c.jurisdiction === "COUNTY"
                            ? "COUNTY"
                            : "FACILITY";
                        return (
                          <div
                            key={`${c.documentId || c.title}-${idx}`}
                            className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <strong>[{idx + 1}] {c.title}</strong>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  scopeBadge === "NATIONAL"
                                    ? "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200"
                                    : "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                                }`}
                              >
                                {scopeBadge}
                              </span>
                            </div>
                            <div className="opacity-75 mt-0.5">
                              {c.publishingAuthority ? `${c.publishingAuthority} · ` : ""}
                              v{c.version}
                              {c.publicationDate ? ` · Published ${c.publicationDate}` : ""}
                              {c.sourceClass ? ` · ${c.sourceClass}` : ""}
                              {href ? (
                                <>
                                  {" · "}
                                  <a href={href} target="_blank" rel="noopener noreferrer" className="underline">
                                    source
                                  </a>
                                </>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>

        <form className="ai-chat-compose module-form-body" onSubmit={ask}>
          <div className="module-form-grid">
            <div className="module-form-field is-wide">
              <textarea
                className="module-form-input"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask about an approved hospital policy, SOP, or workflow…"
                rows={2}
                disabled={busy}
              />
            </div>
          </div>
          <div className="module-form-footer flex gap-2 justify-end">
            {busy ? (
              <button
                type="button"
                className="form-btn form-btn-cancel flex items-center gap-1.5"
                onClick={stopStreaming}
              >
                <Square size={15} /> Stop
              </button>
            ) : null}
            <button
              type="submit"
              className="form-btn form-btn-primary module-form-submit"
              disabled={busy || !question.trim()}
              aria-label="Send question"
            >
              <Send size={17} /> Send
            </button>
          </div>
        </form>

        <p className="ai-chat-disclaimer">
          <ShieldCheck size={14} /> Medilink AI cannot confirm diagnoses, prescribe, approve financial transactions, merge patients, or edit HMIS records autonomously.
        </p>
      </section>
    </main>
  );
}
