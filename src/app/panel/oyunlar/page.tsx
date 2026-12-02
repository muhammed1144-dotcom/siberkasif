"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Clock,
  Compass,
  Gamepad2,
  KeyRound,
  Lock,
  ShieldAlert,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";

type GameType = "quiz" | "threat_detect" | "password_strength" | "scenario" | "mission";

interface GameItem {
  id: number;
  game_type: GameType;
  topic_title: string | null;
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any;
  points: number;
}

interface GameSession {
  id: number;
  game_type: GameType;
  score: number;
  correct_count: number;
  wrong_count: number;
  accuracy_percent: number;
  duration_seconds: number;
  xp_earned: number;
  completed_at: string;
}

const GAME_META: Record<
  GameType,
  {
    name: string;
    desc: string;
    icon: React.ComponentType<{ size?: number }>;
    color: string;
  }
> = {
  quiz: {
    name: "Siber Güvenlik Bilgi Yarışması",
    desc: "Süreli veya süresiz çoktan seçmeli sorularla bilgini test et ve puan topla.",
    icon: Brain,
    color: "text-cyan-400 bg-cyan-500/15 border-cyan-500/30",
  },
  threat_detect: {
    name: "Tehdit Tespit Oyunu",
    desc: "E-posta, SMS ve web bağlantılarını incele; güvenli olanlarla tuzakları ayır.",
    icon: ShieldAlert,
    color: "text-rose-400 bg-rose-500/15 border-rose-500/30",
  },
  password_strength: {
    name: "Güçlü Parola Oyunu",
    desc: "Kurgusal parola örneklerini analiz et ve güçlü parola kurallarını öğren.",
    icon: KeyRound,
    color: "text-amber-400 bg-amber-500/15 border-amber-500/30",
  },
  scenario: {
    name: "Senaryo Tabanlı Karar Verme",
    desc: "Günlük dijital yaşamdan gerçekçi olaylarda en güvenli kararı ver.",
    icon: Compass,
    color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
  },
  mission: {
    name: "Dijital Güvenlik Görevleri",
    desc: "Konu bazlı görev listelerini tamamla, doğrulama sorularını çöz ve rozet kazan.",
    icon: Target,
    color: "text-violet-400 bg-violet-500/15 border-violet-500/30",
  },
};

export default function GamesPage() {
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [lockMessage, setLockMessage] = useState("");
  const [items, setItems] = useState<GameItem[]>([]);
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [activeGame, setActiveGame] = useState<GameType | null>(null);

  // Aktif oyun durumu
  const [timedMode, setTimedMode] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [lastWasCorrect, setLastWasCorrect] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [missionChecks, setMissionChecks] = useState<Record<number, boolean>>({});
  const [startedAt, setStartedAt] = useState(Date.now());
  const [finishedResult, setFinishedResult] = useState<{
    score: number;
    correct: number;
    wrong: number;
    accuracy: number;
    xpEarned: number;
  } | null>(null);
  const [error, setError] = useState("");

  async function loadGames() {
    setLoading(true);
    try {
      const res = await fetch("/api/games", { cache: "no-store" });
      const data = await res.json();
      if (data.locked) {
        setLocked(true);
        setLockMessage(data.message || "Önce Ön Testi tamamlamalısın.");
      } else {
        setLocked(false);
        setItems(data.items || []);
        setSessions(data.sessions || []);
      }
    } catch {
      setError("Oyun verileri yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGames();
  }, []);

  const currentItems = useMemo(
    () => (activeGame ? items.filter((i) => i.game_type === activeGame) : []),
    [items, activeGame]
  );

  // Bilgi yarışması süreli mod zamanlayıcısı
  useEffect(() => {
    if (!activeGame || activeGame !== "quiz" || !timedMode || finishedResult) return;
    if (timeLeft <= 0) {
      finishGame(score, correct, wrong);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame, timedMode, timeLeft, finishedResult]);

  function startGame(type: GameType, isTimed = false) {
    setActiveGame(type);
    setTimedMode(isTimed);
    setTimeLeft(60);
    setIdx(0);
    setScore(0);
    setCorrect(0);
    setWrong(0);
    setAnswered(false);
    setFeedbackText("");
    setMissionChecks({});
    setStartedAt(Date.now());
    setFinishedResult(null);
    setError("");
  }

  async function finishGame(finalScore: number, finalCorrect: number, finalWrong: number) {
    if (!activeGame) return;
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    try {
      const res = await fetch("/api/games/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: activeGame,
          score: finalScore,
          correctCount: finalCorrect,
          wrongCount: finalWrong,
          durationSeconds,
          details: { timedMode },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Oyun sonucu kaydedilemedi.");
      } else {
        setFinishedResult({
          score: finalScore,
          correct: finalCorrect,
          wrong: finalWrong,
          accuracy: data.accuracyPercent,
          xpEarned: data.xpEarned,
        });
        await loadGames();
      }
    } catch {
      setError("Sonuç kaydedilirken bağlantı hatası oluştu.");
    }
  }

  function recordStep(isRight: boolean, points: number, explanation: string) {
    if (answered) return;
    setAnswered(true);
    setLastWasCorrect(isRight);
    setFeedbackText(explanation);
    if (isRight) {
      setScore((s) => s + points);
      setCorrect((c) => c + 1);
    } else {
      setWrong((w) => w + 1);
    }
  }

  function goNext() {
    if (idx + 1 >= currentItems.length) {
      finishGame(score, correct, wrong);
    } else {
      setIdx((i) => i + 1);
      setAnswered(false);
      setFeedbackText("");
      setMissionChecks({});
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        Oyunlaştırılmış etkinlikler yükleniyor...
      </div>
    );
  }

  if (locked) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/90 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <Lock size={28} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-white">Oyunlar Henüz Kilitli</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{lockMessage}</p>
        <Link
          href="/panel/on-test"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950"
        >
          Ön Teste Git
        </Link>
      </div>
    );
  }

  const currentItem = currentItems[idx];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-white">
              Oyunlaştırılmış Öğrenme ve Etkinlikler
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              5 farklı siber güvenlik oyunuyla öğrendiklerini pekiştir, XP ve rozet kazan.
              Hiçbir oyunda gerçek parolan veya kişisel bilgin istenmez.
            </p>
          </div>
          {activeGame && (
            <button
              type="button"
              onClick={() => {
                setActiveGame(null);
                setFinishedResult(null);
              }}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              ← Oyun Listesine Dön
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Aktif Oyun Ekranı */}
      {activeGame ? (
        finishedResult ? (
          <div className="rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Trophy size={34} />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-white">
              Etkinlik Tamamlandı!
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {GAME_META[activeGame].name}
            </p>

            <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="text-xs text-slate-400">Puan</div>
                <div className="mt-1 text-2xl font-extrabold text-cyan-400">
                  {finishedResult.score}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="text-xs text-slate-400">Başarı</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-400">
                  %{finishedResult.accuracy}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="text-xs text-slate-400">Kazanılan XP</div>
                <div className="mt-1 text-2xl font-extrabold text-amber-400">
                  +{finishedResult.xpEarned}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => startGame(activeGame, timedMode)}
                className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400"
              >
                Tekrar Oyna
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveGame(null);
                  setFinishedResult(null);
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Diğer Oyunlara Geç
              </button>
            </div>
          </div>
        ) : currentItem ? (
          <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/95 p-6">
            {/* Üst İlerleme Çubuğu */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Gamepad2 size={18} className="text-cyan-400" />
                {GAME_META[activeGame].name}
              </div>
              <div className="flex items-center gap-3 text-xs">
                {timedMode && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 font-bold text-amber-300">
                    <Clock size={13} />
                    {timeLeft} sn
                  </span>
                )}
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300">
                  Adım {idx + 1} / {currentItems.length}
                </span>
                <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 font-bold text-cyan-300">
                  {score} Puan
                </span>
              </div>
            </div>

            {/* A. BİLGİ YARIŞMASI */}
            {activeGame === "quiz" && (
              <div className="mt-5">
                <h3 className="text-lg font-bold text-white">
                  {currentItem.payload.question}
                </h3>
                <div className="mt-4 grid gap-2.5">
                  {(currentItem.payload.options as string[]).map((opt, optIdx) => (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        recordStep(
                          optIdx === currentItem.payload.correctIndex,
                          currentItem.points,
                          currentItem.payload.explanation
                        )
                      }
                      className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                        answered && optIdx === currentItem.payload.correctIndex
                          ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                          : "border-slate-800 bg-slate-950/70 text-slate-200 hover:border-cyan-500/50 disabled:opacity-70"
                      }`}
                    >
                      <strong className="mr-2 text-cyan-400">
                        {String.fromCharCode(65 + optIdx)})
                      </strong>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* B. TEHDİT TESPİT OYUNU */}
            {activeGame === "threat_detect" && (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-slate-700 bg-slate-950 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-semibold text-cyan-300">
                      Kanal: {currentItem.payload.channel}
                    </span>
                    <span className="font-mono text-slate-300">
                      Gönderen: {currentItem.payload.sender}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-white">
                    “{currentItem.payload.content}”
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={answered}
                    onClick={() =>
                      recordStep(
                        currentItem.payload.isThreat === false,
                        currentItem.points,
                        currentItem.payload.explanation
                      )
                    }
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-3.5 text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-60"
                  >
                    ✓ Güvenli Görünüyor
                  </button>
                  <button
                    type="button"
                    disabled={answered}
                    onClick={() =>
                      recordStep(
                        currentItem.payload.isThreat === true,
                        currentItem.points,
                        currentItem.payload.explanation
                      )
                    }
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-60"
                  >
                    ⚠ Tehdit / Tuzak İçerir
                  </button>
                </div>
                {answered && currentItem.payload.redFlags?.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                    <strong>Tespit Edilen Risk İşaretleri:</strong>{" "}
                    {(currentItem.payload.redFlags as string[]).join(" • ")}
                  </div>
                )}
              </div>
            )}

            {/* C. GÜÇLÜ PAROLA OYUNU */}
            {activeGame === "password_strength" && (
              <div className="mt-5 space-y-4">
                <p className="text-xs text-slate-400">
                  Aşağıdaki <strong>kurgusal</strong> parola örneğinin güvenlik düzeyini
                  değerlendir (gerçek parolanı asla hiçbir yere yazma!):
                </p>
                <div className="rounded-xl border border-slate-700 bg-slate-950 p-6 text-center font-mono text-2xl font-bold tracking-wider text-cyan-300">
                  {currentItem.payload.samplePassword}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "weak", label: "Zayıf", style: "border-rose-500/40 bg-rose-500/10 text-rose-300" },
                    { id: "medium", label: "Orta", style: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
                    { id: "strong", label: "Güçlü", style: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        recordStep(
                          lvl.id === currentItem.payload.expectedLevel,
                          currentItem.points,
                          `${(currentItem.payload.reasons as string[]).join(". ")}. ${currentItem.payload.tip}`
                        )
                      }
                      className={`rounded-xl border py-3 text-sm font-bold transition hover:brightness-125 disabled:opacity-60 ${lvl.style}`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* D. SENARYO KARAR VERME */}
            {activeGame === "scenario" && (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-slate-700 bg-slate-950 p-5">
                  <div className="text-xs font-bold uppercase text-emerald-400">
                    {currentItem.title}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-white">
                    {currentItem.payload.situation}
                  </p>
                </div>
                <div className="space-y-2.5">
                  {(
                    currentItem.payload.choices as {
                      text: string;
                      isCorrect: boolean;
                      feedback: string;
                    }[]
                  ).map((ch, cIdx) => (
                    <button
                      key={cIdx}
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        recordStep(ch.isCorrect, currentItem.points, ch.feedback)
                      }
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition ${
                        answered && ch.isCorrect
                          ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                          : "border-slate-800 bg-slate-950/70 text-slate-200 hover:border-cyan-500/50 disabled:opacity-70"
                      }`}
                    >
                      {ch.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* E. DİJİTAL GÜVENLİK GÖREVLERİ */}
            {activeGame === "mission" && (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-violet-500/30 bg-slate-950 p-5">
                  <div className="text-sm font-bold text-violet-300">
                    {currentItem.title}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {currentItem.payload.description}
                  </p>
                  <div className="mt-4 space-y-2">
                    {(currentItem.payload.checklist as string[]).map((step, sIdx) => (
                      <label
                        key={sIdx}
                        className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={!!missionChecks[sIdx]}
                          onChange={(e) =>
                            setMissionChecks((prev) => ({
                              ...prev,
                              [sIdx]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 accent-cyan-400"
                        />
                        <span>{step}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-white">
                    Görev Doğrulama: {currentItem.payload.verificationQuestion}
                  </div>
                  <div className="mt-3 space-y-2">
                    {(currentItem.payload.options as string[]).map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={answered}
                        onClick={() =>
                          recordStep(
                            oIdx === currentItem.payload.correctIndex,
                            currentItem.points,
                            oIdx === currentItem.payload.correctIndex
                              ? "Görev doğrulandı! Harika bir dijital güvenlik alışkanlığı kazandın."
                              : `Doğru yaklaşım: "${currentItem.payload.options[currentItem.payload.correctIndex]}" olmalıydı.`
                          )
                        }
                        className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-left text-sm text-slate-200 hover:border-violet-400 disabled:opacity-60"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Geri Bildirim & Sonraki Adım */}
            {answered && (
              <div
                className={`mt-5 flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                  lastWasCorrect
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
                    : "border-rose-500/40 bg-rose-500/10 text-rose-100"
                }`}
              >
                <div className="flex items-start gap-2.5 text-xs leading-relaxed">
                  {lastWasCorrect ? (
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
                  )}
                  <div>
                    <strong className="block text-sm">
                      {lastWasCorrect ? "Doğru Cevap!" : "Dikkat!"}
                    </strong>
                    {feedbackText}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={goNext}
                  className="shrink-0 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-slate-200"
                >
                  {idx + 1 >= currentItems.length ? "Sonucu Kaydet" : "Sonraki →"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center text-sm text-slate-400">
            Bu oyun türü için henüz etkinlik içeriği tanımlanmamış.
          </div>
        )
      ) : (
        /* 5 Oyun Türü Kartları */
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(GAME_META) as GameType[]).map((type) => {
            const meta = GAME_META[type];
            const Icon = meta.icon;
            const count = items.filter((i) => i.game_type === type).length;

            return (
              <div
                key={type}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-cyan-500/40"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${meta.color}`}
                    >
                      <Icon size={22} />
                    </div>
                    <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
                      {count} Soru/Görev
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">
                    {meta.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {meta.desc}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {type === "quiz" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => startGame("quiz", false)}
                        className="flex-1 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                      >
                        Süresiz Oyna
                      </button>
                      <button
                        type="button"
                        onClick={() => startGame("quiz", true)}
                        className="flex-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                      >
                        ⏱ 60 sn Süreli
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startGame(type, false)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
                    >
                      <Sparkles size={14} />
                      Etkinliğe Başla
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Geçmiş Oyun Performans Tablosu */}
      {sessions.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
          <h2 className="mb-3 text-base font-bold text-white">
            Tamamladığın Oyun ve Etkinlikler ({sessions.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4">Tarih</th>
                  <th className="py-2.5 pr-4">Etkinlik</th>
                  <th className="py-2.5 pr-4">Puan</th>
                  <th className="py-2.5 pr-4">Başarı</th>
                  <th className="py-2.5">Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 text-xs">
                      {new Date(s.completed_at).toLocaleString("tr-TR")}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-white">
                      {GAME_META[s.game_type]?.name || s.game_type}
                    </td>
                    <td className="py-2.5 pr-4 font-bold text-cyan-400">
                      {s.score} (+{s.xp_earned} XP)
                    </td>
                    <td className="py-2.5 pr-4 text-xs">
                      <span className="font-semibold text-emerald-400">
                        %{s.accuracy_percent}
                      </span>{" "}
                      ({s.correct_count}D / {s.wrong_count}Y)
                    </td>
                    <td className="py-2.5 text-xs text-slate-400">
                      {s.duration_seconds} sn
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
