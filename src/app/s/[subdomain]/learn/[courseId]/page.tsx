"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Play, Lock, CheckCircle, LogIn, ChevronLeft, ChevronRight, Menu, X, Award, StickyNote, Download, User } from "lucide-react";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  vimeoVideoId: string | null;
  videoUrl: string | null;
  durationMinutes: number | null;
  sortOrder: number;
  isFreePreview: boolean;
}

interface Course {
  id: string;
  title: string;
  imageUrl: string | null;
}

function VideoEmbed({ url, vimeoId }: { url?: string | null; vimeoId?: string | null }) {
  if (vimeoId) {
    return <iframe src={`https://player.vimeo.com/video/${vimeoId}`} className="w-full aspect-video rounded-xl" allow="autoplay; fullscreen" allowFullScreen />;
  }
  if (url) {
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/);
    if (ytMatch) {
      return <iframe src={`https://www.youtube.com/embed/${ytMatch[1]}`} className="w-full aspect-video rounded-xl" allow="autoplay; fullscreen" allowFullScreen />;
    }
    const vmMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vmMatch) {
      return <iframe src={`https://player.vimeo.com/video/${vmMatch[1]}`} className="w-full aspect-video rounded-xl" allow="autoplay; fullscreen" allowFullScreen />;
    }
    return <iframe src={url} className="w-full aspect-video rounded-xl" allowFullScreen />;
  }
  return null;
}

function generateCertificateHTML(courseName: string, studentName: string, date: string) {
  return `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="utf-8"><title>תעודת סיום - ${courseName}</title>
<style>
  body{font-family:Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f0f4f8}
  .cert{background:white;border:3px solid #2563eb;border-radius:16px;padding:60px;max-width:700px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.1)}
  .cert h1{color:#1e40af;font-size:28px;margin-bottom:8px}
  .cert h2{color:#374151;font-size:22px;margin:20px 0 10px}
  .cert .student{font-size:26px;color:#2563eb;font-weight:bold;margin:16px 0}
  .cert .course{font-size:20px;color:#4b5563;margin:12px 0}
  .cert .date{color:#9ca3af;margin-top:30px}
  .cert .badge{font-size:48px;margin-bottom:16px}
  .cert hr{border:none;border-top:2px solid #e5e7eb;margin:24px 0}
  @media print{body{background:white}.cert{box-shadow:none;border:2px solid #2563eb}}
</style></head>
<body><div class="cert">
  <div class="badge">🎓</div>
  <h1>תעודת סיום</h1>
  <p style="color:#6b7280">Certificate of Completion</p>
  <hr/>
  <p style="color:#6b7280">ניתנת בזאת ל:</p>
  <div class="student">${studentName}</div>
  <p style="color:#6b7280">על סיום בהצלחה של הקורס:</p>
  <div class="course">${courseName}</div>
  <hr/>
  <div class="date">תאריך: ${date}</div>
</div></body></html>`;
}

export default function LearnPage() {
  const { subdomain, courseId } = useParams();
  const searchParams = useSearchParams();
  const previewLessonId = searchParams.get("lesson");
  const [email, setEmail] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lessonNotes, setLessonNotes] = useState<Record<string, string>>({});
  const [showCertificate, setShowCertificate] = useState(false);
  const [isPaidCourse, setIsPaidCourse] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Check student auth on mount — auto-login if logged in
  useEffect(() => {
    if (!subdomain || !courseId) { setCheckingAuth(false); return; }

    // Check if student is logged in
    fetch(`/api/public/${subdomain}/auth/me`)
      .then((r) => r.ok ? r.json() : null)
      .then(async (studentData) => {
        if (studentData && studentData.id) {
          // Student is logged in — try auto-access
          try {
            const res = await fetch(`/api/public/${subdomain}/learn/${courseId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({}), // Empty body — server will use student_token
            });
            const data = await res.json();
            if (res.ok) {
              setCourse(data.course);
              setLessons(data.lessons);
              setCurrentLesson(data.lessons[0] || null);
              setAuthenticated(true);
              setStudentName(data.studentName || studentData.name || "");
              setEmail(studentData.email || "");

              // Load saved progress and notes
              const savedProgress = loadProgress(courseId as string);
              setCompletedLessons(savedProgress);
              const savedNotes = loadNotes(courseId as string);
              setLessonNotes(savedNotes);
            } else if (res.status === 403 && data.paid) {
              setIsPaidCourse(true);
              setStudentName(studentData.name || "");
              setEmail(studentData.email || "");
            }
          } catch { /* fall through to manual login */ }
        }
      })
      .catch(() => {})
      .finally(() => setCheckingAuth(false));
  }, [subdomain, courseId]);

  // Auto-load preview mode when ?lesson=xxx is in URL
  useEffect(() => {
    if (!previewLessonId || !subdomain || !courseId || authenticated) return;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/public/${subdomain}/learn/${courseId}?lesson=${previewLessonId}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error);
          if (data.paid) setIsPaidCourse(true);
          return;
        }
        setCourse(data.course);
        setLessons(data.lessons);
        setCurrentLesson(data.currentLesson || data.lessons[0]);
        setAuthenticated(true);
        setIsPreviewMode(true);
      } catch {
        setError("שגיאה בטעינת השיעור");
      } finally {
        setLoading(false);
      }
    })();
  }, [previewLessonId, subdomain, courseId, authenticated]);

  // Load progress from localStorage
  const loadProgress = useCallback((cId: string) => {
    try {
      const saved = localStorage.getItem(`xsiter-progress-${cId}`);
      if (saved) {
        const arr = JSON.parse(saved);
        if (Array.isArray(arr)) return new Set<string>(arr);
      }
    } catch { /* empty */ }
    return new Set<string>();
  }, []);

  const saveProgress = useCallback((cId: string, completed: Set<string>) => {
    try {
      localStorage.setItem(`xsiter-progress-${cId}`, JSON.stringify([...completed]));
    } catch { /* empty */ }
  }, []);

  // Load notes from localStorage
  const loadNotes = useCallback((cId: string) => {
    try {
      const saved = localStorage.getItem(`xsiter-notes-${cId}`);
      if (saved) return JSON.parse(saved);
    } catch { /* empty */ }
    return {};
  }, []);

  const saveNotes = useCallback((cId: string, notes: Record<string, string>) => {
    try {
      localStorage.setItem(`xsiter-notes-${cId}`, JSON.stringify(notes));
    } catch { /* empty */ }
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/public/${subdomain}/learn/${courseId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403 && data.paid) {
          setIsPaidCourse(true);
        }
        throw new Error(data.error);
      }

      setCourse(data.course);
      setLessons(data.lessons);
      setCurrentLesson(data.lessons[0] || null);
      setAuthenticated(true);

      // Load saved progress and notes
      const savedProgress = loadProgress(courseId as string);
      setCompletedLessons(savedProgress);
      const savedNotes = loadNotes(courseId as string);
      setLessonNotes(savedNotes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "שגיאה");
    } finally {
      setLoading(false);
    }
  }

  function toggleComplete(lessonId: string) {
    setCompletedLessons(prev => {
      const next = new Set(prev);
      if (next.has(lessonId)) next.delete(lessonId);
      else next.add(lessonId);
      saveProgress(courseId as string, next);
      return next;
    });
  }

  function handleNoteChange(lessonId: string, text: string) {
    setLessonNotes(prev => {
      const updated = { ...prev, [lessonId]: text };
      saveNotes(courseId as string, updated);
      return updated;
    });
  }

  function goToLesson(direction: "prev" | "next") {
    if (!currentLesson) return;
    const idx = lessons.findIndex(l => l.id === currentLesson.id);
    const nextIdx = direction === "next" ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < lessons.length) {
      setCurrentLesson(lessons[nextIdx]);
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function downloadCertificate() {
    if (!course) return;
    const certName = studentName || email;
    const html = generateCertificateHTML(
      course.title,
      certName,
      new Date().toLocaleDateString("he-IL")
    );
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificate-${course.title}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const currentIdx = currentLesson ? lessons.findIndex(l => l.id === currentLesson.id) : -1;
  const progressPercent = lessons.length > 0 ? Math.round((completedLessons.size / lessons.length) * 100) : 0;
  const isComplete = lessons.length > 0 && completedLessons.size === lessons.length;

  // Loading state while checking auth
  if (checkingAuth) {
    return (
      <div dir="rtl" className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-400">טוען...</span>
        </div>
      </div>
    );
  }

  // Login screen
  if (!authenticated) {
    return (
      <div dir="rtl" className="min-h-screen bg-gradient-to-br from-[#f8f9fb] to-blue-50/30 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 mx-auto mb-4 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <BookOpen size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">כניסה לקורס</h1>
            <p className="text-gray-500 text-sm mt-2">הזינו את האימייל שאיתו רכשתם את הקורס</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
            {error && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-5">
                <div className="flex items-center gap-2">
                  <span className="flex-shrink-0">⚠️</span> {error}
                </div>
                {isPaidCourse && (
                  <Link href={`/s/${subdomain}/checkout?type=course&id=${courseId}`}
                    className="block mt-3 text-center bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                    💳 לרכישת הקורס
                  </Link>
                )}
              </div>
            )}
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required dir="ltr"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base transition-shadow"
                  placeholder="email@example.com" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3.5 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-600/25">
                <LogIn size={16} />
                {loading ? "בודק..." : "כניסה לקורס"}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-gray-100 text-center">
              <Link href={`/s/${subdomain}/login?returnUrl=${encodeURIComponent(`/s/${subdomain}/learn/${courseId}`)}`}
                className="text-sm text-blue-600 hover:underline">
                יש לכם חשבון? התחברו
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            עדיין לא רכשתם?{" "}
            <Link href={`/s/${subdomain}/course/${courseId}`} className="text-blue-600 hover:underline">לעמוד הקורס</Link>
          </p>
        </div>
      </div>
    );
  }

  // Course viewer
  return (
    <div dir="rtl" className="min-h-screen bg-[#f8f9fb] flex flex-col">
      {/* Top bar with progress */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div className="h-full bg-gradient-to-l from-blue-500 to-indigo-600 transition-all duration-500" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href={`/s/${subdomain}`} className="text-gray-400 hover:text-gray-600 transition-colors">
                <ArrowRight size={18} />
              </Link>
              <h1 className="font-semibold text-gray-900 text-sm sm:text-base truncate">{course?.title}</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full hidden sm:inline-flex items-center gap-1">
                {completedLessons.size}/{lessons.length} שיעורים הושלמו ({progressPercent}%)
              </span>
              {studentName && (
                <>
                  <span className="text-xs text-gray-400 hidden sm:inline">•</span>
                  <span className="text-xs text-gray-500 hidden sm:inline-flex items-center gap-1">
                    <User size={12} /> {studentName}
                  </span>
                </>
              )}
              {!studentName && email && (
                <>
                  <span className="text-xs text-gray-400 hidden sm:inline">•</span>
                  <span className="text-xs text-gray-400 hidden sm:inline">{email}</span>
                </>
              )}
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Certificate banner */}
      {isComplete && (
        <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award size={24} />
              <div>
                <p className="font-bold text-sm sm:text-base">🎉 כל הכבוד! סיימת את הקורס!</p>
                <p className="text-emerald-100 text-xs sm:text-sm">השלמת את כל {lessons.length} השיעורים בהצלחה</p>
              </div>
            </div>
            <button onClick={downloadCertificate}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors backdrop-blur-sm">
              <Download size={14} />
              הורד תעודה
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative">
          {/* Sidebar - Lessons list */}
          <div className={`lg:col-span-1 order-2 lg:order-1 ${sidebarOpen ? "fixed inset-0 top-[53px] z-40 bg-[#f8f9fb] p-4 overflow-y-auto lg:relative lg:inset-auto lg:p-0 lg:bg-transparent" : "hidden lg:block"}`}>
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-gray-900">שיעורים ({lessons.length})</h2>
                <span className="text-xs text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded-full">
                  {completedLessons.size}/{lessons.length}
                </span>
              </div>

              {/* Mini progress */}
              <div className="h-1.5 bg-gray-100 rounded-full mb-4">
                <div className="h-full bg-gradient-to-l from-blue-500 to-indigo-600 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
              </div>

              <div className="space-y-1">
                {lessons.map((lesson, i) => {
                  const isActive = currentLesson?.id === lesson.id;
                  const isCompleted = completedLessons.has(lesson.id);
                  const isLocked = isPreviewMode && !lesson.isFreePreview;
                  return (
                    <button key={lesson.id} onClick={() => { if (!isLocked) { setCurrentLesson(lesson); setSidebarOpen(false); } }}
                      disabled={isLocked}
                      className={`w-full text-right flex items-center gap-2.5 p-2.5 rounded-xl text-sm transition-all ${
                        isLocked ? "text-gray-400 opacity-50 cursor-not-allowed" :
                        isActive ? "bg-blue-50 text-blue-700 font-medium shadow-sm" : "text-gray-600 hover:bg-gray-50"
                      }`}>
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${
                        isLocked ? "bg-gray-100 text-gray-400" :
                        isCompleted ? "bg-green-100 text-green-600" : isActive ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500"
                      }`}>
                        {isLocked ? <Lock size={12} /> : isCompleted ? <CheckCircle size={14} /> : i + 1}
                      </span>
                      <span className="flex-1 truncate">{lesson.title}</span>
                      {isLocked ? <Lock size={12} className="text-gray-300 flex-shrink-0" /> :
                        lesson.durationMinutes && <span className="text-[10px] text-gray-400">{lesson.durationMinutes}׳</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Main content */}
          <div className="lg:col-span-3 order-1 lg:order-2">
            {currentLesson ? (
              <div className="space-y-5">
                {/* Video */}
                {(currentLesson.videoUrl || currentLesson.vimeoVideoId) && (
                  <div className="bg-black rounded-2xl overflow-hidden shadow-lg">
                    <VideoEmbed url={currentLesson.videoUrl} vimeoId={currentLesson.vimeoVideoId} />
                  </div>
                )}

                {/* Lesson content */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <span className="text-xs text-gray-400 font-medium">שיעור {currentIdx + 1} מתוך {lessons.length}</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{currentLesson.title}</h2>
                      {currentLesson.durationMinutes && (
                        <span className="text-xs text-gray-400 mt-1 inline-block">⏱ {currentLesson.durationMinutes} דקות</span>
                      )}
                    </div>
                    <button onClick={() => toggleComplete(currentLesson.id)}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all flex-shrink-0 ${
                        completedLessons.has(currentLesson.id)
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}>
                      <CheckCircle size={15} />
                      {completedLessons.has(currentLesson.id) ? "הושלם ✓" : "סמן כהושלם"}
                    </button>
                  </div>

                  {currentLesson.description && (
                    <p className="text-gray-500 text-sm mb-5 pb-5 border-b border-gray-100">{currentLesson.description}</p>
                  )}

                  {currentLesson.content && (
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-line leading-relaxed">
                      {currentLesson.content}
                    </div>
                  )}

                  {!currentLesson.content && !currentLesson.videoUrl && !currentLesson.vimeoVideoId && (
                    <div className="text-center py-12">
                      <BookOpen size={40} className="mx-auto text-gray-200 mb-3" />
                      <p className="text-gray-400">אין תוכן לשיעור זה עדיין</p>
                    </div>
                  )}
                </div>

                {/* Personal Notes */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <StickyNote size={16} className="text-amber-500" />
                    <h3 className="text-sm font-semibold text-gray-900">הערות אישיות</h3>
                  </div>
                  <textarea
                    value={lessonNotes[currentLesson.id] || ""}
                    onChange={(e) => handleNoteChange(currentLesson.id, e.target.value)}
                    rows={3}
                    placeholder="רשום הערות לעצמך על השיעור הזה..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none text-sm transition-shadow"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">ההערות נשמרות אוטומטית בדפדפן שלך</p>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between gap-4">
                  <button onClick={() => goToLesson("next")} disabled={currentIdx >= lessons.length - 1}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-white transition-colors shadow-sm">
                    <ChevronRight size={16} />
                    <span className="hidden sm:inline">השיעור הבא</span>
                  </button>
                  <button onClick={() => goToLesson("prev")} disabled={currentIdx <= 0}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-white transition-colors shadow-sm">
                    <span className="hidden sm:inline">השיעור הקודם</span>
                    <ChevronLeft size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center shadow-sm">
                <BookOpen size={40} className="mx-auto text-gray-200 mb-3" />
                <p className="text-gray-400 text-lg">בחרו שיעור מהרשימה כדי להתחיל</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
