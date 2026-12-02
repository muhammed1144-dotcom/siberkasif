# SiberKaşif — Tehditleri Keşfet, Güvenliği Öğren

**SiberKaşif**, 5. sınıftan liseye kadar öğrencilerin sınıf seviyelerine ve gelişim özelliklerine uygun içeriklerle siber güvenlik farkındalıklarını geliştirmek amacıyla tasarlanmış **etkileşimli, oyunlaştırma temelli ve ölçülebilir** bir web eğitim platformudur.

## Eğitsel Hedef ve Özgün Değer

> **Hangi öğrenme çıktısını hedefliyor?**  
> Öğrencilerin dijital ortamlardaki tehditleri (kimlik avı, zararlı yazılım, sosyal mühendislik, siber zorbalık vb.) tanıması, kişisel verilerini koruması, güvenli internet alışkanlıkları kazanması ve bu kazanımın **Ön Test → Eğitim → Oyunlaştırma → Son Test** döngüsüyle ölçülebilir biçimde takip edilmesi.

Platform beş temel unsur üzerine kuruludur:
1. **Seviyeye Dayalı Öğrenme:** Sınıf seviyelerine (5. Sınıf, 6. Sınıf, 7. Sınıf, 8. Sınıf, Lise vb.) göre içerik, test ve görev ilişkilendirmesi.
2. **Ölçülebilir Öğrenme Kazanımları:** Ön test tamamlanmadan eğitim aşamasına geçilmez; son test sonrasında ön–son test puan değişimi grafiklerle gösterilir.
3. **Çoklu Öğrenme Materyalleri:** 10 temel siber güvenlik konusunda açıklayıcı metin, eğitici video, özet infografik kartı, sunum slaytları, günlük yaşam örnek olayı ve etkileşimli kontrol sorusu.
4. **Oyunlaştırılmış Öğrenme:** 5 farklı oyun türü (*Bilgi Yarışması*, *Tehdit Tespit Oyunu*, *Güçlü Parola Oyunu*, *Senaryo Karar Verme*, *Dijital Güvenlik Görevleri*), XP, seviye ve 7 başarı rozeti.
5. **Veri Temelli Yönetici Raporlama Paneli:** Gerçek öğrenci kayıtlarından üretilen istatistikler, sınıf/öğrenci filtreleri, grafikler ve **CSV dışa aktarma**.

---

## Temel Özellikler ve Teslim Ölçütleri

- **Güvenli Kullanıcı Yönetimi ve Gizlilik (KVKK Uyumlu):**
  - E-posta ve parola ile kayıt ve giriş (`bcryptjs` ile tuzlanmış parola özetleme).
  - Öğrencilerden ad, soyad veya kimlik numarası gibi gereksiz kişisel bilgiler istenmez; anonim kullanıcı adı veya otomatik üretilen kod (`kasif_XXXX`) kullanılır.
  - HTTP-only imzalı JWT oturum çerezleri (`jose`) ve hem ara katmanda (`middleware.ts`) hem tüm API rotalarında sunucu tarafı rol kontrolü (`student` / `admin`).
- **Kullanıcı Başı Zaman-Tabanlı Günlük Kullanım Kotası:**
  - Her öğrencinin günlük etkinlik/test kullanım limiti vardır (varsayılan: **20 hak/gün**, İstanbul saatine göre her gece yenilenir).
  - Öğrenci panelinde kalan kullanım hakkı canlı takip edilir; limit dolduğunda HTTP `429` ile bilgilendirme yapılır.
  - Yönetici panelinden öğrenci bazlı limit güncellenebilir veya günlük kullanım sıfırlanabilir.
- **PostgreSQL (Neon / Vercel Postgres) Entegrasyonu:**
  - `DATABASE_URL` (veya `POSTGRES_URL`) tanımlı olduğunda doğrudan **Neon / Vercel Postgres** veritabanına bağlanır, tabloları ve başlangıç verilerini otomatik olarak oluşturur.
  - Yerel geliştirmede `DATABASE_URL` tanımlı değilse yerleşik PostgreSQL (`PGlite`) ile sıfır kurulumla çalışır.
- **Anahtar Güvenliği:**
  - Kodda ve depoda hiçbir gizli anahtar veya veritabanı parolası bulunmaz; tüm hassas yapılandırmalar `.env` / Vercel Environment Variables üzerinden sunucu tarafında okunur.

---

## Demo Hesapları

Uygulama ilk çalıştığında aşağıdaki örnek hesaplar otomatik oluşturulur:

| Rol | E-posta | Kullanıcı Adı | Parola |
| --- | --- | --- | --- |
| **Yönetici (Admin)** | `admin@siberkasif.edu.tr` | `admin` | `Admin123!` |
| **Öğrenci (7. Sınıf)** | `kasif@siberkasif.edu.tr` | `kasif_demo` | `Ogrenci123!` |

*(Yeni öğrenciler `/kayit` sayfasından kendi sınıf seviyelerini seçerek kayıt olabilir.)*

---

## Kurulum ve Yerel Çalıştırma

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın
`.env.example` dosyasını kopyalayarak `.env.local` oluşturun:
```env
DATABASE_URL="postgresql://kullanici:sifre@ep-ornek.eu-central-1.aws.neon.tech/neondb?sslmode=require"
AUTH_SECRET="en-az-32-karakterlik-guclu-gizli-anahtar"
DAILY_USAGE_LIMIT="20"
```
*(Yerel denemede `DATABASE_URL` boş bırakılırsa yerleşik PostgreSQL motoru `.local-pgdata` dizininde otomatik çalışır.)*

### 3. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Tarayıcıda `http://localhost:3000` adresini açın.

---

## Vercel + Neon Postgres Yayınlama Adımları

1. Bu depoyu GitHub hesabınıza yükleyin (`git push`).
2. [Vercel](https://vercel.com) panelinden **Add New Project** diyerek GitHub deposunu seçin.
3. Vercel projesinde **Storage → Create Database → Neon Postgres** adımıyla Postgres veritabanını bağlayın (`DATABASE_URL` otomatik tanımlanır).
4. **Settings → Environment Variables** bölümüne `AUTH_SECRET` (en az 32 karakter rastgele değer) ve isteğe bağlı `DAILY_USAGE_LIMIT=20` ekleyin.
5. **Deploy** butonuna tıklayın. İlk istekte tüm PostgreSQL tabloları ve başlangıç içerikleri otomatik olarak oluşturulacaktır.

---

## Teknoloji Yığını

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Arayüz:** Tailwind CSS v4, Lucide Icons, Recharts
- **Veritabanı:** PostgreSQL (`pg` / Neon Postgres, yerel geliştirmede `@electric-sql/pglite`)
- **Kimlik Doğrulama & Doğrulama:** `jose` (JWT), `bcryptjs`, `zod`
