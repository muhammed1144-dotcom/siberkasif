import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Gamepad2,
  Lock,
  Shield,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  const dashboardHref = user?.role === "admin" ? "/admin" : "/panel";

  return (
    <div className="min-h-screen cyber-grid-bg text-slate-100">
      {/* Üst Gezinme Çubuğu */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/">
            <BrandLogo subtitle />
          </Link>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
              >
                Panele Git
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  href="/giris"
                  className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-white"
                >
                  Giriş Yap
                </Link>
                <Link
                  href="/kayit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
                >
                  Kayıt Ol
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Kahraman Bölümü */}
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300">
              <Sparkles size={14} />
              Oyunlaştırma Temelli Siber Güvenlik Eğitim Platformu
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.15]">
              Tehditleri Keşfet,{" "}
              <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                Güvenliği Öğren
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              <strong>SiberKaşif</strong>; 5. sınıftan liseye kadar öğrencilerin sınıf
              seviyelerine uygun içeriklerle dijital tehditleri tanımasını, kişisel
              verilerini korumasını ve ön test–son test ölçümüyle gerçek öğrenme
              gelişimini takip etmesini sağlayan bütünleşik eğitim platformudur.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href={user ? dashboardHref : "/kayit"}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/20 transition hover:brightness-110"
              >
                {user ? "Öğrenmeye Devam Et" : "Ücretsiz Öğrenci Kaydı"}
                <ArrowRight size={18} />
              </Link>
              <Link
                href="/giris"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/50 hover:bg-slate-800"
              >
                <Lock size={16} className="text-cyan-400" />
                Yönetici / Öğrenci Girişi
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-800 pt-6">
              <div>
                <div className="text-2xl font-bold text-cyan-400">10</div>
                <div className="text-xs text-slate-400">Temel Güvenlik Konusu</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-400">5</div>
                <div className="text-xs text-slate-400">Etkileşimli Oyun Türü</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-400">%100</div>
                <div className="text-xs text-slate-400">Ölçülebilir Gelişim</div>
              </div>
            </div>
          </div>

          {/* Sağ Bilgi Kartı: 4 Aşamalı Öğrenme Yolculuğu */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl shadow-slate-950/60">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-400">
                  4 Aşamalı Öğrenme Yolculuğu
                </h2>
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  KVKK Uyumlu • Anonim
                </span>
              </div>
              <div className="space-y-3.5">
                {[
                  {
                    step: "01",
                    title: "Ön Test ile Başlangıç Ölçümü",
                    desc: "Mevcut siber güvenlik farkındalık düzeyini belirle.",
                    icon: ClipboardCheck,
                    color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
                  },
                  {
                    step: "02",
                    title: "Çoklu Materyal Eğitim İçerikleri",
                    desc: "Video, sunum, infografik, örnek olay ve mini kontrol soruları.",
                    icon: BookOpen,
                    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
                  },
                  {
                    step: "03",
                    title: "Oyunlaştırılmış Uygulama ve Görevler",
                    desc: "Bilgi yarışması, tehdit tespiti, parola oyunu ve senaryolarla XP & rozet kazan.",
                    icon: Gamepad2,
                    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
                  },
                  {
                    step: "04",
                    title: "Son Test ve Gelişim Analizi",
                    desc: "Ön test ve son test puanlarını grafiklerle karşılaştır.",
                    icon: BarChart3,
                    color: "text-violet-400 bg-violet-500/10 border-violet-500/20",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-3.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${item.color}`}
                      >
                        <Icon size={20} />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          <span className="mr-1.5 font-mono text-xs text-slate-500">
                            {item.step}
                          </span>
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Eğitsel Hedef ve Özgün Değer */}
        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Shield,
              title: "Sınıf Seviyesine Uygun Öğrenme",
              desc: "Öğrenciler yalnızca kendi sınıf seviyelerine uygun içerik, test ve görevlerle güvenli biçimde ilerler.",
            },
            {
              icon: Award,
              title: "Rozetler, Seviyeler ve Günlük Kota",
              desc: "Oyunlaştırma motivasyonu artırırken günlük kullanım kotası dengeli ekran alışkanlığını destekler.",
            },
            {
              icon: CheckCircle2,
              title: "Öğretmen & Yönetici Analiz Paneli",
              desc: "Gerçek öğrenci işlem kayıtlarından ön-son test gelişimi, konu bazlı başarı ve CSV dışa aktarımı.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-cyan-500/40"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-bold text-white">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-950/70 py-6 text-center text-xs text-slate-500">
        SiberKaşif © {new Date().getFullYear()} — Öğrenciler için güvenli, anonim ve
        ölçülebilir siber güvenlik eğitim platformu.
      </footer>
    </div>
  );
}
