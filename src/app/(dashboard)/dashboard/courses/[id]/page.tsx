"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight, Plus, GripVertical, Trash2, Video, Eye, EyeOff, Save, Upload,
  ChevronDown, ChevronUp, Image as ImageIcon, ExternalLink, FileText, Settings as SettingsIcon,
  BookOpen, ToggleLeft, ToggleRight, Clock, Link as LinkIcon, Timer, Users, MessageCircle, Copy, CheckCircle,
} from "lucide-react";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  vimeoVideoId: string | null;
  videoUrl: string | null;
  durationMinutes: number | null;
  dripDays: number | null;
  sortOrder: number;
  isFreePreview: boolean;
}

interface Course {
  id: string;
  title: string;
  description: string | null;
  shortDescription: string | null;
  price: number;
  status: string;
  imageUrl: string | null;
  lessons: Lesson[];
}

interface CourseStudent {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  purchasedAt: string;
  amount: number;
  progress: number;
  lessonsCompleted: number;
  totalLessons: number;
  inviteLink: string;
}

type TabId = "details" | "lessons" | "students" | "settings";

function getVideoPreview(url: string): { type: "youtube" | "vimeo" | null; embedUrl: string | null } {
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/);
  if (ytMatch) return { type: "youtube", embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}` };
  const vmMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vmMatch) return { type: "vimeo", embedUrl: `https://player.vimeo.com/video/${vmMatch[1]}` };
  return { type: null, embedUrl: null };
}

export default function CourseEditPage() {
  const { id } = useParams();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [newLesson, setNewLesson] = useState("");
  const [addingLesson, setAddingLesson] = useState(false);
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("details");
  const [students, setStudents] = useState<CourseStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [userSubdomain, setUserSubdomain] = useState("");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/courses/${id}`)
      .then((r) => r.json())
      .then((c) => { setCourse(c); setImageUrl(c.imageUrl || ""); setImageUrlInput(c.imageUrl || ""); })
      .finally(() => setLoading(false));
    // Get subdomain for WhatsApp links
    fetch("/api/settings")
      .then((r) => r.json())
      .then((u) => setUserSubdomain(u.subdomain || ""))
      .catch(() => {});
  }, [id]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) {
      setImageUrl(data.url);
      setImageUrlInput(data.url);
      await fetch(`/api/courses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: data.url }),
      });
    }
    setUploading(false);
  }

  function handleImageUrlBlur() {
    if (imageUrlInput !== imageUrl) {
      setImageUrl(imageUrlInput);
    }
  }

  async function saveCourse(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage("");
    const form = new FormData(e.currentTarget);
    await fetch(`/api/courses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        shortDescription: form.get("shortDescription"),
        price: parseFloat(form.get("price") as string) || 0,
        status: form.get("status"),
        imageUrl: imageUrl || null,
      }),
    });
    setSaving(false);
    setSaveMessage("נשמר בהצלחה ✓");
    setTimeout(() => setSaveMessage(""), 3000);
  }

  async function togglePublish() {
    if (!course) return;
    const newStatus = course.status === "published" ? "draft" : "published";
    await fetch(`/api/courses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setCourse((prev) => prev ? { ...prev, status: newStatus } : prev);
  }

  async function addLesson() {
    if (!newLesson.trim()) return;
    setAddingLesson(true);
    const res = await fetch(`/api/courses/${id}/lessons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newLesson }),
    });
    const lesson = await res.json();
    setCourse((prev) => prev ? { ...prev, lessons: [...prev.lessons, lesson] } : prev);
    setNewLesson("");
    setAddingLesson(false);
    setExpandedLesson(lesson.id);
  }

  async function updateLesson(lessonId: string, data: Partial<Lesson>) {
    await fetch(`/api/courses/${id}/lessons/${lessonId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setCourse((prev) => prev ? {
      ...prev,
      lessons: prev.lessons.map((l) => l.id === lessonId ? { ...l, ...data } : l),
    } : prev);
  }

  async function deleteLesson(lessonId: string) {
    if (!confirm("למחוק שיעור?")) return;
    await fetch(`/api/courses/${id}/lessons/${lessonId}`, { method: "DELETE" });
    setCourse((prev) => prev ? { ...prev, lessons: prev.lessons.filter((l) => l.id !== lessonId) } : prev);
  }

  // Drag & drop reorder
  function handleDragStart(idx: number) {
    setDragIdx(idx);
  }
  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    setDragOverIdx(idx);
  }
  function handleDrop(idx: number) {
    if (dragIdx === null || !course) return;
    const lessons = [...course.lessons];
    const [moved] = lessons.splice(dragIdx, 1);
    lessons.splice(idx, 0, moved);
    const reordered = lessons.map((l, i) => ({ ...l, sortOrder: i }));
    setCourse({ ...course, lessons: reordered });
    reordered.forEach((l, i) => {
      fetch(`/api/courses/${id}/lessons/${l.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: i }),
      });
    });
    setDragIdx(null);
    setDragOverIdx(null);
  }

  // Load students when tab is selected
  useEffect(() => {
    if (activeTab === "students" && students.length === 0 && !studentsLoading) {
      setStudentsLoading(true);
      fetch(`/api/courses/${id}/students`)
        .then((r) => r.json())
        .then((data) => setStudents(data.students || []))
        .catch(() => {})
        .finally(() => setStudentsLoading(false));
    }
  }, [activeTab, id, students.length, studentsLoading]);

  function getWhatsAppLink(phone: string, courseTitle: string, inviteLink: string) {
    const cleanPhone = phone.replace(/[^0-9+]/g, "").replace(/^0/, "972");
    const text = `היי! 😊\nהנה הגישה האישית שלך לקורס "${courseTitle}":\n${inviteLink}\nפשוט לחצ/י על הלינק ותיכנס/י ישירות 🚀`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  }

  async function copyStudentLink(inviteLink: string, studentId: string) {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopiedLink(studentId);
      setTimeout(() => setCopiedLink(null), 2000);
    } catch { /* empty */ }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "details", label: "פרטים", icon: <FileText size={16} /> },
    { id: "lessons", label: "שיעורים", icon: <BookOpen size={16} /> },
    { id: "students", label: "תלמידים", icon: <Users size={16} /> },
    { id: "settings", label: "הגדרות", icon: <SettingsIcon size={16} /> },
  ];

  if (loading) {
    return (
      <div className="max-w-3xl animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <div className="h-4 bg-gray-100 rounded w-32" />
          <div className="h-10 bg-gray-100 rounded" />
          <div className="h-10 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  if (!course) return (
    <div className="text-center py-16">
      <div className="text-4xl mb-3">😕</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">קורס לא נמצא</h3>
      <Link href="/dashboard/courses" className="text-blue-600 hover:text-blue-700 text-sm">חזרה לקורסים</Link>
    </div>
  );

  return (
    <div className="max-w-3xl">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/courses" className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition-colors">
            <ArrowRight size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{course.title}</h1>
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium mt-0.5 ${
              course.status === "published" ? "text-emerald-600" : "text-gray-500"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${course.status === "published" ? "bg-emerald-500" : "bg-gray-400"}`} />
              {course.status === "published" ? "פעיל" : course.status === "draft" ? "טיוטה" : "ארכיון"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={togglePublish}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              course.status === "published"
                ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
            }`}
          >
            {course.status === "published" ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
            {course.status === "published" ? "העבר לטיוטה" : "פרסם"}
          </button>
          <Link
            href={`/s/preview/${id}`}
            target="_blank"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <ExternalLink size={14} />
            תצוגה מקדימה
          </Link>
        </div>
      </div>

      {/* Save message */}
      {saveMessage && (
        <div className="bg-emerald-50 text-emerald-700 text-sm px-4 py-3 rounded-xl mb-4 flex items-center gap-2">
          ✓ {saveMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.id === "lessons" && <span className="text-xs text-gray-400 mr-1">({course.lessons.length})</span>}
          </button>
        ))}
      </div>

      {/* Details Tab */}
      {activeTab === "details" && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <form onSubmit={saveCourse} className="space-y-5">
            {/* Image Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">תמונת קורס</label>
              <div className="flex items-start gap-4">
                <div className="w-44 h-28 rounded-xl bg-gray-50 overflow-hidden border-2 border-dashed border-gray-200 flex items-center justify-center hover:border-blue-300 transition-colors cursor-pointer"
                  onClick={() => fileRef.current?.click()}>
                  {imageUrl ? (
                    <img src={imageUrl} alt="course" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center">
                      <ImageIcon size={24} className="text-gray-300 mx-auto mb-1" />
                      <span className="text-xs text-gray-400">לחץ להעלאה</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors">
                    <Upload size={14} />
                    {uploading ? "מעלה..." : "העלאת תמונה"}
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">או הדבק קישור לתמונה</label>
                    <input
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onBlur={handleImageUrlBlur}
                      dir="ltr"
                      placeholder="https://example.com/image.jpg"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">שם הקורס</label>
              <input name="title" defaultValue={course.title} required
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow text-gray-900" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">תיאור קצר</label>
              <input name="shortDescription" defaultValue={course.shortDescription || ""} placeholder="משפט אחד שמתאר את הקורס"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">תיאור מלא</label>
              <textarea name="description" rows={4} defaultValue={course.description || ""} placeholder="תיאור מפורט של הקורס..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-shadow" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">מחיר (₪)</label>
                <input name="price" type="number" min="0" defaultValue={course.price} dir="ltr"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">סטטוס</label>
                <select name="status" defaultValue={course.status}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white transition-shadow">
                  <option value="draft">טיוטה</option>
                  <option value="published">פעיל</option>
                  <option value="archived">ארכיון</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm">
                <Save size={16} />
                {saving ? "שומר..." : "שמור שינויים"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lessons Tab */}
      {activeTab === "lessons" && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">שיעורים</h2>
            <span className="text-sm text-gray-500">{course.lessons.length} שיעורים</span>
          </div>

          {course.lessons.length === 0 ? (
            <div className="text-center py-10 mb-4">
              <div className="text-3xl mb-2">📝</div>
              <p className="text-gray-500 text-sm">אין שיעורים עדיין. הוסף את השיעור הראשון!</p>
            </div>
          ) : (
            <div className="space-y-2 mb-4">
              {course.lessons
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((lesson, i) => {
                const videoPreview = lesson.videoUrl ? getVideoPreview(lesson.videoUrl) : null;
                return (
                <div
                  key={lesson.id}
                  draggable
                  onDragStart={() => handleDragStart(i)}
                  onDragOver={(e) => handleDragOver(e, i)}
                  onDrop={() => handleDrop(i)}
                  onDragEnd={() => { setDragIdx(null); setDragOverIdx(null); }}
                  className={`border rounded-xl overflow-hidden transition-all ${
                    dragOverIdx === i ? "border-blue-400 bg-blue-50/30" : "border-gray-100"
                  } ${dragIdx === i ? "opacity-50" : ""}`}
                >
                  {/* Lesson header */}
                  <div
                    className="flex items-center gap-3 p-3.5 bg-gray-50/80 cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => setExpandedLesson(expandedLesson === lesson.id ? null : lesson.id)}
                  >
                    <div className="cursor-grab active:cursor-grabbing" onClick={(e) => e.stopPropagation()}>
                      <GripVertical size={16} className="text-gray-300 hover:text-gray-500" />
                    </div>
                    <span className="text-xs font-bold text-gray-400 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">{i + 1}</span>
                    <span className="flex-1 text-sm text-gray-900 font-medium">{lesson.title}</span>
                    <div className="flex items-center gap-2">
                      {(lesson.videoUrl || lesson.vimeoVideoId) && (
                        <span className="flex items-center gap-1 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                          <Video size={12} /> וידאו
                        </span>
                      )}
                      {lesson.isFreePreview && (
                        <span className="flex items-center gap-1 text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full">
                          <Eye size={12} /> חינם
                        </span>
                      )}
                      {lesson.dripDays != null && lesson.dripDays > 0 && (
                        <span className="flex items-center gap-1 text-xs bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full">
                          <Timer size={12} /> {lesson.dripDays} ימים
                        </span>
                      )}
                      {lesson.durationMinutes && <span className="text-xs text-gray-400">{lesson.durationMinutes} דק׳</span>}
                      {expandedLesson === lesson.id ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                    </div>
                  </div>

                  {/* Lesson expanded edit */}
                  {expandedLesson === lesson.id && (
                    <div className="p-5 space-y-4 border-t border-gray-100 bg-white">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">שם השיעור</label>
                        <input defaultValue={lesson.title}
                          onBlur={(e) => e.target.value !== lesson.title && updateLesson(lesson.id, { title: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">תיאור</label>
                        <input defaultValue={lesson.description || ""} placeholder="תיאור קצר של השיעור"
                          onBlur={(e) => updateLesson(lesson.id, { description: e.target.value || null })}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">תוכן השיעור</label>
                        <textarea defaultValue={lesson.content || ""} rows={8}
                          onBlur={(e) => updateLesson(lesson.id, { content: e.target.value || null })}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono leading-relaxed transition-shadow"
                          placeholder="תוכן השיעור... (תומך בטקסט רגיל)" />
                      </div>

                      {/* Video URL with preview */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                          <span className="flex items-center gap-1.5"><LinkIcon size={12} /> הדבק לינק לסרטון</span>
                        </label>
                        <input defaultValue={lesson.videoUrl || ""} dir="ltr"
                          onBlur={(e) => updateLesson(lesson.id, { videoUrl: e.target.value || null })}
                          placeholder="https://youtube.com/watch?v=... או https://vimeo.com/..."
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
                        {/* Video preview embed */}
                        {videoPreview?.embedUrl && (
                          <div className="mt-3 rounded-xl overflow-hidden border border-gray-200">
                            <iframe src={videoPreview.embedUrl} className="w-full aspect-video" allow="autoplay; fullscreen" allowFullScreen />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                            <span className="flex items-center gap-1.5"><Clock size={12} /> משך (דקות)</span>
                          </label>
                          <input type="number" defaultValue={lesson.durationMinutes || ""} dir="ltr"
                            onBlur={(e) => updateLesson(lesson.id, { durationMinutes: parseInt(e.target.value) || null })}
                            placeholder="למשל: 15"
                            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                            <span className="flex items-center gap-1.5"><Timer size={12} /> שחרור מושהה (ימים)</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <input type="number" min="0"
                              defaultValue={lesson.dripDays || ""}
                              dir="ltr"
                              onBlur={(e) => {
                                const val = parseInt(e.target.value);
                                updateLesson(lesson.id, { dripDays: val > 0 ? val : null });
                              }}
                              placeholder="0 = מיידי"
                              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
                          </div>
                          <p className="text-[10px] text-gray-400 mt-1">שחרר שיעור X ימים אחרי הרשמה</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <label className="flex items-center gap-2.5 text-sm text-gray-600 cursor-pointer select-none">
                          <input type="checkbox" defaultChecked={lesson.isFreePreview}
                            onChange={(e) => updateLesson(lesson.id, { isFreePreview: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                          תצוגה מקדימה חינם
                        </label>
                        <button onClick={() => deleteLesson(lesson.id)}
                          className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors">
                          <Trash2 size={14} /> מחק שיעור
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )})}
            </div>
          )}

          {/* Add Lesson */}
          <div className="flex gap-2 pt-2 border-t border-gray-100">
            <input value={newLesson} onChange={(e) => setNewLesson(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLesson())}
              placeholder="שם השיעור החדש..."
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm transition-shadow" />
            <button onClick={addLesson} disabled={addingLesson || !newLesson.trim()}
              className="flex items-center gap-1.5 bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors">
              <Plus size={16} /> הוסף
            </button>
          </div>
        </div>
      )}

      {/* Students Tab */}
      {activeTab === "students" && (
        <div className="space-y-4">
          {/* Header with count + copy link */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-gray-900">תלמידים שרכשו את הקורס</h3>
              <p className="text-sm text-gray-500">{students.length} תלמידים</p>
            </div>
            <span className="text-xs text-gray-400">לכל תלמיד יש לינק אישי — לחצו WA או "לינק"</span>
          </div>

          {studentsLoading ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-400">טוען תלמידים...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Users size={40} className="mx-auto text-gray-300 mb-3" />
              <h4 className="text-lg font-medium text-gray-600 mb-1">אין עדיין תלמידים</h4>
              <p className="text-sm text-gray-400">כשמישהו ירכוש את הקורס, הוא יופיע כאן</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              {/* Table header */}
              <div className="grid grid-cols-12 gap-3 px-5 py-3 bg-gray-50 text-xs font-medium text-gray-500 border-b border-gray-100">
                <div className="col-span-4">תלמיד</div>
                <div className="col-span-2">תאריך רכישה</div>
                <div className="col-span-2">סכום</div>
                <div className="col-span-2">התקדמות</div>
                <div className="col-span-2 text-center">פעולות</div>
              </div>

              {/* Students list */}
              {students.map((student) => (
                <div key={student.id} className="grid grid-cols-12 gap-3 px-5 py-4 items-center border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  {/* Name & contact */}
                  <div className="col-span-4">
                    <p className="text-sm font-medium text-gray-900">{student.name || "ללא שם"}</p>
                    {student.email && <p className="text-xs text-gray-400" dir="ltr">{student.email}</p>}
                    {student.phone && <p className="text-xs text-gray-400" dir="ltr">{student.phone}</p>}
                  </div>

                  {/* Purchase date */}
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">
                      {new Date(student.purchasedAt).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>

                  {/* Amount */}
                  <div className="col-span-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {student.amount > 0 ? `₪${student.amount}` : <span className="text-green-600">חינם</span>}
                    </p>
                  </div>

                  {/* Progress */}
                  <div className="col-span-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all"
                          style={{ width: `${student.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 whitespace-nowrap">{student.progress}%</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-0.5">{student.lessonsCompleted}/{student.totalLessons} שיעורים</p>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2 flex items-center justify-center gap-1">
                    {student.phone && (
                      <a
                        href={getWhatsAppLink(student.phone, course?.title || "", student.inviteLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-medium hover:bg-green-100 transition-colors"
                        title="שלח לינק אישי בוואטסאפ"
                      >
                        <MessageCircle size={12} />
                        WA
                      </a>
                    )}
                    <button
                      onClick={() => copyStudentLink(student.inviteLink, student.id)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-gray-50 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-100 transition-colors"
                      title="העתק לינק אישי"
                    >
                      {copiedLink === student.id ? <CheckCircle size={12} className="text-green-600" /> : <Copy size={12} />}
                      {copiedLink === student.id ? "✓" : "לינק"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === "settings" && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-1">הגדרות קורס</h3>
            <p className="text-sm text-gray-500">הגדרות נוספות לקורס</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm font-medium text-gray-900">דרישת רכישה</p>
                <p className="text-xs text-gray-500">רק לקוחות שרכשו יכולים לצפות בתוכן</p>
              </div>
              <div className="w-10 h-6 bg-blue-600 rounded-full relative cursor-pointer">
                <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm font-medium text-gray-900">תעודת סיום</p>
                <p className="text-xs text-gray-500">הנפק תעודה אוטומטית בסיום הקורס</p>
              </div>
              <div className="w-10 h-6 bg-gray-300 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm font-medium text-gray-900">הערות תלמידים</p>
                <p className="text-xs text-gray-500">אפשר לתלמידים להוסיף הערות</p>
              </div>
              <div className="w-10 h-6 bg-gray-300 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <h4 className="text-sm font-semibold text-red-600 mb-2">אזור מסוכן</h4>
            <p className="text-xs text-gray-500 mb-3">פעולות בלתי הפיכות</p>
            <button className="text-sm text-red-600 border border-red-200 px-4 py-2 rounded-xl hover:bg-red-50 transition-colors">
              מחק קורס לצמיתות
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
