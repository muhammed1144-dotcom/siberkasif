"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Giriş başarısız.");
        setLoading(false);
        return;
      }
      if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/panel");
      }
      router.refresh();
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
      setLoading(false);
    }
  }

  function fillDemo(type: "student" | "admin") {
    if (type === "admin") {
      setIdentifier("admin@siberkasif.edu.tr");
      setPassword("Admin123!");
    } else {
      setIdentifier("kasif@siberkasif.edu.tr");
      setPassword("Ogrenci123!");
    }
    setError("");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center cyber-grid-bg px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <BrandLogo size="lg" subtitle />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-7 shadow-2xl shadow-slate-950/80">
          <h1 className="text-xl font-bold text-white">Platforma Giriş Yap</h1>
          <p className="mt-1 text-sm text-slate-400">
            E-posta adresin veya anonim kullanıcı adınla oturum açabilirsin.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                E-posta veya Kullanıcı Adı
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ornek@okul.edu.tr veya kasif_1234"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Parola
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          {/* Hızlı Test / Demo Hesapları */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <KeyRound size={14} className="text-cyan-400" />
              Hızlı İnceleme (Demo Hesaplar)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo("student")}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-left text-xs transition hover:bg-cyan-500/20"
              >
                <div className="font-semibold text-cyan-300">Öğrenci Demo</div>
                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                  kasif_demo (7. Sınıf)
                </div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin")}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-left text-xs transition hover:bg-emerald-500/20"
              >
                <div className="font-semibold text-emerald-300">Yönetici Demo</div>
                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                  admin (Tam Yetki)
                </div>
              </button>
            </div>
          </div>

          <div className="mt-5 text-center text-sm text-slate-400">
            Henüz hesabın yok mu?{" "}
            <Link href="/kayit" className="font-semibold text-cyan-400 hover:underline">
              Öğrenci Kaydı Oluştur
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={14} className="text-emerald-400" />
          Güvenli oturum yönetimi • Verileriniz şifrelenerek saklanır
        </div>
      </div>
    </div>
  );
}
