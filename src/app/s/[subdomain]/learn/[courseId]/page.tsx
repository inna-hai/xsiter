"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Play, Lock, CheckCircle, LogIn } from "lucide-react";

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
    // YouTube
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/);
    if (ytMatch) {
      return <iframe src={`https://www.youtube.com/embed/${ytMatch[1]}`} className="w-full aspect-video rounded-xl" allow="autoplay; fullscreen" allowFullScreen />;
    }
    // Vimeo URL
    const vmMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vmMatch) {
      return <iframe src={`https://player.vimeo.com/video/${vmMatch[1]}`} className="w-full aspect-video rounded-xl" allow="autoplay; fullscreen" allowFullScreen />;
    }
    // Generic
    return <iframe src={url} className="w-full aspect-video rounded-xl" allowFullScreen />;
  }
  return null;
}

export default function LearnPage() {
  const { subdomain, courseId } = useParams();
  const [email, setEmail] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      if (!res.ok) throw new Error(data.error);

      setCourse(data.course);
      setLessons(data.lessons);
      setCurrentLesson(data.lessons[0] || null);
      setAuthenticated(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "שגיאה");
    } finally {
      setLoading(false);
    }
  }

  // Login screen
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <div className="text-center mb-6">
            <BookOpen size={40} className="mx-auto text-blue-600 mb-3" />
            <h1 className="text-2xl font-bold text-gray-900">כניסה לקורס</h1>
            <p className="text-gray-500 text-sm mt-1">הזן את האימייל שאיתו רכשת את הקורס</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            {error && <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">אימייל</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required dir="ltr"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="email@example.com" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50">
                <LogIn size={16} />
                {loading ? "בודק..." : "כניסה"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Course viewer
  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href={`/s/${subdomain}`} className="text-gray-400 hover:text-gray-600"><ArrowRight size={18} /></Link>
            <h1 className="font-semibold text-gray-900">{course?.title}</h1>
          </div>
          <span className="text-xs text-gray-400">{email}</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Sidebar - Lessons list */}
          <div className="lg:col-span-1 order-2 lg:order-1">
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">שיעורים ({lessons.length})</h2>
              <div className="space-y-1">
                {lessons.map((lesson, i) => (
                  <button key={lesson.id} onClick={() => setCurrentLesson(lesson)}
                    className={`w-full text-right flex items-center gap-2 p-2.5 rounded-lg text-sm transition-colors ${
                      currentLesson?.id === lesson.id ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-600 hover:bg-gray-50"
                    }`}>
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                      {i + 1}
                    </span>
                    <span className="flex-1 truncate">{lesson.title}</span>
                    {lesson.durationMinutes && <span className="text-xs text-gray-400">{lesson.durationMinutes}׳</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main content */}
          <div className="lg:col-span-3 order-1 lg:order-2">
            {currentLesson ? (
              <div>
                {/* Video */}
                {(currentLesson.videoUrl || currentLesson.vimeoVideoId) && (
                  <div className="mb-6">
                    <VideoEmbed url={currentLesson.videoUrl} vimeoId={currentLesson.vimeoVideoId} />
                  </div>
                )}

                {/* Lesson content */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">{currentLesson.title}</h2>
                  {currentLesson.description && (
                    <p className="text-gray-500 text-sm mb-4">{currentLesson.description}</p>
                  )}
                  {currentLesson.content && (
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-line leading-relaxed">
                      {currentLesson.content}
                    </div>
                  )}
                  {!currentLesson.content && !currentLesson.videoUrl && !currentLesson.vimeoVideoId && (
                    <p className="text-gray-400 text-center py-8">אין תוכן לשיעור זה עדיין</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <p className="text-gray-400">בחר שיעור מהרשימה</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
