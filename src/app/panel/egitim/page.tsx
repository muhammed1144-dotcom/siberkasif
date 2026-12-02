"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  PlayCircle,
  Presentation,
  Sparkles,
} from "lucide-react";

interface ContentItem {
  id: number;
  topic_id: number;
  topic_title: string;
  topic_summary: string;
  grade_level_name: string | null;
  title: string;
  content_text: string;
  video_url: string;
  infographic_url: string;
  infographic_caption: string;
  presentation_slides: { title: string; bullets: string[] }[];
  case_study: {
    title: string;
    scenario: string;
    question: string;
    explanation: string;
  } | null;
  interactive_check: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  } | null;
  estimated_minutes: number;
  progress_status: "not_started" | "in_progress" | "completed";
}

export default function EducationPage() {
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [lockMessage, setLockMessage] = useState("");
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [filter, setFilter] = useState<"all" | "not_started" | "in_progress" | "completed">("all");
  const [selected, setSelected] = useState<ContentItem | null>(null);
  const [activeTab, setActiveTab] = useState<"text" | "video" | "slides" | "case" | "check">("text");
  const [slideIdx, setSlideIdx] = useState(0);
  const [showCaseAnswer, setShowCaseAnswer] = useState(false);
  const [checkChoice, setCheckChoice] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  async function loadContents() {
    setLoading(true);
    try {
      const res = await fetch("/api/contents", { cache: "no-store" });
      const data = await res.json();
      if (data.locked) {
        setLocked(true);
        setLockMessage(data.message || "Önce Ön Testi tamamlamalısın.");
      } else {
        setLocked(false);
        setContents(data.contents || []);
      }
    } catch {
      setError("Eğitim içerikleri yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContents();
  }, []);

  async function openContent(item: ContentItem) {
    setSelected(item);
    setActiveTab("text");
    setSlideIdx(0);
    setShowCaseAnswer(false);
    setCheckChoice(null);
    setFeedback("");
    setError("");

    if (item.progress_status === "not_started") {
      await fetch(`/api/contents/${item.id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "in_progress" }),
      }).catch(() => {});
      setContents((prev) =>
        prev.map((c) =>
          c.id === item.id ? { ...c, progress_status: "in_progress" } : c
        )
      );
    }
  }

  async function markCompleted(item: ContentItem) {
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const res = await fetch(`/api/contents/${item.id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completed" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Tamamlama kaydedilemedi.");
      } else {
        setFeedback(
          data.xpEarned > 0
            ? `Tebrikler! Konu tamamlandı ve +${data.xpEarned} XP kazandın.`
            : "Bu konu tamamlandı olarak kayıtlı."
        );
        setContents((prev) =>
          prev.map((c) =>
            c.id === item.id ? { ...c, progress_status: "completed" } : c
          )
        );
        setSelected((prev) =>
          prev ? { ...prev, progress_status: "completed" } : null
        );
      }
    } catch {
      setError("Sunucuya bağlanırken hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        Eğitim içerikleri yükleniyor...
      </div>
    );
  }

  if (locked) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/90 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <Lock size={28} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-white">
          Eğitim Modülü Henüz Kilitli
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          {lockMessage}
        </p>
        <Link
          href="/panel/on-test"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"
        >
          Ön Teste Başla
        </Link>
      </div>
    );
  }

  const completedCount = contents.filter((c) => c.progress_status === "completed").length;
  const inProgressCount = contents.filter((c) => c.progress_status === "in_progress").length;
  const filtered =
    filter === "all" ? contents : contents.filter((c) => c.progress_status === filter);

  return (
    <div className="space-y-6">
      {/* Başlık ve İlerleme Özeti */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-extrabold text-white">
              Siber Güvenlik Eğitim İçerikleri
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Video, metin, infografik, sunum ve örnek olaylarla 10 temel konuyu keşfet.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-300">
              Tamamlanan: {completedCount} / {contents.length}
            </span>
            <span className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-semibold text-amber-300">
              Devam Eden: {inProgressCount}
            </span>
          </div>
        </div>

        {/* Durum Filtreleri */}
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: "all", label: `Tümü (${contents.length})` },
            { id: "not_started", label: "Başlanmadı" },
            { id: "in_progress", label: "Devam Ediyor" },
            { id: "completed", label: "Tamamlandı" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-cyan-500 text-slate-950"
                  : "border border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Seçili İçerik Detay Ekranı */}
      {selected ? (
        <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/95 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <ChevronLeft size={14} />
              Tüm Konulara Dön
            </button>
            <div className="flex items-center gap-2">
              {selected.progress_status === "completed" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 size={14} />
                  Tamamlandı
                </span>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => markCompleted(selected)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                <CheckCircle2 size={15} />
                {selected.progress_status === "completed"
                  ? "Tamamlandı ✓"
                  : saving
                  ? "Kaydediliyor..."
                  : "Konuyu Tamamla (+30 XP)"}
              </button>
            </div>
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-white">
            {selected.title}
          </h2>
          <p className="mt-1 text-sm text-slate-400">{selected.topic_summary}</p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
          {feedback && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
              <Sparkles size={16} />
              {feedback}
            </div>
          )}

          {/* Çoklu Materyal Sekmeleri */}
          <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
            {[
              { id: "text", label: "Konu Anlatımı & İnfografik", icon: FileText },
              { id: "video", label: "Eğitici Video", icon: PlayCircle },
              { id: "slides", label: "Sunum Slaytları", icon: Presentation },
              { id: "case", label: "Örnek Olay", icon: BookOpen },
              { id: "check", label: "Etkileşimli Kontrol", icon: HelpCircle },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    activeTab === t.id
                      ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
                      : "bg-slate-950/60 text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon size={14} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Sekme İçerikleri */}
          <div className="mt-5">
            {activeTab === "text" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-sm leading-7 text-slate-200">
                  {selected.content_text}
                </div>
                {selected.infographic_caption && (
                  <div className="rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/50 to-emerald-950/40 p-5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                      <ImageIcon size={15} />
                      Özet İnfografik Kartı
                    </div>
                    <p className="mt-2 text-base font-bold text-white">
                      {selected.infographic_caption}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "video" && (
              <div>
                {selected.video_url ? (
                  <div className="aspect-video overflow-hidden rounded-xl border border-slate-800 bg-black">
                    <iframe
                      src={selected.video_url}
                      title={selected.title}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    Bu konu için video bağlantısı henüz eklenmemiştir.
                  </p>
                )}
              </div>
            )}

            {activeTab === "slides" && (
              <div>
                {selected.presentation_slides?.length > 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        Slayt {slideIdx + 1} / {selected.presentation_slides.length}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={slideIdx === 0}
                          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                          className="rounded-lg border border-slate-700 p-1.5 disabled:opacity-40"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          type="button"
                          disabled={slideIdx >= selected.presentation_slides.length - 1}
                          onClick={() =>
                            setSlideIdx((i) =>
                              Math.min(selected.presentation_slides.length - 1, i + 1)
                            )
                          }
                          className="rounded-lg border border-slate-700 p-1.5 disabled:opacity-40"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-cyan-300">
                      {selected.presentation_slides[slideIdx]?.title}
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-200">
                      {selected.presentation_slides[slideIdx]?.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">Sunum slaytı bulunmuyor.</p>
                )}
              </div>
            )}

            {activeTab === "case" && (
              <div>
                {selected.case_study ? (
                  <div className="rounded-xl border border-amber-500/30 bg-slate-950/70 p-5">
                    <h3 className="text-base font-bold text-amber-300">
                      {selected.case_study.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-200">
                      {selected.case_study.scenario}
                    </p>
                    <p className="mt-3 text-sm font-semibold text-white">
                      Soru: {selected.case_study.question}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowCaseAnswer(!showCaseAnswer)}
                      className="mt-3 rounded-xl bg-amber-500/20 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/30"
                    >
                      {showCaseAnswer ? "Açıklamayı Gizle" : "Doğru Yaklaşımı Gör"}
                    </button>
                    {showCaseAnswer && (
                      <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                        {selected.case_study.explanation}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">Örnek olay bulunmuyor.</p>
                )}
              </div>
            )}

            {activeTab === "check" && (
              <div>
                {selected.interactive_check ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5">
                    <h3 className="text-base font-bold text-white">
                      {selected.interactive_check.question}
                    </h3>
                    <div className="mt-4 space-y-2.5">
                      {selected.interactive_check.options.map((opt, idx) => {
                        const isPicked = checkChoice === idx;
                        const isRight =
                          idx === selected.interactive_check!.correctIndex;
                        let cls =
                          "border-slate-800 bg-slate-900/70 text-slate-200 hover:border-cyan-500/50";
                        if (checkChoice !== null) {
                          if (isRight)
                            cls =
                              "border-emerald-500 bg-emerald-500/15 text-emerald-200";
                          else if (isPicked)
                            cls = "border-rose-500 bg-rose-500/15 text-rose-200";
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setCheckChoice(idx)}
                            className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {checkChoice !== null && (
                      <div className="mt-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs leading-relaxed text-cyan-100">
                        <strong>Açıklama:</strong>{" "}
                        {selected.interactive_check.explanation}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    Etkileşimli kontrol sorusu bulunmuyor.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Konu Kartları Grid */
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const badgeStyle =
              item.progress_status === "completed"
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : item.progress_status === "in_progress"
                ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                : "bg-slate-800 text-slate-400 border-slate-700";

            const badgeLabel =
              item.progress_status === "completed"
                ? "Tamamlandı"
                : item.progress_status === "in_progress"
                ? "Devam Ediyor"
                : "Başlanmadı";

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-cyan-500/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}
                    >
                      {badgeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock size={12} />~{item.estimated_minutes} dk
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {item.topic_summary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    {item.grade_level_name || "Tüm Seviyeler"}
                  </span>
                  <button
                    type="button"
                    onClick={() => openContent(item)}
                    className="rounded-xl bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
                  >
                    İçeriği Aç →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
