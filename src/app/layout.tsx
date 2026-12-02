import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiberKaşif — Tehditleri Keşfet, Güvenliği Öğren",
  description:
    "Öğrencilerin sınıf düzeylerine uygun içerikler, ön test - son test ölçümü ve oyunlaştırılmış etkinliklerle siber güvenlik farkındalığını geliştiren etkileşimli eğitim platformu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
