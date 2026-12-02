"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Download,
  Gamepad2,
  GraduationCap,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BrandLogo } from "@/components/BrandLogo";

type AdminTab =
  | "reports"
  | "students"
  | "grades"
  | "contents"
  | "questions"
  | "games";

interface OverviewData {
  summary: {
    totalStudents: number;
    preCompletionRate: number;
    postCompletionRate: number;
    contentCompletionRate: number;
    gameParticipationRate: number;
    avgGameAccuracy: number;
    preAvg: number;
    postAvg: number;
    avgDelta: number;
  };
  gradeDistribution: { name: string; count: number }[];
  topicStats: {
    topicId: number;
    topicTitle: string;
    preRate: number;
    postRate: number;
  }[];
  studentReports: {
    id: number;
    username: string;
    email: string;
    gradeName: string;
    preScore: number | null;
    postScore: number | null;
    delta: number | null;
    completedContents: number;
    contentCompletionPct: number;
    gamesPlayed: number;
    avgGameAccuracy: number;
    xpPoints: number;
    usedToday: number;
    dailyLimit: number;
  }[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("reports");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Filtreler
  const [gradeFilter, setGradeFilter] = useState("");
  const [studentFilter, setStudentFilter] = useState("");

  // Veriler
  const [overview, setOverview] = useState<OverviewData | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [students, setStudents] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [grades, setGrades] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [topics, setTopics] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [contents, setContents] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [questions, setQuestions] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [gameItems, setGameItems] = useState<any[]>([]);

  // Form durumları
  const [newStudent, setNewStudent] = useState({
    email: "",
    username: "",
    password: "",
    gradeLevelId: "",
    dailyLimit: "20",
  });
  const [newGrade, setNewGrade] = useState({
    name: "",
    code: "",
    description: "",
  });
  const [newContent, setNewContent] = useState({
    topicId: "",
    newTopicTitle: "",
    gradeLevelId: "",
    title: "",
    contentText: "",
    videoUrl: "",
    infographicCaption: "",
    estimatedMinutes: "10",
  });
  const [editingContent, setEditingContent] = useState<{
    id: number;
    gradeLevelId: string;
    title: string;
    contentText: string;
    videoUrl: string;
    infographicCaption: string;
    estimatedMinutes: string;
  } | null>(null);
  const [newQuestion, setNewQuestion] = useState({
    testType: "pre" as "pre" | "post",
    gradeLevelId: "",
    topicId: "",
    questionText: "",
    opt0: "",
    opt1: "",
    opt2: "",
    opt3: "",
    correctIndex: "0",
    explanation: "",
  });
  const [newGame, setNewGame] = useState({
    gameType: "quiz" as "quiz" | "threat_detect",
    title: "",
    topicId: "",
    points: "20",
    question: "",
    opt0: "",
    opt1: "",
    opt2: "",
    opt3: "",
    correctIndex: "0",
    explanation: "",
    channel: "E-posta",
    sender: "",
    content: "",
    isThreat: "true",
  });

  function showNotice(msg: string) {
    setNotice(msg);
    setError("");
    setTimeout(() => setNotice(""), 4000);
  }

  async function loadAll() {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (gradeFilter) qs.set("gradeLevelId", gradeFilter);
      if (studentFilter) qs.set("studentId", studentFilter);

      const [ovRes, stRes, grRes, ctRes, qRes, gmRes] = await Promise.all([
        fetch(`/api/admin/overview?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/students", { cache: "no-store" }),
        fetch("/api/admin/grades", { cache: "no-store" }),
        fetch("/api/admin/contents", { cache: "no-store" }),
        fetch("/api/admin/questions", { cache: "no-store" }),
        fetch("/api/admin/games", { cache: "no-store" }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.push("/giris");
        return;
      }

      const [ov, st, gr, ct, q, gm] = await Promise.all([
        ovRes.json(),
        stRes.json(),
        grRes.json(),
        ctRes.json(),
        qRes.json(),
        gmRes.json(),
      ]);

      setOverview(ov);
      setStudents(st.students || []);
      setGrades(gr.grades || []);
      setTopics(ct.topics || []);
      setContents(ct.contents || []);
      setQuestions(q.questions || []);
      setGameItems(gm.items || []);

      if (gr.grades?.length > 0 && !newStudent.gradeLevelId) {
        setNewStudent((p) => ({ ...p, gradeLevelId: String(gr.grades[0].id) }));
      }
    } catch {
      setError("Yönetici verileri yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gradeFilter, studentFilter]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/giris");
    router.refresh();
  }

  function exportCsv() {
    if (!overview) return;
    const headers = [
      "Kullanici Adi",
      "E-posta",
      "Sinif",
      "On Test",
      "Son Test",
      "Degisim",
      "Tamamlanan Egitim",
      "Egitim %",
      "Oyun Sayisi",
      "Oyun Basari %",
      "XP",
      "Gunluk Kota",
    ];
    const rows = overview.studentReports.map((r) => [
      r.username,
      r.email,
      r.gradeName,
      r.preScore ?? "-",
      r.postScore ?? "-",
      r.delta ?? "-",
      r.completedContents,
      `%${r.contentCompletionPct}`,
      r.gamesPlayed,
      `%${r.avgGameAccuracy}`,
      r.xpPoints,
      `${r.usedToday}/${r.dailyLimit}`,
    ]);

    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `siberkasif-rapor-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newStudent,
        gradeLevelId: Number(newStudent.gradeLevelId),
        dailyLimit: Number(newStudent.dailyLimit),
      }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || "Öğrenci eklenemedi.");
    setNewStudent({ ...newStudent, email: "", username: "", password: "" });
    showNotice("Yeni öğrenci hesabı oluşturuldu.");
    loadAll();
  }

  async function handleUpdateStudent(
    id: number,
    patch: Record<string, unknown>
  ) {
    const res = await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      showNotice("Öğrenci bilgileri güncellendi.");
      loadAll();
    }
  }

  async function handleDeleteStudent(id: number) {
    if (!confirm("Bu öğrenci hesabını silmek istediğinize emin misiniz?")) return;
    await fetch(`/api/admin/students?id=${id}`, { method: "DELETE" });
    showNotice("Öğrenci silindi.");
    loadAll();
  }

  async function handleAddGrade(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/grades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newGrade),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || "Sınıf eklenemedi.");
    setNewGrade({ name: "", code: "", description: "" });
    showNotice("Yeni sınıf seviyesi eklendi.");
    loadAll();
  }

  async function handleAddContent(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/contents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: newContent.topicId ? Number(newContent.topicId) : undefined,
        newTopicTitle: newContent.newTopicTitle || undefined,
        gradeLevelId: newContent.gradeLevelId ? Number(newContent.gradeLevelId) : null,
        title: newContent.title,
        contentText: newContent.contentText,
        videoUrl: newContent.videoUrl,
        infographicCaption: newContent.infographicCaption,
        estimatedMinutes: Number(newContent.estimatedMinutes),
      }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || "İçerik eklenemedi.");
    setNewContent({
      topicId: "",
      newTopicTitle: "",
      gradeLevelId: "",
      title: "",
      contentText: "",
      videoUrl: "",
      infographicCaption: "",
      estimatedMinutes: "10",
    });
    showNotice("Yeni eğitim içeriği yayınlandı ve öğrenci ekranlarına yansıtıldı.");
    loadAll();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function startEditContent(c: any) {
    setEditingContent({
      id: c.id,
      gradeLevelId: c.grade_level_id ? String(c.grade_level_id) : "",
      title: c.title || "",
      contentText: c.content_text || "",
      videoUrl: c.video_url || "",
      infographicCaption: c.infographic_caption || "",
      estimatedMinutes: String(c.estimated_minutes || 10),
    });
    setError("");
  }

  async function handleUpdateContent(e: React.FormEvent) {
    e.preventDefault();
    if (!editingContent) return;
    const res = await fetch("/api/admin/contents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingContent.id,
        gradeLevelId: editingContent.gradeLevelId
          ? Number(editingContent.gradeLevelId)
          : null,
        title: editingContent.title,
        contentText: editingContent.contentText,
        videoUrl: editingContent.videoUrl,
        infographicCaption: editingContent.infographicCaption,
        estimatedMinutes: Number(editingContent.estimatedMinutes || 10),
      }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || "Eğitim içeriği güncellenemedi.");
    setEditingContent(null);
    showNotice("Eğitim içeriği güncellendi ve öğrenci ekranlarına yansıtıldı.");
    loadAll();
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        testType: newQuestion.testType,
        gradeLevelId: newQuestion.gradeLevelId ? Number(newQuestion.gradeLevelId) : null,
        topicId: newQuestion.topicId ? Number(newQuestion.topicId) : null,
        questionText: newQuestion.questionText,
        options: [newQuestion.opt0, newQuestion.opt1, newQuestion.opt2, newQuestion.opt3],
        correctIndex: Number(newQuestion.correctIndex),
        explanation: newQuestion.explanation,
      }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || "Soru eklenemedi.");
    setNewQuestion({
      ...newQuestion,
      questionText: "",
      opt0: "",
      opt1: "",
      opt2: "",
      opt3: "",
      explanation: "",
    });
    showNotice("Test sorusu başarıyla eklendi.");
    loadAll();
  }

  async function handleAddGameItem(e: React.FormEvent) {
    e.preventDefault();
    const payload =
      newGame.gameType === "quiz"
        ? {
            question: newGame.question,
            options: [newGame.opt0, newGame.opt1, newGame.opt2, newGame.opt3],
            correctIndex: Number(newGame.correctIndex),
            explanation: newGame.explanation,
          }
        : {
            channel: newGame.channel,
            sender: newGame.sender,
            content: newGame.content,
            isThreat: newGame.isThreat === "true",
            redFlags: newGame.isThreat === "true" ? ["Şüpheli içerik"] : [],
            explanation: newGame.explanation,
          };

    const res = await fetch("/api/admin/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameType: newGame.gameType,
        topicId: newGame.topicId ? Number(newGame.topicId) : null,
        title: newGame.title,
        points: Number(newGame.points),
        payload,
      }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || "Oyun içeriği eklenemedi.");
    setNewGame({ ...newGame, title: "", question: "", content: "", explanation: "" });
    showNotice("Oyun etkinliği başarıyla eklendi.");
    loadAll();
  }

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: "reports", label: "Raporlama & Analiz", icon: BarChart3 },
    { id: "students", label: `Öğrenciler (${students.length})`, icon: Users },
    { id: "grades", label: `Sınıflar (${grades.length})`, icon: GraduationCap },
    { id: "contents", label: `Eğitimler (${contents.length})`, icon: BookOpen },
    { id: "questions", label: `Test Soruları (${questions.length})`, icon: ClipboardList },
    { id: "games", label: `Oyunlar (${gameItems.length})`, icon: Gamepad2 },
  ];

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-100">
      {/* Üst Yönetici Çubuğu */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="hidden rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300 sm:inline-flex items-center gap-1">
              <Shield size={12} />
              Yönetici Paneli
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/panel"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
            >
              Öğrenci Görünümü
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
            >
              <LogOut size={14} />
              Çıkış
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Sekme Çubuğu */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading && !overview ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            Yönetici verileri yükleniyor...
          </div>
        ) : (
          <>
            {/* 1. RAPORLAMA VE ANALİZ */}
            {tab === "reports" && overview && (
              <div className="space-y-6">
                {/* Filtreler & CSV Dışa Aktarma */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={gradeFilter}
                      onChange={(e) => setGradeFilter(e.target.value)}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">Tüm Sınıf Seviyeleri</option>
                      {grades.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={studentFilter}
                      onChange={(e) => setStudentFilter(e.target.value)}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">Tüm Öğrenciler</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.username} ({s.grade_name || "Genel"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={loadAll}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200"
                    >
                      <RefreshCw size={14} />
                      Yenile
                    </button>
                    <button
                      type="button"
                      onClick={exportCsv}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Download size={14} />
                      Raporu CSV İndir
                    </button>
                  </div>
                </div>

                {/* KPI Kartları */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: "Toplam Öğrenci",
                      value: overview.summary.totalStudents,
                      sub: `Ön Test: %${overview.summary.preCompletionRate} • Son Test: %${overview.summary.postCompletionRate}`,
                      color: "text-cyan-400",
                    },
                    {
                      label: "Eğitim Tamamlama",
                      value: `%${overview.summary.contentCompletionRate}`,
                      sub: "Yayınlanan konulara göre ortalama",
                      color: "text-emerald-400",
                    },
                    {
                      label: "Oyun Katılım & Başarı",
                      value: `%${overview.summary.gameParticipationRate}`,
                      sub: `Ortalama Oyun Başarısı: %${overview.summary.avgGameAccuracy}`,
                      color: "text-amber-400",
                    },
                    {
                      label: "Ön → Son Test Değişimi",
                      value:
                        overview.summary.avgDelta >= 0
                          ? `+${overview.summary.avgDelta}`
                          : overview.summary.avgDelta,
                      sub: `Ön Ort: ${overview.summary.preAvg} • Son Ort: ${overview.summary.postAvg}`,
                      color: "text-violet-400",
                    },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5"
                    >
                      <div className="text-xs font-medium text-slate-400">
                        {kpi.label}
                      </div>
                      <div className={`mt-2 text-3xl font-extrabold ${kpi.color}`}>
                        {kpi.value}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{kpi.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Grafikler */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
                    <h3 className="text-sm font-bold text-white">
                      Sınıf Seviyelerine Göre Öğrenci Dağılımı
                    </h3>
                    <div className="mt-4 h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overview.gradeDistribution}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                          <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              borderColor: "#334155",
                              borderRadius: "10px",
                            }}
                          />
                          <Bar dataKey="count" name="Öğrenci" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
                    <h3 className="text-sm font-bold text-white">
                      Konu Bazlı Ön Test vs Son Test Başarı (%)
                    </h3>
                    <div className="mt-4 h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overview.topicStats.slice(0, 6)}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis
                            dataKey="topicTitle"
                            stroke="#94a3b8"
                            fontSize={10}
                            tickFormatter={(v: string) => v.slice(0, 12) + "…"}
                          />
                          <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              borderColor: "#334155",
                              borderRadius: "10px",
                            }}
                          />
                          <Legend />
                          <Bar dataKey="preRate" name="Ön Test %" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="postRate" name="Son Test %" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Öğrenci Bazlı Gelişim Raporu Tablosu */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
                  <h3 className="mb-3 text-sm font-bold text-white">
                    Öğrenci Bazlı Gelişim Raporu
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 uppercase text-slate-400">
                        <tr>
                          <th className="py-2.5 pr-4">Kullanıcı Adı</th>
                          <th className="py-2.5 pr-4">Sınıf</th>
                          <th className="py-2.5 pr-4">Ön Test</th>
                          <th className="py-2.5 pr-4">Son Test</th>
                          <th className="py-2.5 pr-4">Değişim</th>
                          <th className="py-2.5 pr-4">Eğitim</th>
                          <th className="py-2.5 pr-4">Oyun</th>
                          <th className="py-2.5">Günlük Kota</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 text-slate-300">
                        {overview.studentReports.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2.5 pr-4 font-semibold text-white">
                              {r.username}
                            </td>
                            <td className="py-2.5 pr-4">{r.gradeName}</td>
                            <td className="py-2.5 pr-4">{r.preScore ?? "—"}</td>
                            <td className="py-2.5 pr-4">{r.postScore ?? "—"}</td>
                            <td className="py-2.5 pr-4 font-bold text-emerald-400">
                              {r.delta !== null
                                ? r.delta >= 0
                                  ? `+${r.delta}`
                                  : r.delta
                                : "—"}
                            </td>
                            <td className="py-2.5 pr-4">
                              {r.completedContents} (%{r.contentCompletionPct})
                            </td>
                            <td className="py-2.5 pr-4">
                              {r.gamesPlayed} (%{r.avgGameAccuracy})
                            </td>
                            <td className="py-2.5">
                              {r.usedToday} / {r.dailyLimit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 2. ÖĞRENCİ YÖNETİMİ */}
            {tab === "students" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddStudent}
                  className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/85 p-5 sm:grid-cols-2 lg:grid-cols-6"
                >
                  <input
                    type="email"
                    required
                    placeholder="E-posta"
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Anonim kullanıcı adı"
                    value={newStudent.username}
                    onChange={(e) => setNewStudent({ ...newStudent, username: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Parola (en az 6)"
                    value={newStudent.password}
                    onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <select
                    value={newStudent.gradeLevelId}
                    onChange={(e) => setNewStudent({ ...newStudent, gradeLevelId: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  >
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    placeholder="Günlük Kota"
                    value={newStudent.dailyLimit}
                    onChange={(e) => setNewStudent({ ...newStudent, dailyLimit: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    <Plus size={14} /> Öğrenci Ekle
                  </button>
                </form>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 uppercase text-slate-400">
                      <tr>
                        <th className="py-2.5 pr-4">Kullanıcı Adı / E-posta</th>
                        <th className="py-2.5 pr-4">Sınıf Seviyesi</th>
                        <th className="py-2.5 pr-4">Günlük Kota</th>
                        <th className="py-2.5 pr-4">Durum</th>
                        <th className="py-2.5">İşlemler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {students.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 pr-4">
                            <div className="font-bold text-white">{s.username}</div>
                            <div className="text-[11px] text-slate-400">{s.email}</div>
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              value={s.grade_level_id || ""}
                              onChange={(e) =>
                                handleUpdateStudent(s.id, {
                                  gradeLevelId: Number(e.target.value),
                                })
                              }
                              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                            >
                              {grades.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="font-mono text-cyan-300">
                              {s.used_today} / {s.daily_limit}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStudent(s.id, { resetTodayQuota: true })
                              }
                              className="ml-2 rounded bg-slate-800 px-2 py-0.5 text-[11px] text-amber-300 hover:bg-slate-700"
                            >
                              Sıfırla
                            </button>
                          </td>
                          <td className="py-3 pr-4">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStudent(s.id, { isActive: !s.is_active })
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                s.is_active
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              {s.is_active ? "Aktif" : "Pasif"}
                            </button>
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s.id)}
                              className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                              title="Sil"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. SINIF SEVİYELERİ */}
            {tab === "grades" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddGrade}
                  className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/85 p-5 sm:grid-cols-4"
                >
                  <input
                    required
                    placeholder="Sınıf Adı (Örn: 9. Sınıf)"
                    value={newGrade.name}
                    onChange={(e) => setNewGrade({ ...newGrade, name: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Kısa Kod (Örn: 9)"
                    value={newGrade.code}
                    onChange={(e) => setNewGrade({ ...newGrade, code: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    placeholder="Açıklama"
                    value={newGrade.description}
                    onChange={(e) => setNewGrade({ ...newGrade, description: e.target.value })}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    <Plus size={14} /> Sınıf Ekle
                  </button>
                </form>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {grades.map((g) => (
                    <div
                      key={g.id}
                      className="flex items-start justify-between rounded-2xl border border-slate-800 bg-slate-900/85 p-4"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{g.name}</div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {g.description || "Açıklama yok"}
                        </div>
                        <div className="mt-2 text-xs font-semibold text-cyan-400">
                          Kayıtlı Öğrenci: {g.student_count}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm("Bu sınıf seviyesini silmek istiyor musunuz?")) return;
                          await fetch(`/api/admin/grades?id=${g.id}`, { method: "DELETE" });
                          showNotice("Sınıf seviyesi silindi.");
                          loadAll();
                        }}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. EĞİTİM İÇERİKLERİ */}
            {tab === "contents" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddContent}
                  className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/85 p-5"
                >
                  <h3 className="text-sm font-bold text-white">
                    Yeni Eğitim İçeriği Ekle
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={newContent.topicId}
                      onChange={(e) => setNewContent({ ...newContent, topicId: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">— Yeni Konu Oluştur —</option>
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                    {!newContent.topicId && (
                      <input
                        placeholder="Yeni Konu Başlığı"
                        value={newContent.newTopicTitle}
                        onChange={(e) =>
                          setNewContent({ ...newContent, newTopicTitle: e.target.value })
                        }
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    )}
                    <select
                      value={newContent.gradeLevelId}
                      onChange={(e) =>
                        setNewContent({ ...newContent, gradeLevelId: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">Tüm Sınıf Seviyeleri</option>
                      {grades.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      required
                      placeholder="İçerik Başlığı"
                      value={newContent.title}
                      onChange={(e) => setNewContent({ ...newContent, title: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      placeholder="Video Embed URL (isteğe bağlı)"
                      value={newContent.videoUrl}
                      onChange={(e) => setNewContent({ ...newContent, videoUrl: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      placeholder="İnfografik Özet Başlığı"
                      value={newContent.infographicCaption}
                      onChange={(e) =>
                        setNewContent({ ...newContent, infographicCaption: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Açıklayıcı eğitim metni..."
                    value={newContent.contentText}
                    onChange={(e) =>
                      setNewContent({ ...newContent, contentText: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950"
                  >
                    <Plus size={14} /> İçeriği Yayınla
                  </button>
                </form>

                <div className="space-y-2.5">
                  {contents.map((c) => {
                    const isEditing = editingContent?.id === c.id;
                    return (
                      <div
                        key={c.id}
                        className={`rounded-xl border p-4 ${
                          isEditing
                            ? "border-cyan-500/50 bg-slate-900"
                            : "border-slate-800 bg-slate-900/80"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="text-sm font-bold text-white">{c.title}</div>
                            <div className="mt-0.5 text-xs text-slate-400">
                              Konu: {c.topic_title} • Seviye:{" "}
                              <span className="text-cyan-300">
                                {c.grade_level_name || "Tüm Seviyeler"}
                              </span>
                              {c.video_url && (
                                <span className="ml-2 text-emerald-400">• Video var</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                isEditing ? setEditingContent(null) : startEditContent(c)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                              title="İçeriği Düzenle"
                            >
                              {isEditing ? <X size={14} /> : <Pencil size={14} />}
                              <span>{isEditing ? "Kapat" : "Düzenle"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm("Bu içeriği silmek istiyor musunuz?")) return;
                                await fetch(`/api/admin/contents?id=${c.id}`, { method: "DELETE" });
                                if (isEditing) setEditingContent(null);
                                showNotice("Eğitim içeriği silindi.");
                                loadAll();
                              }}
                              className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                              title="Sil"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        {isEditing && editingContent && (
                          <form
                            onSubmit={handleUpdateContent}
                            className="mt-4 space-y-3 border-t border-slate-800 pt-4"
                          >
                            <div className="grid gap-3 sm:grid-cols-3">
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                                  İçerik Başlığı
                                </label>
                                <input
                                  required
                                  value={editingContent.title}
                                  onChange={(e) =>
                                    setEditingContent({
                                      ...editingContent,
                                      title: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                                  Sınıf Seviyesi
                                </label>
                                <select
                                  value={editingContent.gradeLevelId}
                                  onChange={(e) =>
                                    setEditingContent({
                                      ...editingContent,
                                      gradeLevelId: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                                >
                                  <option value="">Tüm Sınıf Seviyeleri</option>
                                  {grades.map((g) => (
                                    <option key={g.id} value={g.id}>
                                      {g.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                                  Tahmini Süre (dk)
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={120}
                                  value={editingContent.estimatedMinutes}
                                  onChange={(e) =>
                                    setEditingContent({
                                      ...editingContent,
                                      estimatedMinutes: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                                />
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                                  YouTube Video Linki (normal veya embed link yapıştırabilirsiniz)
                                </label>
                                <input
                                  placeholder="https://www.youtube.com/watch?v=... veya https://youtu.be/..."
                                  value={editingContent.videoUrl}
                                  onChange={(e) =>
                                    setEditingContent({
                                      ...editingContent,
                                      videoUrl: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                                  İnfografik Özet Başlığı
                                </label>
                                <input
                                  value={editingContent.infographicCaption}
                                  onChange={(e) =>
                                    setEditingContent({
                                      ...editingContent,
                                      infographicCaption: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                                Açıklayıcı Eğitim Metni
                              </label>
                              <textarea
                                required
                                rows={4}
                                value={editingContent.contentText}
                                onChange={(e) =>
                                  setEditingContent({
                                    ...editingContent,
                                    contentText: e.target.value,
                                  })
                                }
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                              />
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                              >
                                <Save size={14} /> Değişiklikleri Kaydet
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingContent(null)}
                                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                              >
                                İptal
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. TEST SORULARI */}
            {tab === "questions" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddQuestion}
                  className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/85 p-5"
                >
                  <h3 className="text-sm font-bold text-white">
                    Yeni Ön Test / Son Test Sorusu Ekle
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={newQuestion.testType}
                      onChange={(e) =>
                        setNewQuestion({
                          ...newQuestion,
                          testType: e.target.value as "pre" | "post",
                        })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="pre">Ön Test</option>
                      <option value="post">Son Test</option>
                    </select>
                    <select
                      value={newQuestion.gradeLevelId}
                      onChange={(e) =>
                        setNewQuestion({ ...newQuestion, gradeLevelId: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">Tüm Sınıf Seviyeleri</option>
                      {grades.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newQuestion.topicId}
                      onChange={(e) =>
                        setNewQuestion({ ...newQuestion, topicId: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">Konu Seç (isteğe bağlı)</option>
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    placeholder="Soru metni..."
                    value={newQuestion.questionText}
                    onChange={(e) =>
                      setNewQuestion({ ...newQuestion, questionText: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      required
                      placeholder="A Seçeneği"
                      value={newQuestion.opt0}
                      onChange={(e) => setNewQuestion({ ...newQuestion, opt0: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      required
                      placeholder="B Seçeneği"
                      value={newQuestion.opt1}
                      onChange={(e) => setNewQuestion({ ...newQuestion, opt1: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      required
                      placeholder="C Seçeneği"
                      value={newQuestion.opt2}
                      onChange={(e) => setNewQuestion({ ...newQuestion, opt2: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      required
                      placeholder="D Seçeneği"
                      value={newQuestion.opt3}
                      onChange={(e) => setNewQuestion({ ...newQuestion, opt3: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={newQuestion.correctIndex}
                      onChange={(e) =>
                        setNewQuestion({ ...newQuestion, correctIndex: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="0">Doğru Cevap: A</option>
                      <option value="1">Doğru Cevap: B</option>
                      <option value="2">Doğru Cevap: C</option>
                      <option value="3">Doğru Cevap: D</option>
                    </select>
                    <input
                      placeholder="Açıklama / Geri bildirim"
                      value={newQuestion.explanation}
                      onChange={(e) =>
                        setNewQuestion({ ...newQuestion, explanation: e.target.value })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white sm:col-span-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950"
                  >
                    <Plus size={14} /> Soruyu Kaydet
                  </button>
                </form>

                <div className="space-y-2.5">
                  {questions.map((q) => (
                    <div
                      key={q.id}
                      className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4"
                    >
                      <div className="text-xs">
                        <span
                          className={`mr-2 rounded px-2 py-0.5 font-bold ${
                            q.test_type === "pre"
                              ? "bg-cyan-500/15 text-cyan-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {q.test_type === "pre" ? "ÖN TEST" : "SON TEST"}
                        </span>
                        <span className="text-slate-400">
                          {q.grade_level_name || "Tüm Seviyeler"} • {q.topic_title || "Genel"}
                        </span>
                        <div className="mt-1.5 text-sm font-semibold text-white">
                          {q.question_text}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm("Bu soruyu silmek istiyor musunuz?")) return;
                          await fetch(`/api/admin/questions?id=${q.id}`, { method: "DELETE" });
                          showNotice("Test sorusu silindi.");
                          loadAll();
                        }}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. OYUN VE ETKİNLİK YÖNETİMİ */}
            {tab === "games" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddGameItem}
                  className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/85 p-5"
                >
                  <h3 className="text-sm font-bold text-white">
                    Yeni Oyun Etkinliği Ekle
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={newGame.gameType}
                      onChange={(e) =>
                        setNewGame({
                          ...newGame,
                          gameType: e.target.value as "quiz" | "threat_detect",
                        })
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="quiz">Bilgi Yarışması</option>
                      <option value="threat_detect">Tehdit Tespit Oyunu</option>
                    </select>
                    <input
                      required
                      placeholder="Etkinlik Başlığı"
                      value={newGame.title}
                      onChange={(e) => setNewGame({ ...newGame, title: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="number"
                      min={5}
                      max={200}
                      placeholder="Puan"
                      value={newGame.points}
                      onChange={(e) => setNewGame({ ...newGame, points: e.target.value })}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  </div>

                  {newGame.gameType === "quiz" ? (
                    <>
                      <input
                        required
                        placeholder="Yarışma sorusu..."
                        value={newGame.question}
                        onChange={(e) => setNewGame({ ...newGame, question: e.target.value })}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          required
                          placeholder="A seçeneği"
                          value={newGame.opt0}
                          onChange={(e) => setNewGame({ ...newGame, opt0: e.target.value })}
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          required
                          placeholder="B seçeneği"
                          value={newGame.opt1}
                          onChange={(e) => setNewGame({ ...newGame, opt1: e.target.value })}
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          required
                          placeholder="C seçeneği"
                          value={newGame.opt2}
                          onChange={(e) => setNewGame({ ...newGame, opt2: e.target.value })}
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          required
                          placeholder="D seçeneği"
                          value={newGame.opt3}
                          onChange={(e) => setNewGame({ ...newGame, opt3: e.target.value })}
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        required
                        placeholder="Gönderen (örn: destek@sahte.xyz)"
                        value={newGame.sender}
                        onChange={(e) => setNewGame({ ...newGame, sender: e.target.value })}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                      <select
                        value={newGame.isThreat}
                        onChange={(e) => setNewGame({ ...newGame, isThreat: e.target.value })}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="true">Tehdit İçerir</option>
                        <option value="false">Güvenli</option>
                      </select>
                      <input
                        required
                        placeholder="Mesaj / Bağlantı içeriği"
                        value={newGame.content}
                        onChange={(e) => setNewGame({ ...newGame, content: e.target.value })}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  )}

                  <input
                    required
                    placeholder="Geri bildirim açıklaması..."
                    value={newGame.explanation}
                    onChange={(e) => setNewGame({ ...newGame, explanation: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950"
                  >
                    <Plus size={14} /> Etkinlik Ekle
                  </button>
                </form>

                <div className="space-y-2.5">
                  {gameItems.map((g) => (
                    <div
                      key={g.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4"
                    >
                      <div className="text-xs">
                        <span className="mr-2 rounded bg-cyan-500/15 px-2 py-0.5 font-bold uppercase text-cyan-300">
                          {g.game_type}
                        </span>
                        <span className="font-bold text-white">{g.title}</span>
                        <span className="ml-2 text-slate-400">({g.points} Puan)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/games", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: g.id, isActive: !g.is_active }),
                            });
                            showNotice("Etkinlik durumu güncellendi.");
                            loadAll();
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            g.is_active
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {g.is_active ? "Aktif" : "Pasif"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm("Bu oyun öğesini silmek istiyor musunuz?")) return;
                            await fetch(`/api/admin/games?id=${g.id}`, { method: "DELETE" });
                            showNotice("Oyun öğesi silindi.");
                            loadAll();
                          }}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
