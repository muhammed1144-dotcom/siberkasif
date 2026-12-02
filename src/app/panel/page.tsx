"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Gamepad2,
  Lock,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { MeResponse } from "@/components/StudentShell";

export default function StudentDashboardPage() {
  const [data, setData] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
        Öğrenci panelin yükleniyor...
      </div>
    );
  }

  const { user, quota, level, badges, journey } = data;
  const contentPct =
    journey.totalContents > 0
      ? Math.round((journey.completedContents / journey.totalContents) * 100)
      : 0;

  const steps = [
    {
      num: 1,
      title: "Ön Test",
      desc: journey.preTestCompleted
        ? `Tamamlandı • Başlangıç Puanı: ${journey.preTestFirstScore}/100`
        : "Başlangıç bilgi düzeyini belirlemek için ilk adım.",
      href: "/panel/on-test",
      done: journey.preTestCompleted,
      locked: false,
      cta: journey.preTestCompleted ? "Sonuçları Gör" : "Ön Teste Başla",
      icon: ClipboardCheck,
    },
    {
      num: 2,
      title: "Eğitim İçerikleri",
      desc: journey.preTestCompleted
        ? `${journey.completedContents} / ${journey.totalContents} konu tamamlandı (%${contentPct})`
        : "Ön testi tamamladığında kilidi açılır.",
      href: "/panel/egitim",
      done: journey.completedContents >= Math.min(2, journey.totalContents) && journey.totalContents > 0,
      locked: !journey.preTestCompleted,
      cta: "Eğitimlere Git",
      icon: BookOpen,
    },
    {
      num: 3,
      title: "Oyunlar ve Görevler",
      desc: journey.preTestCompleted
        ? `${journey.gamesPlayed} oyun oynandı • Ortalama başarı: %${journey.avgGameAccuracy}`
        : "Ön testi tamamladıktan sonra etkinliklere katılabilirsin.",
      href: "/panel/oyunlar",
      done: journey.gamesPlayed >= 1,
      locked: !journey.preTestCompleted,
      cta: "Oyunlara Başla",
      icon: Gamepad2,
    },
    {
      num: 4,
      title: "Son Test ve Gelişim",
      desc: journey.postTestCompleted
        ? `Tamamlandı • Son Puan: ${journey.postTestLatestScore}/100`
        : journey.postTestUnlocked
        ? "Son testin kilidi açıldı! Gelişimini ölçebilirsin."
        : "Ön test + en az 2 eğitim + 1 oyun tamamlandığında açılır.",
      href: "/panel/son-test",
      done: journey.postTestCompleted,
      locked: !journey.postTestUnlocked,
      cta: journey.postTestCompleted ? "Gelişim Raporum" : "Son Teste Gir",
      icon: Trophy,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Karşılama & Seviye Bannerı */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles size={13} />
              {user.gradeLevelName || "Genel Seviye"} • Seviye {level.level} ({level.title})
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-white">
              Hoş geldin, <span className="text-cyan-400">{user.username}</span>!
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Siber güvenlik yolculuğundaki adımları sırayla tamamla, rozetleri topla
              ve gelişimini grafiklerle takip et.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-5 py-3.5">
            <Award size={28} className="text-amber-400" />
            <div>
              <div className="text-xs text-slate-400">Toplam Puan</div>
              <div className="text-xl font-extrabold text-white">
                {user.xpPoints} <span className="text-sm text-cyan-400">XP</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Günlük Kullanım Kotası Takip Kartı */}
      <div
        className={`rounded-2xl border p-5 ${
          quota.isExceeded
            ? "border-rose-500/40 bg-rose-500/10"
            : "border-slate-800 bg-slate-900/75"
        }`}
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                quota.isExceeded
                  ? "bg-rose-500/20 text-rose-400"
                  : "bg-amber-500/15 text-amber-400"
              }`}
            >
              <Flame size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Günlük Kullanım Hakkı ({quota.usageDate})
              </h2>
              <p className="text-xs text-slate-400">
                {quota.isExceeded
                  ? "Günlük etkinlik/test kullanım limitiniz doldu. Yeni haklarınız yarın otomatik tanımlanacaktır."
                  : `Bugün ${quota.used} etkinlik hakkı kullandın. Kalan hakkın: ${quota.remaining} / ${quota.limit}.`}
              </p>
            </div>
          </div>
          <div className="w-full sm:w-48">
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-slate-400">Kullanım</span>
              <span className="text-white">
                {quota.used} / {quota.limit}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${
                  quota.isExceeded ? "bg-rose-500" : "bg-cyan-400"
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((quota.used / Math.max(1, quota.limit)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Aşamalı Öğrenme Kartları */}
      <div>
        <h2 className="mb-3 text-base font-bold text-white">
          Öğrenme Aşamaların
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                  s.locked
                    ? "border-slate-800/70 bg-slate-900/40 opacity-75"
                    : s.done
                    ? "border-emerald-500/30 bg-slate-900/80"
                    : "border-cyan-500/30 bg-slate-900/90"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          s.locked
                            ? "bg-slate-800 text-slate-500"
                            : s.done
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-cyan-500/15 text-cyan-400"
                        }`}
                      >
                        {s.locked ? <Lock size={18} /> : <Icon size={20} />}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          Aşama {s.num}
                        </div>
                        <h3 className="text-base font-bold text-white">
                          {s.title}
                        </h3>
                      </div>
                    </div>
                    {s.done && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 size={13} />
                        Tamamlandı
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm text-slate-400">{s.desc}</p>
                </div>

                <div className="mt-5">
                  <Link
                    href={s.href}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      s.locked
                        ? "border border-slate-700 bg-slate-800/60 text-slate-400 hover:text-slate-200"
                        : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                    }`}
                  >
                    {s.cta}
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Kazanılan Rozetler */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Kazandığın Rozetler ({badges.length})
          </h2>
          <Link
            href="/panel/oyunlar"
            className="text-xs font-semibold text-cyan-400 hover:underline"
          >
            Yeni rozetler kazan →
          </Link>
        </div>

        {badges.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            Henüz rozet kazanmadın. Ön testi tamamlayarak{" "}
            <strong className="text-cyan-300">İlk Adım</strong> rozetini hemen
            kazanabilirsin!
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((b) => (
              <div
                key={b.code}
                className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                  <Award size={20} />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{b.name}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {b.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
