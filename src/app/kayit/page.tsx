"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Lock,
  Mail,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

interface GradeLevel {
  id: number;
  name: string;
  code: string;
  description: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [grades, setGrades] = useState<GradeLevel[]>([]);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [gradeLevelId, setGradeLevelId] = useState<string>("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/grades")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.grades) && d.grades.length > 0) {
          setGrades(d.grades);
          setGradeLevelId(String(d.grades[0].id));
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== passwordConfirm) {
      setError("Parolalar eşleşmiyor.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          username: username.trim(),
          password,
          gradeLevelId: Number(gradeLevelId),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kayıt işlemi tamamlanamadı.");
        setLoading(false);
        return;
      }
      router.push("/panel");
      router.refresh();
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
      setLoading(false);
    }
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
          <h1 className="text-xl font-bold text-white">Öğrenci Kaydı Oluştur</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sınıf seviyeni seç ve siber güvenlik yolculuğuna başla.
          </p>

          {/* Gizlilik Bildirimi */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-200">
            <ShieldAlert size={16} className="mt-0.5 shrink-0 text-emerald-400" />
            <span>
              <strong>Gizlilik İlkesi:</strong> Ad, soyad veya T.C. kimlik gibi
              kişisel kimlik bilgileri istenmez. Anonim bir kullanıcı adı
              belirleyebilir veya boş bırakarak sistemin otomatik kod üretmesini
              sağlayabilirsin.
            </span>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@okul.edu.tr"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Anonim Kullanıcı Adı{" "}
                <span className="font-normal normal-case text-slate-500">
                  (İsteğe bağlı)
                </span>
              </label>
              <div className="relative">
                <UserCheck
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Örn: siber_kartal_07 (boşsa otomatik üretilir)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Sınıf Seviyesi
              </label>
              <div className="relative">
                <GraduationCap
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <select
                  required
                  value={gradeLevelId}
                  onChange={(e) => setGradeLevelId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 text-sm text-white outline-none transition focus:border-cyan-500"
                >
                  {grades.length === 0 && <option value="">Yükleniyor...</option>}
                  {grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Parola Tekrar
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    placeholder="Tekrar girin"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? "Hesap oluşturuluyor..." : "Kayıt Ol ve Başla"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-400">
            Zaten hesabın var mı?{" "}
            <Link href="/giris" className="font-semibold text-cyan-400 hover:underline">
              Giriş Yap
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
