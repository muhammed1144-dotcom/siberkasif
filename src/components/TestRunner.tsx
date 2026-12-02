"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TestQuestion {
  id: number;
  topic_id: number | null;
  topic_title: string | null;
  question_text: string;
  options: string[];
}

interface TestAttempt {
  id: number;
  score: number;
  correct_count: number;
  wrong_count: number;
  total_questions: number;
  duration_seconds: number;
  completed_at: string;
}

interface SubmitResult {
  score: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  xpEarned: number;
  newlyEarnedBadges: string[];
  comparison?: { preScore: number; postScore: number; delta: number } | null;
  detailedAnswers: {
    questionId: number;
    questionText: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
    options: string[];
  }[];
}

export function TestRunner({ testType }: { testType: "pre" | "post" }) {
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [unlockInfo, setUnlockInfo] = useState<{
    unlocked: boolean;
    preDone: boolean;
    completedContents: number;
    requiredContents: number;
    gamesPlayed: number;
  } | null>(null);
  const [comparison, setComparison] = useState<{
    preScore: number | null;
    postScore: number | null;
    delta: number | null;
  } | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [takingTest, setTakingTest] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/tests/${testType}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Test yüklenemedi.");
      } else {
        setQuestions(data.questions || []);
        setAttempts(data.attempts || []);
        setUnlockInfo(data.unlockInfo || null);
        setComparison(data.comparison || null);
        if ((data.attempts || []).length === 0 && data.unlockInfo?.unlocked) {
          setTakingTest(true);
          setStartedAt(Date.now());
        }
      }
    } catch {
      setError("Sunucuya bağlanırken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testType]);

  async function handleSubmit() {
    if (Object.keys(answers).length < questions.length) {
      setError("Lütfen tüm soruları yanıtladıktan sonra testi tamamlayın.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAt) / 1000)
      );
      const res = await fetch(`/api/tests/${testType}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: questions.map((q) => ({
            questionId: q.id,
            selectedIndex: answers[q.id],
          })),
          durationSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Test gönderilemedi.");
      } else {
        setResult(data);
        setTakingTest(false);
        await loadData();
      }
    } catch {
      setError("Test gönderilirken bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  const title = testType === "pre" ? "Ön Test (Başlangıç Ölçümü)" : "Son Test ve Gelişim Analizi";
  const subtitle =
    testType === "pre"
      ? "Eğitim içeriklerine geçmeden önce siber güvenlik konusundaki mevcut bilgi düzeyini belirle."
      : "Eğitim ve oyunların ardından ulaştığın bilgi düzeyini ölç ve ön test puanınla karşılaştır.";

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        Test hazırlanıyor...
      </div>
    );
  }

  // Son test kilit ekranı
  if (testType === "post" && unlockInfo && !unlockInfo.unlocked) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/90 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <Lock size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{title}</h1>
            <p className="text-sm text-slate-400">
              Son teste geçmek için aşağıdaki adımları tamamlamalısın:
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <span className="text-sm text-slate-200">1. Ön Testi Tamamla</span>
            <span
              className={`text-xs font-bold ${
                unlockInfo.preDone ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {unlockInfo.preDone ? "✓ Tamamlandı" : "Bekliyor"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <span className="text-sm text-slate-200">
              2. En az {unlockInfo.requiredContents} Eğitim Konusunu Tamamla
            </span>
            <span
              className={`text-xs font-bold ${
                unlockInfo.completedContents >= unlockInfo.requiredContents
                  ? "text-emerald-400"
                  : "text-amber-400"
              }`}
            >
              {unlockInfo.completedContents} / {unlockInfo.requiredContents}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <span className="text-sm text-slate-200">
              3. En az 1 Oyunlaştırılmış Etkinlik Tamamla
            </span>
            <span
              className={`text-xs font-bold ${
                unlockInfo.gamesPlayed >= 1 ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {unlockInfo.gamesPlayed} / 1
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {!unlockInfo.preDone ? (
            <Link
              href="/panel/on-test"
              className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Ön Teste Git
            </Link>
          ) : (
            <>
              <Link
                href="/panel/egitim"
                className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950"
              >
                Eğitimlere Devam Et
              </Link>
              <Link
                href="/panel/oyunlar"
                className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Oyunlara Git
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const chartData =
    comparison && comparison.preScore !== null && comparison.postScore !== null
      ? [
          { name: "Ön Test", Puan: comparison.preScore },
          { name: "Son Test", Puan: comparison.postScore },
        ]
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        {!takingTest && questions.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setResult(null);
              setStartedAt(Date.now());
              setTakingTest(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            <RotateCcw size={15} />
            {attempts.length > 0 ? "Testi Tekrar Çöz" : "Teste Başla"}
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Ön Test vs Son Test Karşılaştırma Grafiği */}
      {testType === "post" && chartData && comparison && (
        <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/85 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-white">
                Ön Test — Son Test Gelişim Karşılaştırması
              </h2>
              <p className="text-xs text-slate-400">
                Eğitim süreci öncesindeki ve sonrasındaki başarı değişimin:
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-center">
                <div className="text-[11px] text-slate-400">Ön Test</div>
                <div className="text-lg font-bold text-cyan-400">
                  {comparison.preScore}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-center">
                <div className="text-[11px] text-slate-400">Son Test</div>
                <div className="text-lg font-bold text-emerald-400">
                  {comparison.postScore}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-center">
                <div className="text-[11px] text-emerald-200">Değişim</div>
                <div className="text-lg font-extrabold text-emerald-400">
                  {(comparison.delta ?? 0) >= 0 ? `+${comparison.delta}` : comparison.delta}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="Puan" fill="#06b6d4" radius={[8, 8, 0, 0]} barSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Yeni Tamamlanan Test Sonuç Ekranı */}
      {result && (
        <div className="rounded-2xl border border-cyan-500/40 bg-slate-900/90 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
                <Trophy size={26} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Test Tamamlandı! Puanın: {result.score} / 100
                </h2>
                <p className="text-sm text-slate-400">
                  {result.correctCount} Doğru • {result.wrongCount} Yanlış • +{result.xpEarned} XP kazandın
                </p>
              </div>
            </div>
            {testType === "pre" && (
              <Link
                href="/panel/egitim"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                Eğitim İçeriklerine Geç
                <ArrowRight size={16} />
              </Link>
            )}
          </div>

          <div className="mt-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-200">
              Soru Bazlı Değerlendirme
            </h3>
            {result.detailedAnswers.map((a, idx) => (
              <div
                key={a.questionId}
                className={`rounded-xl border p-4 ${
                  a.isCorrect
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-rose-500/30 bg-rose-500/5"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {a.isCorrect ? (
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
                  )}
                  <div className="text-sm">
                    <div className="font-semibold text-white">
                      {idx + 1}. {a.questionText}
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      Doğru Cevap:{" "}
                      <strong className="text-emerald-300">
                        {a.options[a.correctIndex]}
                      </strong>
                    </div>
                    {a.explanation && (
                      <p className="mt-1 text-xs text-slate-400">
                        {a.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Aktif Test Çözme Formu */}
      {takingTest && (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Soru {idx + 1} / {questions.length}
                </span>
                {q.topic_title && (
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                    {q.topic_title}
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-base font-semibold text-white">
                {q.question_text}
              </h3>
              <div className="mt-4 grid gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                        selected
                          ? "border-cyan-400 bg-cyan-500/15 text-white"
                          : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          selected
                            ? "bg-cyan-400 text-slate-950"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
            <span className="text-sm text-slate-400">
              Yanıtlanan:{" "}
              <strong className="text-white">
                {Object.keys(answers).length} / {questions.length}
              </strong>
            </span>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? "Değerlendiriliyor..." : "Testi Tamamla ve Değerlendir"}
            </button>
          </div>
        </div>
      )}

      {/* Geçmiş Denemeler Tablosu */}
      {attempts.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
          <h2 className="mb-3 text-base font-bold text-white">
            Önceki Test Kayıtların ({attempts.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4">Tarih</th>
                  <th className="py-2.5 pr-4">Puan</th>
                  <th className="py-2.5 pr-4">Doğru / Yanlış</th>
                  <th className="py-2.5">Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 text-xs">
                      {new Date(a.completed_at).toLocaleString("tr-TR")}
                    </td>
                    <td className="py-2.5 pr-4 font-bold text-cyan-400">
                      {a.score} / 100
                    </td>
                    <td className="py-2.5 pr-4 text-xs">
                      <span className="text-emerald-400">{a.correct_count} D</span> /{" "}
                      <span className="text-rose-400">{a.wrong_count} Y</span>
                    </td>
                    <td className="py-2.5 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        {a.duration_seconds} sn
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
