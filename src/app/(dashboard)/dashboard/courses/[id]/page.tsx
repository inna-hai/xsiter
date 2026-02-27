"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Plus, GripVertical, Trash2, Video, Eye, EyeOff, Save, Upload, ChevronDown, ChevronUp, Image as ImageIcon } from "lucide-react";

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
  description: string | null;
  shortDescription: string | null;
  price: number;
  status: string;
  imageUrl: string | null;
  lessons: Lesson[];
}

export default function CourseEditPage() {
  const { id } = useParams();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newLesson, setNewLesson] = useState("");
  const [addingLesson, setAddingLesson] = useState(false);
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/courses/${id}`)
      .then((r) => r.json())
      .then((c) => { setCourse(c); setImageUrl(c.imageUrl || ""); })
      .finally(() => setLoading(false));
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
      await fetch(`/api/courses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: data.url }),
      });
    }
    setUploading(false);
  }

  async function saveCourse(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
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

  if (loading) return <div className="text-center py-12 text-gray-400">טוען...</div>;
  if (!course) return <div className="text-center py-12 text-red-500">קורס לא נמצא</div>;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/courses" className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">עריכת קורס</h1>
      </div>

      {/* Course Details */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <form onSubmit={saveCourse} className="space-y-5">
          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">תמונת קורס</label>
            <div className="flex items-start gap-4">
              <div className="w-40 h-24 rounded-xl bg-gray-100 overflow-hidden border-2 border-dashed border-gray-200 flex items-center justify-center">
                {imageUrl ? (
                  <img src={imageUrl} alt="course" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={24} className="text-gray-300" />
                )}
              </div>
              <div>
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                  className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                  <Upload size={14} />
                  {uploading ? "מעלה..." : "העלאת תמונה"}
                </button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                <p className="text-xs text-gray-400 mt-1">מומלץ: 1200x630</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">שם הקורס</label>
            <input name="title" defaultValue={course.title} required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">תיאור קצר</label>
            <input name="shortDescription" defaultValue={course.shortDescription || ""}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
            <textarea name="description" rows={3} defaultValue={course.description || ""}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">מחיר (₪)</label>
              <input name="price" type="number" min="0" defaultValue={course.price} dir="ltr"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
              <select name="status" defaultValue={course.status}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                <option value="draft">טיוטה</option>
                <option value="published">פעיל</option>
                <option value="archived">ארכיון</option>
              </select>
            </div>
          </div>

          <button type="submit" disabled={saving}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
            <Save size={16} />
            {saving ? "שומר..." : "שמור שינויים"}
          </button>
        </form>
      </div>

      {/* Lessons */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">שיעורים ({course.lessons.length})</h2>

        <div className="space-y-2 mb-4">
          {course.lessons.map((lesson, i) => (
            <div key={lesson.id} className="border border-gray-100 rounded-lg overflow-hidden">
              {/* Lesson header */}
              <div className="flex items-center gap-3 p-3 bg-gray-50 cursor-pointer hover:bg-gray-100"
                onClick={() => setExpandedLesson(expandedLesson === lesson.id ? null : lesson.id)}>
                <GripVertical size={16} className="text-gray-300" />
                <span className="text-sm font-medium text-gray-500 w-6">{i + 1}</span>
                <span className="flex-1 text-sm text-gray-900 font-medium">{lesson.title}</span>
                {lesson.videoUrl || lesson.vimeoVideoId ? <Video size={14} className="text-blue-500" /> : null}
                {lesson.isFreePreview ? <Eye size={14} className="text-green-500" /> : <EyeOff size={14} className="text-gray-300" />}
                {lesson.durationMinutes && <span className="text-xs text-gray-400">{lesson.durationMinutes} דק׳</span>}
                {expandedLesson === lesson.id ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
              </div>

              {/* Lesson expanded edit */}
              {expandedLesson === lesson.id && (
                <div className="p-4 space-y-3 border-t border-gray-100">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">שם השיעור</label>
                    <input defaultValue={lesson.title}
                      onBlur={(e) => e.target.value !== lesson.title && updateLesson(lesson.id, { title: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">תיאור</label>
                    <input defaultValue={lesson.description || ""}
                      onBlur={(e) => updateLesson(lesson.id, { description: e.target.value || null })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">תוכן השיעור</label>
                    <textarea defaultValue={lesson.content || ""} rows={6}
                      onBlur={(e) => updateLesson(lesson.id, { content: e.target.value || null })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono"
                      placeholder="תוכן השיעור... (תומך בטקסט רגיל)" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">קישור לוידאו</label>
                      <input defaultValue={lesson.videoUrl || ""} dir="ltr"
                        onBlur={(e) => updateLesson(lesson.id, { videoUrl: e.target.value || null })}
                        placeholder="YouTube / Vimeo URL"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">משך (דקות)</label>
                      <input type="number" defaultValue={lesson.durationMinutes || ""} dir="ltr"
                        onBlur={(e) => updateLesson(lesson.id, { durationMinutes: parseInt(e.target.value) || null })}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                      <input type="checkbox" defaultChecked={lesson.isFreePreview}
                        onChange={(e) => updateLesson(lesson.id, { isFreePreview: e.target.checked })}
                        className="rounded border-gray-300" />
                      תצוגה מקדימה חינם
                    </label>
                    <button onClick={() => deleteLesson(lesson.id)}
                      className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700">
                      <Trash2 size={14} /> מחק שיעור
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add Lesson */}
        <div className="flex gap-2">
          <input value={newLesson} onChange={(e) => setNewLesson(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLesson())}
            placeholder="שם השיעור החדש..."
            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
          <button onClick={addLesson} disabled={addingLesson || !newLesson.trim()}
            className="flex items-center gap-1 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50">
            <Plus size={16} /> הוסף
          </button>
        </div>
      </div>
    </div>
  );
}
