"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Bot, User, Sparkles, Image, ExternalLink, Palette, Type, Layout, Trash2 } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: string;
  changes?: string | null;
  createdAt: string;
}

interface SiteConfig {
  siteTitle?: string;
  siteDescription?: string;
  brandColor?: string;
  secondaryColor?: string;
  logoUrl?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImageUrl?: string;
  heroStyle?: string;
  fontStyle?: string;
  buttonStyle?: string;
  aboutText?: string;
  aboutImageUrl?: string;
  announcement?: string;
  announcementColor?: string;
  footerText?: string;
  testimonials?: { name: string; text: string; role?: string }[];
  socialLinks?: { instagram?: string; facebook?: string; youtube?: string; website?: string };
  sections?: string[];
}

const QUICK_ACTIONS = [
  { label: "🎨 שנה צבעים", prompt: "אני רוצה לשנות את הצבע הראשי של האתר" },
  { label: "✍️ כותרת חדשה", prompt: "תכתוב לי כותרת שיווקית מושכת לאתר" },
  { label: "📸 תמונת Hero", prompt: "אני רוצה להוסיף תמונת Hero לאתר. הנה הלינק: " },
  { label: "💬 המלצות", prompt: "תוסיף סקשן המלצות לאתר" },
  { label: "📝 טקסט אודות", prompt: "תכתוב לי טקסט אודות מקצועי" },
  { label: "🎯 עיצוב מודרני", prompt: "תעצב לי את האתר בסגנון מודרני ונקי" },
];

export default function SiteBuilderPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>({});
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch("/api/site-chat")
      .then((r) => r.json())
      .then((data) => {
        setMessages(data.messages || []);
        setSiteConfig(data.siteConfig || {});
      })
      .finally(() => setInitialLoading(false));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text?: string) {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");

    // Extract image URLs from message
    const imageRegex = /https?:\/\/[^\s]+\.(jpg|jpeg|png|gif|webp|svg)[^\s]*/gi;
    const images = msg.match(imageRegex) || [];

    // Optimistic add
    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, role: "user", content: msg, createdAt: new Date().toISOString() }]);
    setLoading(true);

    try {
      const res = await fetch("/api/site-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, images }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          data.userMessage,
          data.assistantMessage,
        ]);
        setSiteConfig(data.siteConfig);
      }
    } catch {
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    }
    setLoading(false);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function formatChanges(changesStr: string | null | undefined) {
    if (!changesStr) return null;
    try {
      const changes = JSON.parse(changesStr);
      const keys = Object.keys(changes);
      if (keys.length === 0) return null;
      const labels: Record<string, string> = {
        siteTitle: "כותרת אתר",
        siteDescription: "תיאור",
        brandColor: "צבע ראשי",
        secondaryColor: "צבע משני",
        logoUrl: "לוגו",
        heroTitle: "כותרת Hero",
        heroSubtitle: "תת-כותרת",
        heroImageUrl: "תמונת Hero",
        heroStyle: "סגנון Hero",
        fontStyle: "גופן",
        buttonStyle: "כפתורים",
        aboutText: "אודות",
        aboutImageUrl: "תמונת אודות",
        announcement: "הודעה",
        footerText: "פוטר",
        testimonials: "המלצות",
        socialLinks: "רשתות חברתיות",
        sections: "סקשנים",
      };
      return keys.map((k) => labels[k] || k);
    } catch { return null; }
  }

  const previewUrl = typeof window !== "undefined"
    ? `${window.location.origin}/s/${encodeURIComponent("preview")}`
    : "";

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm">
            <Sparkles size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">בונה האתרים</h1>
            <p className="text-xs text-gray-500">ספר לי מה אתה רוצה באתר ואני אבנה לך</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              showPreview ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            <Layout size={16} />
            {showPreview ? "הסתר תצוגה" : "תצוגה מקדימה"}
          </button>
        </div>
      </div>

      <div className={`flex-1 flex gap-4 min-h-0 ${showPreview ? "" : ""}`}>
        {/* Chat Area */}
        <div className={`flex flex-col bg-white rounded-2xl border border-gray-100 shadow-sm ${showPreview ? "w-1/2" : "w-full"}`}>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {initialLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center mb-4">
                  <Sparkles size={28} className="text-purple-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">בוא נבנה לך אתר! ✨</h3>
                <p className="text-sm text-gray-500 mb-6 max-w-sm">
                  ספר לי איך אתה רוצה שהאתר שלך ייראה — צבעים, כותרות, תמונות, סגנון — ואני אבנה לך אותו.
                </p>
                <div className="grid grid-cols-2 gap-2 max-w-md w-full">
                  {QUICK_ACTIONS.map((action, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (action.prompt.endsWith(": ")) {
                          setInput(action.prompt);
                          inputRef.current?.focus();
                        } else {
                          sendMessage(action.prompt);
                        }
                      }}
                      className="text-right p-3 rounded-xl bg-gray-50 hover:bg-purple-50 hover:border-purple-200 border border-gray-100 text-sm text-gray-700 transition-all"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      msg.role === "user"
                        ? "bg-blue-100"
                        : "bg-gradient-to-br from-violet-100 to-purple-100"
                    }`}>
                      {msg.role === "user" ? <User size={14} className="text-blue-600" /> : <Bot size={14} className="text-purple-600" />}
                    </div>
                    <div className={`max-w-[80%] ${msg.role === "user" ? "text-right" : ""}`}>
                      <div className={`inline-block px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white rounded-br-md"
                          : "bg-gray-50 text-gray-800 rounded-bl-md"
                      }`}>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      {/* Show changes badge */}
                      {msg.role === "assistant" && msg.changes && (() => {
                        const changedFields = formatChanges(msg.changes);
                        if (!changedFields) return null;
                        return (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {changedFields.map((field, i) => (
                              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-700 text-[10px] font-medium rounded-full border border-green-100">
                                ✓ {field}
                              </span>
                            ))}
                          </div>
                        );
                      })()}
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        {new Date(msg.createdAt).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center">
                      <Bot size={14} className="text-purple-600" />
                    </div>
                    <div className="bg-gray-50 rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </>
            )}
          </div>

          {/* Input */}
          <div className="flex-shrink-0 p-4 border-t border-gray-100">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="תאר מה אתה רוצה באתר... (ניתן לצרף לינקים לתמונות)"
                  rows={1}
                  className="w-full px-4 py-3 pr-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none text-sm"
                  style={{ minHeight: "44px", maxHeight: "120px" }}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = "auto";
                    target.style.height = Math.min(target.scrollHeight, 120) + "px";
                  }}
                />
              </div>
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="w-11 h-11 flex items-center justify-center bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0 self-end"
              >
                <Send size={18} />
              </button>
            </div>
            <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-400">
              <span className="flex items-center gap-1"><Image size={10} /> שלח לינק לתמונה כדי להוסיף אותה</span>
              <span className="flex items-center gap-1"><Palette size={10} /> שלח צבע hex כמו #ff6600</span>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        {showPreview && (
          <div className="w-1/2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
              <span className="text-sm font-medium text-gray-700">תצוגה מקדימה</span>
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  {siteConfig.brandColor && (
                    <div className="w-4 h-4 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: siteConfig.brandColor }} />
                  )}
                  {siteConfig.secondaryColor && (
                    <div className="w-4 h-4 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: siteConfig.secondaryColor }} />
                  )}
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SitePreview config={siteConfig} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SitePreview({ config }: { config: SiteConfig }) {
  const brand = config.brandColor || "#2563eb";
  const secondary = config.secondaryColor || "#7c3aed";
  const fontClass = config.fontStyle === "elegant" ? "font-serif" : config.fontStyle === "playful" ? "" : "";
  const btnRadius = config.buttonStyle === "pill" ? "rounded-full" : config.buttonStyle === "square" ? "rounded-md" : "rounded-xl";

  return (
    <div className={`min-h-full ${fontClass}`} dir="rtl">
      {/* Announcement banner */}
      {config.announcement && (
        <div className="text-center py-2 px-4 text-sm text-white font-medium" style={{ backgroundColor: config.announcementColor || brand }}>
          {config.announcement}
        </div>
      )}

      {/* Hero */}
      <div
        className="relative overflow-hidden text-white px-6 py-12 text-center"
        style={{
          background: config.heroImageUrl
            ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.6)), url(${config.heroImageUrl}) center/cover`
            : `linear-gradient(135deg, ${brand}, ${secondary})`,
        }}
      >
        {config.logoUrl && (
          <img src={config.logoUrl} alt="Logo" className="h-12 mx-auto mb-4 object-contain" />
        )}
        <h1 className="text-2xl font-bold mb-2">
          {config.heroTitle || config.siteTitle || "האתר שלך"}
        </h1>
        <p className="text-sm opacity-90 mb-4">
          {config.heroSubtitle || config.siteDescription || "תיאור האתר שלך יופיע כאן"}
        </p>
        <button className={`px-6 py-2 bg-white text-sm font-semibold ${btnRadius}`} style={{ color: brand }}>
          צפה בקורסים
        </button>
      </div>

      {/* Courses placeholder */}
      <div className="p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">הקורסים</h2>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-gray-100 overflow-hidden">
              <div className="h-20 bg-gray-100" />
              <div className="p-3">
                <div className="h-3 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-2 bg-gray-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials */}
      {config.testimonials && config.testimonials.length > 0 && (
        <div className="px-6 py-6 bg-gray-50">
          <h2 className="text-lg font-bold text-gray-900 mb-4 text-center">מה אומרים עלינו</h2>
          <div className="space-y-3">
            {config.testimonials.map((t, i) => (
              <div key={i} className="bg-white p-4 rounded-xl border border-gray-100">
                <p className="text-sm text-gray-600 mb-2">"{t.text}"</p>
                <p className="text-xs font-semibold text-gray-900">{t.name}</p>
                {t.role && <p className="text-[10px] text-gray-400">{t.role}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* About */}
      {config.aboutText && (
        <div className="p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-3">אודות</h2>
          <div className="flex gap-4 items-start">
            {config.aboutImageUrl && (
              <img src={config.aboutImageUrl} alt="About" className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
            )}
            <p className="text-sm text-gray-600 leading-relaxed">{config.aboutText}</p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-6 py-4 text-center border-t border-gray-100">
        <p className="text-xs text-gray-400">{config.footerText || "נבנה עם Xsiter ✨"}</p>
        {config.socialLinks && (
          <div className="flex justify-center gap-3 mt-2">
            {Object.entries(config.socialLinks).map(([platform, url]) =>
              url ? (
                <span key={platform} className="text-[10px] text-gray-400 underline">{platform}</span>
              ) : null
            )}
          </div>
        )}
      </div>
    </div>
  );
}
