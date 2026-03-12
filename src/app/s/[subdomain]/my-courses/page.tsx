"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Users, Video, Play, Calendar, Sparkles } from "lucide-react";

interface Purchase {
  id: string;
  itemType: string;
  createdAt: string;
  course?: {
    id: string;
    title: string;
    imageUrl: string | null;
    shortDescription: string | null;
    lessons: { id: string }[];
  } | null;
  meeting?: {
    id: string;
    title: string;
    imageUrl: string | null;
    description: string | null;
    durationMinutes: number;
  } | null;
  webinar?: {
    id: string;
    title: string;
    imageUrl: string | null;
    description: string | null;
    scheduledAt: string | null;
  } | null;
}

function getProgress(courseId: string, totalLessons: number): number {
  if (totalLessons === 0) return 0;
  try {
    const saved = localStorage.getItem(`xsiter-progress-${courseId}`);
    if (saved) {
      const arr = JSON.parse(saved);
      if (Array.isArray(arr)) return Math.round((arr.length / totalLessons) * 100);
    }
  } catch { /* empty */ }
  return 0;
}

export default function MyCoursesPage() {
  const { subdomain } = useParams();
  const router = useRouter();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState("");

  useEffect(() => {
    // Check auth
    fetch(`/api/public/${subdomain}/auth/me`)
      .then((r) => {
        if (!r.ok) {
          router.push(`/s/${subdomain}/login?returnUrl=${encodeURIComponent(`/s/${subdomain}/my-courses`)}`);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) setStudentName(d.name || "");
      })
      .catch(() => {
        router.push(`/s/${subdomain}/login`);
      });

    // Fetch purchases
    fetch(`/api/public/${subdomain}/my-courses`)
      .then((r) => {
        if (!r.ok) return null;
        return r.json();
      })
      .then((d) => {
        if (d) setPurchases(d.purchases || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [subdomain, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-400">טוען...</span>
        </div>
      </div>
    );
  }

  const courses = purchases.filter((p) => p.itemType === "course" && p.course);
  const meetings = purchases.filter((p) => p.itemType === "meeting" && p.meeting);
  const webinars = purchases.filter((p) => p.itemType === "webinar" && p.webinar);
  const hasItems = purchases.length > 0;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">הקורסים שלי</h1>
          {studentName && (
            <p className="text-gray-500 mt-1">שלום {studentName}! 👋</p>
          )}
        </div>

        {!hasItems ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center shadow-sm">
            <Sparkles size={48} className="mx-auto text-gray-300 mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">עדיין אין לכם קורסים</h2>
            <p className="text-gray-500 mb-6">גלו את הקורסים שלנו והתחילו ללמוד!</p>
            <Link
              href={`/s/${subdomain}`}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/25"
            >
              <BookOpen size={18} />
              גלו את הקורסים שלנו
            </Link>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Courses */}
            {courses.length > 0 && (
              <section>
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                    <BookOpen size={18} className="text-blue-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">קורסים</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {courses.map((p) => {
                    const course = p.course!;
                    const totalLessons = course.lessons?.length || 0;
                    const progress = getProgress(course.id, totalLessons);

                    return (
                      <div key={p.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300">
                        <div className="h-40 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center overflow-hidden">
                          {course.imageUrl ? (
                            <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                          ) : (
                            <BookOpen size={36} className="text-blue-300" />
                          )}
                        </div>
                        <div className="p-5">
                          <h3 className="font-bold text-gray-900 text-lg mb-1 line-clamp-1">{course.title}</h3>
                          {course.shortDescription && (
                            <p className="text-sm text-gray-500 line-clamp-2 mb-3">{course.shortDescription}</p>
                          )}

                          {/* Progress bar */}
                          <div className="mb-4">
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="text-gray-500">{totalLessons} שיעורים</span>
                              <span className="text-blue-600 font-medium">{progress}%</span>
                            </div>
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-l from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>

                          <Link
                            href={`/s/${subdomain}/learn/${course.id}`}
                            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20"
                          >
                            <Play size={14} />
                            {progress > 0 ? "המשך ללמוד" : "התחל ללמוד"}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Meetings */}
            {meetings.length > 0 && (
              <section>
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <Users size={18} className="text-emerald-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">פגישות</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {meetings.map((p) => {
                    const meeting = p.meeting!;
                    return (
                      <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                            <Users size={20} className="text-emerald-600" />
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">{meeting.title}</h3>
                            {meeting.description && (
                              <p className="text-sm text-gray-500 line-clamp-2 mt-1">{meeting.description}</p>
                            )}
                            <p className="text-xs text-gray-400 mt-2">
                              נרכש ב-{new Date(p.createdAt).toLocaleDateString("he-IL")}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Webinars */}
            {webinars.length > 0 && (
              <section>
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center">
                    <Video size={18} className="text-purple-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">וובינרים</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {webinars.map((p) => {
                    const webinar = p.webinar!;
                    return (
                      <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                            <Video size={20} className="text-purple-600" />
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">{webinar.title}</h3>
                            {webinar.scheduledAt && (
                              <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                                <Calendar size={13} />
                                {new Date(webinar.scheduledAt).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" })}
                              </p>
                            )}
                            <p className="text-xs text-gray-400 mt-2">
                              נרכש ב-{new Date(p.createdAt).toLocaleDateString("he-IL")}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
