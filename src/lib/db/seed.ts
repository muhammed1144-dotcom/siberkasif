import bcrypt from "bcryptjs";
import type { DbClient } from "./index";

export async function seedDatabase(db: DbClient): Promise<void> {
  // 1. Sınıf Seviyeleri
  const existingGrades = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM grade_levels`
  );
  if (Number(existingGrades.rows[0]?.count ?? 0) === 0) {
    const grades = [
      ["5. Sınıf", "5", "Temel dijital güvenlik ve internet farkındalığı düzeyi", 1],
      ["6. Sınıf", "6", "Parola güvenliği, kişisel veri ve dijital ayak izi düzeyi", 2],
      ["7. Sınıf", "7", "Kimlik avı, zararlı yazılım ve sosyal medya güvenliği düzeyi", 3],
      ["8. Sınıf", "8", "Sosyal mühendislik, çevrim içi mahremiyet ve etik düzeyi", 4],
      ["Lise", "lise", "İleri düzey siber tehdit analizi ve dijital savunma düzeyi", 5],
    ];
    for (const [name, code, description, sort_order] of grades) {
      await db.query(
        `INSERT INTO grade_levels (name, code, description, sort_order)
         VALUES ($1, $2, $3, $4) ON CONFLICT (code) DO NOTHING`,
        [name, code, description, sort_order]
      );
    }
  }

  // 2. Varsayılan Kullanıcılar (Yönetici ve Demo Öğrenci)
  const grade7 = await db.query<{ id: number }>(
    `SELECT id FROM grade_levels WHERE code = '7' LIMIT 1`
  );
  const grade7Id = grade7.rows[0]?.id ?? null;

  const existingAdmin = await db.query<{ id: number }>(
    `SELECT id FROM users WHERE email = 'admin@siberkasif.edu.tr' LIMIT 1`
  );
  if (existingAdmin.rows.length === 0) {
    const adminHash = await bcrypt.hash("Admin123!", 10);
    await db.query(
      `INSERT INTO users (email, username, password_hash, role, grade_level_id, allow_all_grades, daily_limit)
       VALUES ($1, $2, $3, 'admin', NULL, TRUE, 1000)
       ON CONFLICT (email) DO NOTHING`,
      ["admin@siberkasif.edu.tr", "admin", adminHash]
    );
  }

  const existingStudent = await db.query<{ id: number }>(
    `SELECT id FROM users WHERE email = 'kasif@siberkasif.edu.tr' LIMIT 1`
  );
  if (existingStudent.rows.length === 0) {
    const studentHash = await bcrypt.hash("Ogrenci123!", 10);
    await db.query(
      `INSERT INTO users (email, username, password_hash, role, grade_level_id, allow_all_grades, daily_limit)
       VALUES ($1, $2, $3, 'student', $4, FALSE, 20)
       ON CONFLICT (email) DO NOTHING`,
      ["kasif@siberkasif.edu.tr", "kasif_demo", studentHash, grade7Id]
    );
  }

  // 3. Rozetler
  const existingBadges = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM badges`
  );
  if (Number(existingBadges.rows[0]?.count ?? 0) === 0) {
    const badges = [
      ["first_step", "İlk Adım", "Ön testi tamamlayarak siber keşif yolculuğuna başladın.", "compass", "cyan"],
      ["knowledge_seeker", "Bilgi Kaşifi", "En az 3 eğitim konusunu başarıyla tamamladın.", "book", "emerald"],
      ["master_scholar", "Siber Bilge", "Sınıf seviyendeki tüm eğitim konularını tamamladın.", "graduation", "indigo"],
      ["threat_hunter", "Tehdit Avcısı", "Tehdit Tespit Oyununda %80 ve üzeri başarı elde ettin.", "shield-alert", "rose"],
      ["password_guardian", "Parola Muhafızı", "Güçlü Parola Oyununu başarıyla tamamladın.", "key", "amber"],
      ["mission_hero", "Görev Kahramanı", "Dijital Güvenlik Görevlerini tamamlayarak puan kazandın.", "target", "violet"],
      ["cyber_graduate", "SiberKaşif Mezunu", "Son testi tamamlayarak öğrenme gelişimini ölçtün.", "trophy", "emerald"],
    ];
    for (const [code, name, description, icon, color] of badges) {
      await db.query(
        `INSERT INTO badges (code, name, description, icon, color)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (code) DO NOTHING`,
        [code, name, description, icon, color]
      );
    }
  }

  // 4. 10 Temel Siber Güvenlik Eğitim Konusu
  const existingTopics = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM topics`
  );
  if (Number(existingTopics.rows[0]?.count ?? 0) === 0) {
    const topicsData = [
      {
        slug: "guvenli-internet-kullanimi",
        title: "Güvenli İnternet Kullanımı",
        summary: "HTTPS bağlantıları, güvenli web sitelerini tanıma ve dijital ortamda bilinçli gezinme.",
        icon: "globe",
        contentText:
          "İnternet, bilgiye erişmek ve iletişim kurmak için harika bir araçtır; ancak her web sitesi güvenli değildir. Ziyaret ettiğiniz sitelerin adres çubuğunda 'https://' ile başladığından ve alan adının doğru yazıldığından emin olun. Ortak (halka açık) Wi-Fi ağlarında hassas hesaplarınıza giriş yapmaktan kaçının, tarayıcınızı ve işletim sisteminizi güncel tutun.",
        videoUrl: "https://www.youtube.com/embed/inWWhr5tnEA",
        infographicCaption: "Güvenli Web Gezinme Kontrol Listesi: HTTPS + Doğru Alan Adı + Güncel Tarayıcı",
        slides: [
          { title: "HTTPS Nedir?", bullets: ["Verilerinizi tarayıcı ile sunucu arasında şifreler.", "Adres çubuğunda kilit simgesi ile gösterilir.", "Ancak sahte siteler de HTTPS kullanabilir; alan adını mutlaka kontrol edin."] },
          { title: "Halka Açık Wi-Fi Riskleri", bullets: ["Kafe veya AVM ağları başkaları tarafından dinlenebilir.", "Bu ağlarda banka veya okul şifresi girmeyin.", "Mümkünse mobil veri veya güvenli ağ kullanın."] },
          { title: "Güncelleme Neden Önemli?", bullets: ["Yazılım güncellemeleri güvenlik açıklarını kapatır.", "Otomatik güncellemeleri açık tutun."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Ücretsiz Oyun İndirme Sitesi",
          scenario: "Kerem, popüler bir oyunun 'ücretsiz tam sürümünü' sunduğunu iddia eden bir siteye girdi. Site, indirme başlamadan önce tarayıcı eklentisi kurmasını istedi.",
          question: "Kerem bu durumda ne yapmalıdır?",
          explanation: "Resmi olmayan sitelerden program veya eklenti indirmek zararlı yazılım bulaşmasının en yaygın yoludur. Sayfayı kapatıp yalnızca resmi mağazaları kullanmalıdır.",
        },
        interactiveCheck: {
          question: "Bir web sitesinin güvenli olup olmadığını kontrol ederken aşağıdakilerden hangisi tek başına YETERLİ değildir?",
          options: [
            "Sadece adres çubuğunda HTTPS yazmasına bakmak",
            "Alan adının resmi kurumla birebir eşleştiğini doğrulamak",
            "Güncel bir tarayıcı kullanmak",
            "Şüpheli dosya indirmelerini reddetmek",
          ],
          correctIndex: 0,
          explanation: "Sahte (oltalama) siteler de ücretsiz SSL sertifikası alarak HTTPS kullanabilir. Alan adını dikkatle okumak şarttır.",
        },
      },
      {
        slug: "guclu-parola-guvenligi",
        title: "Güçlü Parola Oluşturma ve Parola Güvenliği",
        summary: "Tahmin edilmesi zor parolalar oluşturma, iki aşamalı doğrulama (2FA) ve parola hijyeni.",
        icon: "key-round",
        contentText:
          "Parolalar dijital kimliğinizin anahtarıdır. Doğum tarihi, '123456', 'qwerty' veya adınız gibi tahmin edilebilir parolalar saniyeler içinde kırılabilir. Güçlü bir parola en az 12 karakterden oluşmalı; büyük harf, küçük harf, rakam ve özel sembol (!, #, ?, *) içermelidir. Her hesap için farklı parola kullanmalı ve mümkün olan her platformda İki Aşamalı Doğrulama (2FA) özelliğini etkinleştirmelisiniz.",
        videoUrl: "https://www.youtube.com/embed/aEmF3Iylvr4",
        infographicCaption: "12+ Karakter + Karma Sembol + Benzersiz Kullanım + 2FA = Güçlü Hesap",
        slides: [
          { title: "Zayıf Parolalar Neden Riskli?", bullets: ["Saldırganlar otomatik sözlük saldırıları kullanır.", "8 karakterden kısa parolalar dakikalar içinde çözülebilir."] },
          { title: "Parola Cümlesi Tekniği", bullets: ["Akılda kalıcı ama tahmin edilemez cümleler kurun.", "Örnek (kullanmayın, sadece teknik): 'MaviKedi!7Yildiz#Sayar'"] },
          { title: "İki Aşamalı Doğrulama (2FA)", bullets: ["Parolanız çalınsa bile ikinci doğrulama kodu hesabınızı korur.", "SMS yerine doğrulama uygulaması kullanmak daha güvenlidir."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Aynı Parolayı Her Yerde Kullanmak",
          scenario: "Bir öğrenci hem oyun forumunda hem de e-posta hesabında aynı parolayı kullanıyordu. Oyun forumunun veritabanı sızdırıldığında e-posta hesabı da ele geçirildi.",
          question: "Bu olaydan çıkarılacak en önemli ders nedir?",
          explanation: "Her platform için benzersiz parola kullanmak, bir sitedeki veri ihlalinin diğer hesaplarınızı etkilemesini engeller.",
        },
        interactiveCheck: {
          question: "Aşağıdaki örnek parolalardan hangisi güvenlik ilkelerine EN uygundur?",
          options: ["Ahmet2012", "1234567890", "Bulut!94#Kaya2026", "sifre1234"],
          correctIndex: 2,
          explanation: "Uzunluk (16 karakter), büyük/küçük harf, rakam ve özel karakter kombinasyonu sayesinde çok daha güçlüdür.",
        },
      },
      {
        slug: "kisisel-verilerin-korunmasi",
        title: "Kişisel Verilerin Korunması",
        summary: "Kişisel veri nedir, KVKK bilinci ve dijital formlarda veri paylaşım sınırları.",
        icon: "lock",
        contentText:
          "Ad-soyad, T.C. kimlik numarası, ev adresi, telefon numarası, okul adı, fotoğraf ve konum bilgisi kişisel veridir. İnternetteki yarışmalar, anketler veya ücretsiz uygulama kayıtları sırasında sizden gereksiz kişisel bilgi istendiğinde bunu paylaşmayın. Yalnızca güvenilir ve zorunlu durumlarda, ebeveyn veya öğretmen rehberliğinde bilgi paylaşın.",
        videoUrl: "https://www.youtube.com/embed/y5H0R2s3u0A",
        infographicCaption: "Veri Minimizasyonu: Sadece Gerekli Bilgiyi, Sadece Güvenilir Yerde Paylaş",
        slides: [
          { title: "Kişisel Veri Neleri Kapsar?", bullets: ["Kimlik bilgileri, adres, telefon, e-posta.", "Fotoğraflar, ses kayıtları ve konum geçmişi."] },
          { title: "Neden Korumalıyız?", bullets: ["Kimlik hırsızlığı ve dolandırıcılıkta kullanılabilir.", "İnternete yüklenen veri kontrolünüzden çıkabilir."] },
          { title: "Altın Kural: Anonimlik", bullets: ["Oyun ve forumlarda gerçek adınız yerine takma ad (rumuz) kullanın.", "Konum paylaşımını kapalı tutun."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Sosyal Medyada Okul Kartı Fotoğrafı",
          scenario: "Bir öğrenci yeni öğrenci kimlik kartının fotoğrafını heyecanla herkese açık profilinde paylaştı.",
          question: "Bu paylaşımda hangi riskler vardır?",
          explanation: "Kart üzerindeki okul adı, sınıf, numara ve fotoğraf kötü niyetli kişiler tarafından kimlik taklidi veya fiziksel takip için kullanılabilir.",
        },
        interactiveCheck: {
          question: "Çevrim içi bir oyuna kayıt olurken aşağıdakilerden hangisini paylaşmak GÜVENLİDİR?",
          options: ["Ev adresiniz", "Telefon numaranız", "Gerçek adınızı içermeyen bir takma ad", "Okulunuzun tam adı ve sınıfınız"],
          correctIndex: 2,
          explanation: "Takma ad (rumuz) kullanmak gerçek kimliğinizi korur ve kişisel veri sızıntısını önler.",
        },
      },
      {
        slug: "kimlik-avi-phishing",
        title: "Kimlik Avı (Phishing) Saldırıları",
        summary: "Sahte e-posta, SMS ve bağlantıları tanıma; aciliyet tuzaklarına düşmeme.",
        icon: "fish",
        contentText:
          "Kimlik avı (Phishing), saldırganların kendilerini banka, okul, kargo firması veya popüler bir oyun şirketi gibi tanıtarak parolanızı veya bilgilerinizi çalmaya çalışmasıdır. Genellikle 'Hesabınız 24 saat içinde kapatılacak!', 'Tebrikler ödül kazandınız!' gibi panik veya heyecan uyandıran ifadeler içerirler. Gönderen adresini inceleyin, bağlantılara tıklamadan önce üzerine gelerek gerçek hedefi kontrol edin.",
        videoUrl: "https://www.youtube.com/embed/XBkzBrXlle0",
        infographicCaption: "Phishing İpuçları: Aciliyet Dili + Yazım Hataları + Sahte Alan Adı",
        slides: [
          { title: "Kimlik Avı Nasıl Çalışır?", bullets: ["Güvenilir bir kurumun logosu ve dili taklit edilir.", "Sahte giriş sayfasına yönlendiren bağlantı gönderilir."] },
          { title: "Kırmızı Bayraklar", bullets: ["'Hemen tıkla yoksa hesabın silinir!' gibi tehditler.", "g00gle-giris.xyz gibi benzeyen ama farklı alan adları."] },
          { title: "Ne Yapmalısınız?", bullets: ["Bağlantıya tıklamayın, resmi siteye kendiniz yazarak girin.", "Şüpheli mesajı bildirin ve silin."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Bedava Oyun Parası Mesajı",
          scenario: "E-postanıza 'destek@oyun-hediye-kazan.net' adresinden 5000 ücretsiz oyun altını kazandığınızı ve almak için şifrenizle giriş yapmanız gerektiğini söyleyen bir mesaj geldi.",
          question: "Bu mesajın kimlik avı olduğunu nasıl anlarsınız?",
          explanation: "Resmi olmayan alan adı, gerçekçi olmayan hediye vaadi ve şifre talep etmesi tipik bir kimlik avı saldırısıdır.",
        },
        interactiveCheck: {
          question: "Aşağıdakilerden hangisi bir kimlik avı (phishing) mesajının en belirgin işaretidir?",
          options: [
            "Resmi kurumun kendi alan adından bilgilendirme gelmesi",
            "Acil eylem talep ederek şifre girmenizi isteyen şüpheli bir bağlantı içermesi",
            "Hiçbir bağlantı içermeyen genel duyuru olması",
            "Öğretmeninizin sınıf içi duyuru panosundan mesaj paylaşması",
          ],
          correctIndex: 1,
          explanation: "Aciliyet baskısı ve şifre talep eden sahte bağlantılar kimlik avının temel taktikleridir.",
        },
      },
      {
        slug: "zararli-yazilimlar-tehditler",
        title: "Zararlı Yazılımlar ve Dijital Tehditler",
        summary: "Virüs, Truva Atı, fidye yazılımı ve casus yazılımlardan korunma yöntemleri.",
        icon: "bug",
        contentText:
          "Zararlı yazılımlar (Malware); cihazınıza izinsiz yerleşen, verilerinizi çalan, kilitleyen veya sisteme zarar veren programlardır. Virüsler, kendini faydalı program gibi gösteren Truva Atları (Trojan), dosyaları şifreleyip para isteyen Fidye Yazılımları (Ransomware) ve klavye hareketlerinizi izleyen Casus Yazılımlar başlıca türlerdir. Yalnızca resmi uygulama mağazalarını kullanmak, bilinmeyen e-posta eklerini açmamak ve güncel antivirüs kullanmak en etkili savunmadır.",
        videoUrl: "https://www.youtube.com/embed/n8mbzU0X2nQ",
        infographicCaption: "Korunma Kalkanı: Resmi Mağaza + Antivirüs + Yedekleme + Şüpheli Dosyayı Açmama",
        slides: [
          { title: "Başlıca Zararlı Yazılım Türleri", bullets: ["Truva Atı (Trojan): Yararlı oyun/program gibi görünür.", "Fidye Yazılımı (Ransomware): Dosyaları şifreler.", "Casus Yazılım (Spyware): Gizlice veri toplar."] },
          { title: "Nasıl Bulaşır?", bullets: ["Korsan oyun ve hile dosyaları.", "Bilinmeyen e-posta ekleri (.exe, .zip, makro dosyaları).", "Güvensiz USB bellekler."] },
          { title: "Nasıl Korunuruz?", bullets: ["Güncel güvenlik yazılımı kullanın.", "Önemli dosyalarınızı düzenli yedekleyin."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Oyun Hilesi Dosyası",
          scenario: "Bir video altında paylaşılan 'Sınırsız Can Hilesi.exe' dosyasını indiren kullanıcının bilgisayarı yavaşladı ve tarayıcıda kayıtlı tüm şifreleri çalındı.",
          question: "Bu olayda hangi zararlı yazılım türü kullanılmıştır?",
          explanation: "Kullanıcıyı faydalı bir araç olduğuna inandırıp arka planda bilgi çalan yazılımlar Truva Atı (Trojan) ve bilgi hırsızı (Infostealer) kategorisindedir.",
        },
        interactiveCheck: {
          question: "Dosyalarınızı şifreleyerek erişiminizi engelleyen ve açmak için ücret talep eden zararlı yazılım hangisidir?",
          options: ["Fidye Yazılımı (Ransomware)", "Reklam Engelleyici", "Güvenlik Duvarı", "Tarayıcı Çerezi"],
          correctIndex: 0,
          explanation: "Fidye yazılımları (Ransomware) dosyaları şifreler ve erişim için fidye talep eder.",
        },
      },
      {
        slug: "sosyal-muhendislik",
        title: "Sosyal Mühendislik Saldırıları",
        summary: "İnsan psikolojisini hedef alan manipülasyon tekniklerini fark etme ve durdurma.",
        icon: "user-x",
        contentText:
          "Sosyal mühendislik, bilgisayar sistemlerini değil doğrudan insanları kandırmaya dayanan saldırı yöntemidir. Saldırganlar yardımseverlik, korku, merak veya otoriteye saygı gibi duyguları kullanır. Örneğin kendisini 'teknik destek görevlisi' veya 'oyun yöneticisi' olarak tanıtarak doğrulama kodunuzu isteyebilir. Unutmayın: Hiçbir gerçek yönetici veya banka çalışanı sizden şifrenizi ya da SMS doğrulama kodunuzu istemez.",
        videoUrl: "https://www.youtube.com/embed/lc7scxvKQOo",
        infographicCaption: "Dur, Düşün, Doğrula: Kimse Senden Doğrulama Kodu İsteyemez!",
        slides: [
          { title: "Sosyal Mühendislik Nedir?", bullets: ["Teknolojik açıktan çok insan güvenini hedef alır.", "Telefon, mesaj, oyun içi sohbet veya yüz yüze gerçekleşebilir."] },
          { title: "Kullanılan Taktikler", bullets: ["Otorite taklidi ('Ben sistem yöneticisiyim').", "Aciliyet ve korku ('Hemen kod ver yoksa banlanırsın').", "Sahte ödül veya yardım teklifi."] },
          { title: "Savunma Yöntemi", bullets: ["Doğrulama kodunu asla paylaşmayın.", "İsteği başka bir resmi kanaldan doğrulayın."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Arkadaş Hesabından Gelen Mesaj",
          scenario: "En yakın arkadaşınızın sosyal medya hesabından 'Telefonuma kod gelmiyor, senin numarana gelen 6 haneli kodu bana atar mısın?' şeklinde bir mesaj geldi.",
          question: "Ne yapmalısınız?",
          explanation: "Arkadaşınızın hesabı ele geçirilmiş olabilir. Kodu kesinlikle paylaşmayın ve arkadaşınızı telefonla arayarak veya yüz yüze durumu doğrulayın.",
        },
        interactiveCheck: {
          question: "Oyun içi sohbette kendini 'Oyun Yöneticisi' olarak tanıtan biri hesabınızı korumak için şifrenizi isterse ne yapmalısınız?",
          options: [
            "Hemen şifreyi paylaşmalısınız",
            "Reddedip kullanıcıyı platforma şikayet etmelisiniz",
            "Sadece e-posta adresinizi ve doğum tarihinizi vermelisiniz",
            "SMS doğrulama kodunu göndermelisiniz",
          ],
          correctIndex: 1,
          explanation: "Gerçek yöneticiler asla parola veya doğrulama kodu istemez; bu klasik bir sosyal mühendislik girişimidir.",
        },
      },
      {
        slug: "dijital-ayak-izi",
        title: "Dijital Ayak İzi",
        summary: "İnternette bıraktığımız aktif ve pasif izler ile dijital itibar yönetimi.",
        icon: "footprints",
        contentText:
          "İnternette yaptığınız her paylaşım, yorum, beğeni ve arama bir iz bırakır; buna 'dijital ayak izi' denir. Paylaştığınız bir fotoğrafı veya yorumu sonradan silseniz bile ekran görüntüsü alınmış veya arşivlenmiş olabilir. Bu yüzden paylaşmadan önce 'Bunu 5 yıl sonra herkesin görmesini ister miyim?' sorusunu kendinize sormalısınız.",
        videoUrl: "https://www.youtube.com/embed/dmGasN_t7qY",
        infographicCaption: "Paylaşmadan Önce Düşün: İnternet Unutmaz!",
        slides: [
          { title: "Aktif ve Pasif Ayak İzi", bullets: ["Aktif: Kendi paylaştığınız yorumlar, fotoğraflar, videolar.", "Pasif: Çerezler, IP adresi ve gezinti geçmişi."] },
          { title: "Geleceğe Etkisi", bullets: ["Okul, burs ve iş başvurularında dijital itibarınız incelenebilir.", "Olumlu ve saygılı paylaşımlar güçlü bir dijital kimlik oluşturur."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Öfkeyle Yapılan Yorum",
          scenario: "Bir öğrenci tartışma sırasında herkese açık bir forumda kırıcı bir yorum yazdı ve 10 dakika sonra pişman olup sildi. Ancak ekran görüntüsü sınıfta paylaşıldı.",
          question: "Bu durum dijital ayak izi hakkında ne öğretir?",
          explanation: "İnternette yayınlanan içerikler saniyeler içinde kopyalanabilir; bu nedenle paylaşmadan önce düşünmek esastır.",
        },
        interactiveCheck: {
          question: "Dijital ayak izi hakkında aşağıdaki ifadelerden hangisi DOĞRUDUR?",
          options: [
            "Bir paylaşımı silince internetten tamamen yok olur",
            "Sadece fotoğraf paylaşımları dijital ayak izi bırakır",
            "Çevrim içi yapılan yorum, beğeni ve paylaşımlar kalıcı izler bırakabilir",
            "Gizli sekme kullanmak tüm internet izlerini sıfırlar",
          ],
          correctIndex: 2,
          explanation: "Her dijital etkileşim kalıcı iz bırakabilir; silinen içerikler bile önceden kaydedilmiş olabilir.",
        },
      },
      {
        slug: "cevrim-ici-mahremiyet",
        title: "Çevrim İçi Mahremiyet ve Gizlilik",
        summary: "Uygulama izinleri, gizlilik ayarları, kamera/mikrofon güvenliği ve çerez yönetimi.",
        icon: "eye-off",
        contentText:
          "Çevrim içi mahremiyet, hakkınızdaki bilgilerin kimler tarafından görülebileceğini kontrol etmenizdir. Telefonunuza veya bilgisayarınıza kurduğunuz uygulamaların istediği izinleri (kamera, mikrofon, rehber, konum) mutlaka sorgulayın. Bir el feneri uygulamasının rehberinize erişmesine gerek yoktur! Sosyal medya hesaplarınızı gizli moda alın ve tanımadığınız kişilerin takip isteklerini kabul etmeyin.",
        videoUrl: "https://www.youtube.com/embed/ZneWbPnfJE0",
        infographicCaption: "İzin Kontrolü: Gereksiz Kamera, Mikrofon ve Konum İznini Kapat",
        slides: [
          { title: "Uygulama İzinlerini Denetleyin", bullets: ["Uygulamanın işleviyle ilgisiz izinleri reddedin.", "Konum erişimini 'Yalnızca uygulamayı kullanırken' yapın."] },
          { title: "Gizlilik Ayarları", bullets: ["Profilinizi 'Sadece Arkadaşlar' olarak sınırlandırın.", "Çerez tercihlerinde zorunlu olmayan takibi kapatın."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Aşırı İzin İsteyen Duvar Kağıdı Uygulaması",
          scenario: "Ücretsiz bir duvar kağıdı uygulaması kurulumda rehber, mikrofon ve sürekli konum erişimi istedi.",
          question: "Doğru davranış nedir?",
          explanation: "Duvar kağıdı uygulamasının rehber veya mikrofona ihtiyacı yoktur. İzinleri reddetmeli ve uygulamayı cihazdan kaldırmalısınız.",
        },
        interactiveCheck: {
          question: "Bir hesap makinesi uygulaması sizden konum ve rehber izni istiyorsa ne yapmalısınız?",
          options: [
            "Hemen tüm izinleri onaylamalısınız",
            "İzinleri reddedip güvenilir başka bir uygulama tercih etmelisiniz",
            "Sadece rehber iznini vermelisiniz",
            "Telefonu kapatıp açmalısınız",
          ],
          correctIndex: 1,
          explanation: "Uygulamanın amacıyla ilgisiz veri izinleri ciddi bir mahremiyet riskidir.",
        },
      },
      {
        slug: "siber-zorbalik-dijital-etik",
        title: "Siber Zorbalık ve Dijital Etik",
        summary: "Siber zorbalığı tanıma, kanıt saklama, bildirme ve dijital empati geliştirme.",
        icon: "heart-handshake",
        contentText:
          "Siber zorbalık; dijital ortamda bir kişiyi kasıtlı ve tekrarlı biçimde üzmek, tehdit etmek, alay etmek veya dışlamaktır. Siber zorbalığa maruz kalırsanız asla aynı şekilde karşılık vermeyin: mesajların ekran görüntüsünü kanıt olarak saklayın, zorbalık yapan kişiyi engelleyin, platforma şikayet edin ve mutlaka bir ebeveyninizle veya öğretmeninizle paylaşın. Dijital etik, ekranda karşımızda gerçek bir insan olduğunu unutmadan saygılı davranmaktır.",
        videoUrl: "https://www.youtube.com/embed/6ctd75a7_Yw",
        infographicCaption: "Siber Zorbalığa Karşı 4 Adım: Yanıt Verme • Kanıt Al • Engelle • Büyüklerine Bildir",
        slides: [
          { title: "Siber Zorbalık Nedir?", bullets: ["Alaycı yorumlar, hakaret, izinsiz fotoğraf paylaşımı, dijital dışlama.", "Şaka adı altında başkasını incitmek de zorbalıktır."] },
          { title: "Maruz Kalırsan Ne Yapmalısın?", bullets: ["Öfkeyle cevap verme.", "Ekran görüntüsü al, kişiyi engelle ve bildir.", "Ailenle veya rehber öğretmeninle konuş."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Sınıf Grubunda İzinsiz Fotoğraf",
          scenario: "Bir öğrencinin izni olmadan çekilen komik bir fotoğrafı mesajlaşma grubunda alay edilerek paylaşıldı.",
          question: "Bu durumda grup üyeleri nasıl davranmalıdır?",
          explanation: "Zorbalığa seyirci kalmamalı, fotoğrafın silinmesini istemeli, arkadaşını desteklemeli ve gerekirse öğretmene bildirmelidir.",
        },
        interactiveCheck: {
          question: "Siber zorbalığa uğradığınızda yapmanız gereken EN doğru hareket dizisi hangisidir?",
          options: [
            "Aynı şekilde hakaret ederek karşılık vermek",
            "Hiç kimseye söylemeden gizlemek",
            "Kanıt (ekran görüntüsü) alıp kişiyi engellemek ve güvendiğiniz bir yetişkine bildirmek",
            "Hesabı hemen silip hiçbir kayıt bırakmamak",
          ],
          correctIndex: 2,
          explanation: "Kanıtları saklamak, kişiyi engellemek ve bir yetişkinden destek almak en güvenli ve etkili çözümdür.",
        },
      },
      {
        slug: "guvenli-sosyal-medya",
        title: "Güvenli Sosyal Medya Kullanımı",
        summary: "Sahte hesapları ayırt etme, bilgi kirliliği (dezenformasyon) ve sağlıklı ekran dengesi.",
        icon: "share-2",
        contentText:
          "Sosyal medya eğlenceli ve öğretici olabilir; ancak sahte hesaplar, yanıltıcı haberler ve tehlikeli akımlar barındırabilir. Gerçek hayatta tanımadığınız kişilerle özel bilgilerinizi paylaşmayın ve yüz yüze buluşma tekliflerini kesinlikle kabul etmeyin. Gördüğünüz her habere hemen inanmayın; kaynağını güvenilir yerlerden doğrulayın. Ekran sürenizi dengeli yönetin.",
        videoUrl: "https://www.youtube.com/embed/u1k79L31v1o",
        infographicCaption: "Sosyal Medyada Güvenlik: Gizli Hesap + Kaynak Doğrulama + Yabancılarla Sınır",
        slides: [
          { title: "Sahte Hesap ve Yabancılar", bullets: ["Profil fotoğrafı her zaman gerçek kişiyi göstermez.", "Tanımadığınız kişilerden gelen özel mesajlara dikkat edin."] },
          { title: "Bilgi Kirliliği (Dezenformasyon)", bullets: ["Şaşırtıcı başlıkları paylaşmadan önce kaynağını araştırın.", "Tek bir paylaşıma bakarak karar vermeyin."] },
        ],
        caseStudy: {
          title: "Örnek Olay: Çok Hızlı Yayılan Sahte Duyuru",
          scenario: "Sosyal medyada 'Yarın tüm okullar tatil edildi!' şeklinde kaynağı belirsiz bir görsel hızla yayılıyor.",
          question: "Bu bilgiyi paylaşmadan önce ne yapmalısınız?",
          explanation: "Resmi kurumların (MEB, Valilik) kendi internet sitelerinden veya doğrulanmış hesaplarından bilgiyi teyit etmeden paylaşmamalısınız.",
        },
        interactiveCheck: {
          question: "Sosyal medyada tanımadığınız bir kişi sizinle aynı okulda olduğunu söyleyip okul çıkışında buluşmak isterse ne yapmalısınız?",
          options: [
            "Teklifini kabul etmelisiniz",
            "Teklifini reddetmeli, engellemeli ve ailenize haber vermelisiniz",
            "Sadece telefon numaranızı vermelisiniz",
            "Ev adresinizi paylaşmalısınız",
          ],
          correctIndex: 1,
          explanation: "Çevrim içi tanışılan kişiler gerçek kimliklerini gizleyebilir; asla buluşma teklifi kabul edilmemeli ve mutlaka yetişkinlere bildirilmelidir.",
        },
      },
    ];

    let order = 1;
    for (const item of topicsData) {
      const topicRes = await db.query<{ id: number }>(
        `INSERT INTO topics (slug, title, summary, icon, sort_order)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [item.slug, item.title, item.summary, item.icon, order++]
      );
      const topicId = topicRes.rows[0].id;

      await db.query(
        `INSERT INTO topic_contents
          (topic_id, grade_level_id, title, content_text, video_url, infographic_caption, presentation_slides, case_study, interactive_check, estimated_minutes, is_published)
         VALUES ($1, NULL, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, 10, TRUE)`,
        [
          topicId,
          item.title,
          item.contentText,
          item.videoUrl,
          item.infographicCaption,
          JSON.stringify(item.slides),
          JSON.stringify(item.caseStudy),
          JSON.stringify(item.interactiveCheck),
        ]
      );
    }
  }

  // Konu ID haritası
  const topicRows = await db.query<{ id: number; slug: string }>(
    `SELECT id, slug FROM topics`
  );
  const topicBySlug = new Map(topicRows.rows.map((t) => [t.slug, t.id]));

  // 5. Ön Test ve Son Test Soruları
  const existingQuestions = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM test_questions`
  );
  if (Number(existingQuestions.rows[0]?.count ?? 0) === 0) {
    const preQuestions = [
      {
        slug: "guvenli-internet-kullanimi",
        text: "Halka açık (şifresiz) bir kafe Wi-Fi ağına bağlandığınızda aşağıdakilerden hangisini yapmaktan KAÇINMALISINIZ?",
        options: [
          "Hava durumuna bakmak",
          "E-posta ve banka gibi hassas hesaplarınıza giriş yapmak",
          "Haber başlıklarını okumak",
          "Haritadan yol tarifi bakmak",
        ],
        correct: 1,
        explanation: "Ortak Wi-Fi ağları dinlenebilir; hassas hesaplara giriş yapılmamalıdır.",
      },
      {
        slug: "guclu-parola-guvenligi",
        text: "Aşağıdaki parolalardan hangisi en güvenlidir?",
        options: ["12345678", "dogumgunum2012", "Kirmizi!94#Yildiz", "qwerty123"],
        correct: 2,
        explanation: "Büyük/küçük harf, rakam ve özel karakter içeren uzun parolalar kırılamaz denecek kadar güçlüdür.",
      },
      {
        slug: "kisisel-verilerin-korunmasi",
        text: "Çevrim içi bir oyun sitesine üye olurken aşağıdakilerden hangisini paylaşmak risklidir?",
        options: ["Takma ad (rumuz)", "Sevdiğiniz oyun türü", "Ev adresiniz ve T.C. kimlik numaranız", "Avatar seçiminiz"],
        correct: 2,
        explanation: "Ev adresi ve kimlik numarası hassas kişisel veridir, oyun siteleriyle paylaşılmamalıdır.",
      },
      {
        slug: "kimlik-avi-phishing",
        text: "'Hesabınız 1 saat içinde kapanacak, hemen şu linke tıklayıp şifrenizi girin!' şeklindeki bir e-posta büyük olasılıkla nedir?",
        options: ["Resmi sistem güncellemesi", "Kimlik avı (Phishing) saldırısı", "Güvenlik sertifikası", "Antivirüs taraması"],
        correct: 1,
        explanation: "Aciliyet ve korku yaratarak şifre isteyen mesajlar kimlik avı (phishing) saldırısıdır.",
      },
      {
        slug: "zararli-yazilimlar-tehditler",
        text: "Ücretsiz oyun hilesi gibi görünüp arka planda şifrelerinizi çalan zararlı yazılım türü hangisidir?",
        options: ["Truva Atı (Trojan)", "Güvenlik Duvarı", "Yedekleme Aracı", "Güncelleme Paketi"],
        correct: 0,
        explanation: "Truva Atı (Trojan) faydalı bir yazılım gibi gizlenerek sisteme zarar verir.",
      },
      {
        slug: "sosyal-muhendislik",
        text: "Kendini teknik destek olarak tanıtan biri telefonla arayıp SMS ile gelen 6 haneli doğrulama kodunu isterse ne yapmalısınız?",
        options: [
          "Hemen kodu söylemelisiniz",
          "Kodu paylaşmamalı ve görüşmeyi sonlandırmalısınız",
          "Sadece ilk 3 hanesini vermelisiniz",
          "Parolanızı da ek olarak söylemelisiniz",
        ],
        correct: 1,
        explanation: "Doğrulama kodları kişiye özeldir; hiçbir gerçek yetkili bu kodu istemez.",
      },
      {
        slug: "dijital-ayak-izi",
        text: "İnternette paylaştığınız bir yorumu birkaç dakika sonra sildiğinizde ne olur?",
        options: [
          "Hiç kimse görmemiş sayılır",
          "Başkaları ekran görüntüsü almış veya arşivlemiş olabilir",
          "Tüm cihazlardan otomatik silinir",
          "Dijital ayak iziniz tamamen temizlenir",
        ],
        correct: 1,
        explanation: "İnternette paylaşılan içerikler kopyalanabilir; bu nedenle paylaşmadan önce düşünmek gerekir.",
      },
      {
        slug: "siber-zorbalik-dijital-etik",
        text: "Çevrim içi ortamda bir kişi size sürekli hakaret mesajları gönderiyorsa ilk yapmanız gereken en doğru adım hangisidir?",
        options: [
          "Daha ağır hakaretlerle karşılık vermek",
          "Ekran görüntüsü alıp kişiyi engellemek ve bir yetişkine bildirmek",
          "Kimseye söylemeden katlanmak",
          "Kişisel bilgilerinizi ona gönderip uyarmak",
        ],
        correct: 1,
        explanation: "Kanıt saklayıp engellemek ve güvendiğiniz bir yetişkinden destek almak en doğru yaklaşımdır.",
      },
    ];

    const postQuestions = [
      {
        slug: "guvenli-internet-kullanimi",
        text: "Bir sitenin adres çubuğunda kilit simgesi (HTTPS) görmeniz aşağıdakilerden hangisini garanti eder?",
        options: [
          "Sitenin kesinlikle dolandırıcı olmadığını",
          "Tarayıcı ile sunucu arasındaki veri iletişiminin şifrelendiğini",
          "Siteden indirilen her dosyanın virüssüz olduğunu",
          "Parolanızın zayıf olsa bile kırılamayacağını",
        ],
        correct: 1,
        explanation: "HTTPS iletişimi şifreler ancak sahte siteler de HTTPS kullanabilir; alan adını kontrol etmek şarttır.",
      },
      {
        slug: "guclu-parola-guvenligi",
        text: "Parolanız bir veri sızıntısında ele geçirilse bile hesabınızı korumaya devam eden ek güvenlik katmanı nedir?",
        options: ["Aynı parolayı tüm sitelerde kullanmak", "İki Aşamalı Doğrulama (2FA)", "Parolayı tarayıcıya not almak", "Gizli sekme açmak"],
        correct: 1,
        explanation: "İki Aşamalı Doğrulama (2FA), parolaya ek olarak ikinci bir doğrulama faktörü ister.",
      },
      {
        slug: "kisisel-verilerin-korunmasi",
        text: "Kişisel verileri koruma açısından sosyal medyada aşağıdakilerden hangisini paylaşmak EN güvenlidir?",
        options: [
          "Öğrenci kimlik kartının net fotoğrafı",
          "Anlık ev konumu bilgisi",
          "Kişisel bilgi içermeyen bir doğa veya kitap fotoğrafı",
          "Telefon numarası ve doğum tarihi",
        ],
        correct: 2,
        explanation: "Kimlik, konum ve iletişim bilgilerini içermeyen paylaşımlar mahremiyetinizi korur.",
      },
      {
        slug: "kimlik-avi-phishing",
        text: "Kargo firmasından geldiği iddia edilen ve 'kargo-takip-bedava.xyz' linkine tıklamanızı isteyen SMS'e karşı ne yapmalısınız?",
        options: [
          "Linke tıklayıp kart bilgilerinizi girmelisiniz",
          "Linke tıklamadan kargo firmasının resmi sitesinden veya uygulamasından kontrol etmelisiniz",
          "Mesajı tüm arkadaşlarınıza iletmelisiniz",
          "SMS'e adınızı ve adresinizi yazarak yanıt vermelisiniz",
        ],
        correct: 1,
        explanation: "Şüpheli bağlantılara tıklamak yerine her zaman resmi web sitesi veya uygulama üzerinden kontrol yapılmalıdır.",
      },
      {
        slug: "zararli-yazilimlar-tehditler",
        text: "Fidye yazılımı (Ransomware) saldırısına karşı verilerinizi kaybetmemek için en etkili önlem nedir?",
        options: [
          "Ekran parlaklığını azaltmak",
          "Önemli dosyaların düzenli çevrimdışı/bulut yedeğini almak ve sistemi güncel tutmak",
          "Bilgisayarı hiç kapatmamak",
          "Korsan yazılımlar kullanmak",
        ],
        correct: 1,
        explanation: "Düzenli yedekleme ve güncel sistemler fidye yazılımlarına karşı en güçlü savunmadır.",
      },
      {
        slug: "sosyal-muhendislik",
        text: "Arkadaşınızın hesabından acil para veya doğrulama kodu isteyen bir mesaj geldiğinde ne yapmalısınız?",
        options: [
          "Hemen kodu göndermelisiniz",
          "Arkadaşınızı farklı bir kanaldan (telefonla arayarak) doğrulamalısınız",
          "Kendi şifrenizi de paylaşmalısınız",
          "Mesajdaki linke tıklamalısınız",
        ],
        correct: 1,
        explanation: "Hesap ele geçirilmiş olabilir; isteği her zaman farklı bir iletişim kanalıyla doğrulayın.",
      },
      {
        slug: "cevrim-ici-mahremiyet",
        text: "Basit bir not alma uygulaması kurulumda kamera, mikrofon ve rehber izni istiyorsa doğru tepki nedir?",
        options: [
          "Tüm izinleri hemen kabul etmek",
          "İlgisiz izinleri reddetmek ve güvenilir alternatif aramak",
          "Sadece mikrofon iznini açmak",
          "Konum servisini sürekli açık bırakmak",
        ],
        correct: 1,
        explanation: "Uygulamanın işleviyle ilgisiz izinler mahremiyetinizi tehlikeye atar.",
      },
      {
        slug: "guvenli-sosyal-medya",
        text: "Sosyal medyada çok hızlı yayılan ve panik yaratan bir haberi paylaşmadan önce ne yapmalısınız?",
        options: [
          "İlk paylaşan olmak için hemen iletmelisiniz",
          "Resmi ve güvenilir kaynaklardan bilginin doğruluğunu teyit etmelisiniz",
          "Yorum sayısı fazlaysa doğru kabul etmelisiniz",
          "Sadece başlığı okuyup paylaşmalısınız",
        ],
        correct: 1,
        explanation: "Dezenformasyonu önlemek için paylaşmadan önce resmi ve güvenilir kaynaklardan doğrulama yapılmalıdır.",
      },
    ];

    for (const q of preQuestions) {
      await db.query(
        `INSERT INTO test_questions (test_type, grade_level_id, topic_id, question_text, options, correct_index, explanation)
         VALUES ('pre', NULL, $1, $2, $3::jsonb, $4, $5)`,
        [topicBySlug.get(q.slug) ?? null, q.text, JSON.stringify(q.options), q.correct, q.explanation]
      );
    }

    for (const q of postQuestions) {
      await db.query(
        `INSERT INTO test_questions (test_type, grade_level_id, topic_id, question_text, options, correct_index, explanation)
         VALUES ('post', NULL, $1, $2, $3::jsonb, $4, $5)`,
        [topicBySlug.get(q.slug) ?? null, q.text, JSON.stringify(q.options), q.correct, q.explanation]
      );
    }
  }

  // 6. Oyunlaştırılmış Etkinlik İçerikleri (5 Oyun Türü)
  const existingGames = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM game_items`
  );
  if (Number(existingGames.rows[0]?.count ?? 0) === 0) {
    // A. Bilgi Yarışması (quiz)
    const quizItems = [
      {
        slug: "guclu-parola-guvenligi",
        title: "2FA Kısaltması",
        payload: {
          question: "Hesap güvenliğinde sıkça kullanılan '2FA' ne anlama gelir?",
          options: ["İki Aşamalı Doğrulama", "İkinci Dosya Arşivi", "Hızlı İnternet Erişimi", "Çift Antivirüs"],
          correctIndex: 0,
          explanation: "2FA (Two-Factor Authentication), parolanın yanında ikinci bir doğrulama adımı gerektirir.",
        },
      },
      {
        slug: "kimlik-avi-phishing",
        title: "Sahte Alan Adı",
        payload: {
          question: "Aşağıdaki adreslerden hangisi sahte (kimlik avı) bir bağlantı olma ihtimali EN yüksektir?",
          options: ["https://www.meb.gov.tr", "https://eba.gov.tr", "http://meb-giris-hediye.xyz/sifre", "https://www.tubitak.gov.tr"],
          correctIndex: 2,
          explanation: "Resmi kurumlar '.gov.tr' uzantısı kullanır; '.xyz' ve 'hediye/sifre' içeren adresler sahtedir.",
        },
      },
      {
        slug: "dijital-ayak-izi",
        title: "Pasif Ayak İzi",
        payload: {
          question: "Aşağıdakilerden hangisi 'pasif dijital ayak izi' örneğidir?",
          options: ["Sosyal medyada fotoğraf paylaşmak", "Blog yazısı yazmak", "Web sitelerinin çerezlerle gezinti geçmişini kaydetmesi", "Foruma yorum bırakmak"],
          correctIndex: 2,
          explanation: "Kullanıcının doğrudan paylaşmadığı ancak arka planda toplanan IP ve çerez verileri pasif ayak izidir.",
        },
      },
      {
        slug: "siber-zorbalik-dijital-etik",
        title: "Dijital Empati",
        payload: {
          question: "Bir arkadaşınızın izni olmadan çekilen fotoğrafını gruba atmak neden yanlıştır?",
          options: ["Sadece internet kotası harcar", "Mahremiyet ihlali ve siber zorbalık kapsamına girer", "Fotoğraf kalitesi düşer", "Hiçbir sakıncası yoktur"],
          correctIndex: 1,
          explanation: "İzinsiz görsel paylaşımı kişisel mahremiyeti ihlal eder ve siber zorbalığa yol açabilir.",
        },
      },
      {
        slug: "zararli-yazilimlar-tehditler",
        title: "Güncelleme Önemi",
        payload: {
          question: "İşletim sistemi ve tarayıcı güncellemelerini ertelemek neden tehlikelidir?",
          options: [
            "Ekran renkleri solar",
            "Bilinen güvenlik açıkları saldırganlar tarafından istismar edilebilir",
            "İnternet tamamen kesilir",
            "Klavye çalışmaz",
          ],
          correctIndex: 1,
          explanation: "Güncellemeler keşfedilen güvenlik açıklarını kapatan yamalar içerir.",
        },
      },
      {
        slug: "guvenli-sosyal-medya",
        title: "Hesap Gizliliği",
        payload: {
          question: "Sosyal medya hesabınızı 'Gizli Hesap' yapmak ne sağlar?",
          options: [
            "Parolanızı sıfırlar",
            "Paylaşımlarınızı yalnızca onayladığınız takipçilerin görmesini sağlar",
            "İnternet hızınızı artırır",
            "Reklamları tamamen kaldırır",
          ],
          correctIndex: 1,
          explanation: "Gizli hesap ayarı, paylaşımlarınıza erişimi sadece onaylı çevrenizle sınırlar.",
        },
      },
    ];

    for (const q of quizItems) {
      await db.query(
        `INSERT INTO game_items (game_type, grade_level_id, topic_id, title, payload, points)
         VALUES ('quiz', NULL, $1, $2, $3::jsonb, 20)`,
        [topicBySlug.get(q.slug) ?? null, q.title, JSON.stringify(q.payload)]
      );
    }

    // B. Tehdit Tespit Oyunu (threat_detect)
    const threatItems = [
      {
        slug: "kimlik-avi-phishing",
        title: "Acil Hesap Kapatma E-postası",
        payload: {
          channel: "E-posta",
          sender: "destek@okul-giris-dogrula.net",
          content: "ACİL! Öğrenci hesabınız 2 saat içinde silinecektir. Engellemek için http://okul-sifre-yenile.xyz adresine tıklayıp parolanızı girin.",
          isThreat: true,
          redFlags: ["Resmi olmayan alan adı (.net / .xyz)", "Panik ve aciliyet baskısı", "Link üzerinden parola istemesi"],
          explanation: "Bu bir kimlik avı (phishing) e-postasıdır. Resmi okullar .k12.tr veya .edu.tr uzantısı kullanır ve linkle şifre istemez.",
        },
      },
      {
        slug: "guvenli-internet-kullanimi",
        title: "Resmi Kütüphane Duyurusu",
        payload: {
          channel: "Web Bağlantısı",
          sender: "https://www.meb.gov.tr/duyurular",
          content: "Milli Eğitim Bakanlığı resmi internet sitesindeki genel eğitim takvimi duyurusu. Herhangi bir şifre veya kişisel bilgi istemiyor.",
          isThreat: false,
          redFlags: [],
          explanation: "Güvenli! Resmi '.gov.tr' uzantılı, HTTPS bağlantılı ve hassas bilgi talep etmeyen bir sayfadır.",
        },
      },
      {
        slug: "sosyal-muhendislik",
        title: "Ücretsiz Oyun Altını SMS'i",
        payload: {
          channel: "SMS",
          sender: "+90 500 000 00 99",
          content: "Tebrikler! 10.000 Oyun Elması kazandınız! Hemen almak için telefonunuza gelen 6 haneli doğrulama kodunu bu numaraya yanıtlayın.",
          isThreat: true,
          redFlags: ["Gerçekçi olmayan hediye vaadi", "6 haneli doğrulama kodu talebi", "Bilinmeyen numara"],
          explanation: "Tehdit! Bu bir sosyal mühendislik tuzağıdır. 6 haneli kodunuz hesabınızı ele geçirmek için istenmektedir.",
        },
      },
      {
        slug: "zararli-yazilimlar-tehditler",
        title: "Şüpheli Dosya Eki",
        payload: {
          channel: "Mesaj",
          sender: "taninmayan_oyuncu99",
          content: "Kanka bu dosyayı indirip çalıştır, tüm kostümler bedava açılıyor: BedavaKostum_Hile.exe",
          isThreat: true,
          redFlags: ["Tanınmayan gönderici", "Çalıştırılabilir .exe dosyası", "Hile/bedava içerik tuzağı"],
          explanation: "Tehdit! '.exe' uzantılı hile dosyaları genellikle Truva Atı veya şifre çalan zararlı yazılımlar içerir.",
        },
      },
      {
        slug: "cevrim-ici-mahremiyet",
        title: "Sınıf Öğretmeni Ders Notu",
        payload: {
          channel: "Okul Platformu",
          sender: "Bilişim Öğretmeni (Doğrulanmış)",
          content: "Bu haftaki Siber Güvenlik dersi sunum özetini okul içi eğitim portalından inceleyebilirsiniz.",
          isThreat: false,
          redFlags: [],
          explanation: "Güvenli! Doğrulanmış okul platformu üzerinden paylaşılan ve olağan dışı bir talep içermeyen bir duyurudur.",
        },
      },
    ];

    for (const t of threatItems) {
      await db.query(
        `INSERT INTO game_items (game_type, grade_level_id, topic_id, title, payload, points)
         VALUES ('threat_detect', NULL, $1, $2, $3::jsonb, 25)`,
        [topicBySlug.get(t.slug) ?? null, t.title, JSON.stringify(t.payload)]
      );
    }

    // C. Güçlü Parola Oyunu (password_strength) — Yalnızca kurgusal örnekler!
    const passwordItems = [
      {
        title: "Kurgusal Örnek #1",
        payload: {
          samplePassword: "12345678",
          expectedLevel: "weak",
          reasons: ["Sadece ardışık rakamlardan oluşuyor", "En sık denenen zayıf parolalardan biri"],
          tip: "Ardışık sayılar saniyeler içinde kırılır. Harf, rakam ve sembol karıştırın.",
        },
      },
      {
        title: "Kurgusal Örnek #2",
        payload: {
          samplePassword: "MaviKedi2013",
          expectedLevel: "medium",
          reasons: ["Büyük/küçük harf ve rakam var", "Özel karakter (!, #, ?) eksik ve yıl bilgisi tahmin edilebilir"],
          tip: "Özel karakterler ekleyip kişisel yıl bilgisinden kaçınarak çok daha güçlü yapabilirsiniz.",
        },
      },
      {
        title: "Kurgusal Örnek #3",
        payload: {
          samplePassword: "Gunes!84#Orman?29",
          expectedLevel: "strong",
          reasons: ["17 karakter uzunluğunda", "Büyük/küçük harf, rakam ve özel semboller içeriyor", "Kişisel bilgi barındırmıyor"],
          tip: "Harika! Uzun, karmaşık ve benzersiz parola cümleleri en yüksek korumayı sağlar.",
        },
      },
      {
        title: "Kurgusal Örnek #4",
        payload: {
          samplePassword: "parola",
          expectedLevel: "weak",
          reasons: ["Çok kısa (6 karakter)", "Sözlükte geçen tek bir kelime", "Rakam veya sembol yok"],
          tip: "Sözlük kelimeleri tek başına asla parola olarak kullanılmamalıdır.",
        },
      },
      {
        title: "Kurgusal Örnek #5",
        payload: {
          samplePassword: "Yildiz*72$Deniz!Kusu",
          expectedLevel: "strong",
          reasons: ["20 karakter uzunluğunda", "Tüm karakter türlerini dengeli kullanıyor", "Tahmin edilmesi son derece zor"],
          tip: "Mükemmel! Bu yapıdaki kurgusal parola kalıpları kaba kuvvet saldırılarına karşı çok dayanıklıdır.",
        },
      },
    ];

    for (const p of passwordItems) {
      await db.query(
        `INSERT INTO game_items (game_type, grade_level_id, topic_id, title, payload, points)
         VALUES ('password_strength', NULL, $1, $2, $3::jsonb, 20)`,
        [topicBySlug.get("guclu-parola-guvenligi") ?? null, p.title, JSON.stringify(p.payload)]
      );
    }

    // D. Senaryo Tabanlı Karar Verme Oyunu (scenario)
    const scenarioItems = [
      {
        slug: "sosyal-muhendislik",
        title: "Oyun İçi Takas Teklifi",
        payload: {
          situation: "Çevrim içi bir oyunda tanımadığın bir oyuncu sana çok nadir bir eşya vereceğini, bunun için sadece hesabına 2 dakikalığına girmesi gerektiğini söylüyor.",
          choices: [
            { text: "Şifremi veririm, eşyayı bırakınca hemen değiştiririm.", isCorrect: false, feedback: "Saldırgan 2 dakika içinde parolanı ve kurtarma e-postanı değiştirerek hesabını tamamen ele geçirebilir!" },
            { text: "Teklifi reddederim, kullanıcıyı engellerim ve oyun yönetimine bildiririm.", isCorrect: true, feedback: "Doğru karar! Hesap şifresi hiçbir koşulda başkasıyla paylaşılmaz." },
            { text: "Sadece e-posta adresimi ve doğrulama kodumu veririm.", isCorrect: false, feedback: "Doğrulama kodu şifre kadar kritiktir; hesabının ele geçirilmesine yol açar." },
          ],
        },
      },
      {
        slug: "siber-zorbalik-dijital-etik",
        title: "Grup Sohbetinde Alay",
        payload: {
          situation: "Sınıf mesajlaşma grubunda bir arkadaşınız hakkında kırıcı capsler paylaşıldığını gördünüz.",
          choices: [
            { text: "Gülme emojisi atıp eğlenceye katılırım.", isCorrect: false, feedback: "Zorbalığa destek olmak arkadaşınızın daha fazla üzülmesine neden olur." },
            { text: "Paylaşımların yanlış olduğunu belirtir, arkadaşımı destekler ve gerekirse öğretmenime bildiririm.", isCorrect: true, feedback: "Harika dijital vatandaşlık! Siber zorbalığa karşı duyarlı olmak güvenli bir ortam oluşturur." },
            { text: "Görselleri başka gruplara da iletirim.", isCorrect: false, feedback: "İçeriği yaymak siber zorbalığın etkisini büyütür ve dijital ayak izini kalıcılaştırır." },
          ],
        },
      },
      {
        slug: "cevrim-ici-mahremiyet",
        title: "Yeni Uygulama İzinleri",
        payload: {
          situation: "Telefonunuza yeni bir fotoğraf düzenleyici indirdiniz. Açılır açılmaz rehber, SMS okuma ve sürekli arka plan konum izni istedi.",
          choices: [
            { text: "Uygulama hemen açılsın diye tümüne 'İzin Ver' derim.", isCorrect: false, feedback: "Fotoğraf düzenleyicinin SMS'lerinize veya rehberinize erişmesi ciddi bir gizlilik ihlalidir." },
            { text: "Gereksiz izinleri reddeder, güvenilir olmayan bu uygulamayı silerim.", isCorrect: true, feedback: "Mükemmel! Yalnızca uygulamanın işleviyle doğrudan ilgili izinlere onay verilmelidir." },
            { text: "Sadece SMS okuma iznini veririm.", isCorrect: false, feedback: "SMS okuma izni bankacılık veya hesap doğrulama kodlarınızın çalınmasına yol açabilir." },
          ],
        },
      },
      {
        slug: "guvenli-internet-kullanimi",
        title: "AVM'de Ücretsiz Wi-Fi",
        payload: {
          situation: "Bir alışveriş merkezinde 'Ucretsiz_Hizli_Wifi' adında şifresiz bir ağ gördünüz ve okul portalına ödev yüklemeniz gerekiyor.",
          choices: [
            { text: "Şifresiz ağa bağlanıp okul şifremle hemen giriş yaparım.", isCorrect: false, feedback: "Şifresiz ortak ağlarda sahte erişim noktaları (Evil Twin) bulunabilir ve şifreniz yakalanabilir." },
            { text: "Ortak ağda hassas giriş yapmam; güvenli mobil veri veya eve dönünce güvenli ağı kullanırım.", isCorrect: true, feedback: "Çok doğru! Hassas hesaplara yalnızca güvendiğiniz ağlardan giriş yapmalısınız." },
            { text: "Ağa bağlanıp tüm hesaplarımın şifresini güncellerim.", isCorrect: false, feedback: "Ortak ağda parola değiştirmek verilerinizi riske atar." },
          ],
        },
      },
    ];

    for (const s of scenarioItems) {
      await db.query(
        `INSERT INTO game_items (game_type, grade_level_id, topic_id, title, payload, points)
         VALUES ('scenario', NULL, $1, $2, $3::jsonb, 25)`,
        [topicBySlug.get(s.slug) ?? null, s.title, JSON.stringify(s.payload)]
      );
    }

    // E. Dijital Güvenlik Görevleri (mission)
    const missionItems = [
      {
        slug: "guclu-parola-guvenligi",
        title: "Görev 1: Parola Kalkanı",
        payload: {
          description: "Kendi hesaplarında (gerçek parolanı buraya yazmadan!) en az bir önemli hesabında İki Aşamalı Doğrulama (2FA) ayarının nasıl açıldığını incele ve aşağıdaki kontrol sorusunu yanıtla.",
          checklist: [
            "Gerçek parolamı hiçbir zaman başkasıyla paylaşmayacağımı onaylıyorum.",
            "Her önemli hesap için farklı parola kullanmanın önemini kavradım.",
            "2FA'nın parolam sızsa bile ek kalkan sağladığını biliyorum.",
          ],
          verificationQuestion: "İki Aşamalı Doğrulama (2FA) için en güvenli yöntem hangisidir?",
          options: ["Doğrulama uygulaması (Authenticator)", "Parolayı kağıda yazmak", "Aynı parolayı iki kez girmek"],
          correctIndex: 0,
        },
      },
      {
        slug: "cevrim-ici-mahremiyet",
        title: "Görev 2: İzin Dedektifi",
        payload: {
          description: "Kullandığın bir cihazda uygulama izinlerinin (kamera, mikrofon, konum) nasıl kontrol edildiğini öğren ve gizlilik ilkelerini doğrula.",
          checklist: [
            "Gereksiz konum erişimini kapatmanın önemini biliyorum.",
            "Uygulamaların sadece işleviyle ilgili izinleri alması gerektiğini anladım.",
          ],
          verificationQuestion: "Konum izni gereken bir harita uygulaması için en dengeli ayar hangisidir?",
          options: ["Her zaman izin ver", "Yalnızca uygulamayı kullanırken izin ver", "Herkesle canlı paylaş"],
          correctIndex: 1,
        },
      },
      {
        slug: "kimlik-avi-phishing",
        title: "Görev 3: Oltalama Avcısı",
        payload: {
          description: "Bir e-posta veya SMS'in güvenli olup olmadığını kontrol etmek için 3 adımlı doğrulama alışkanlığını kazan.",
          checklist: [
            "Gönderen alan adını harf harf kontrol etmeliyim.",
            "Aciliyet ve korku dili kullanan mesajlara şüpheyle yaklaşmalıyım.",
            "Linke tıklamak yerine resmi siteye kendim girmeliyim.",
          ],
          verificationQuestion: "Şüpheli bir e-postadaki bağlantının nereye gittiğini güvenli şekilde nasıl anlarsın?",
          options: [
            "Tıklayıp açılan sayfaya bakarak",
            "Tıklamadan fareyi üzerine getirerek gerçek URL adresini inceleyerek",
            "Arkadaşıma gönderip onun tıklamasını isteyerek",
          ],
          correctIndex: 1,
        },
      },
      {
        slug: "dijital-ayak-izi",
        title: "Görev 4: Temiz Dijital İz",
        payload: {
          description: "Dijital itibarını korumak için paylaşım öncesi 'Düşün-Kontrol Et-Paylaş' kuralını uygula.",
          checklist: [
            "Paylaşacağım görselde okul, ev adresi veya kimlik bilgisi olmadığını kontrol ederim.",
            "Başkasının fotoğrafını izinsiz paylaşmam.",
          ],
          verificationQuestion: "Bir fotoğrafı sosyal medyada paylaşmadan önce en önemli kontrol nedir?",
          options: [
            "Arka planda konum veya kişisel veri içeren detay olup olmadığı",
            "Kaç beğeni alacağı",
            "Hangi saatte atıldığı",
          ],
          correctIndex: 0,
        },
      },
    ];

    for (const m of missionItems) {
      await db.query(
        `INSERT INTO game_items (game_type, grade_level_id, topic_id, title, payload, points)
         VALUES ('mission', NULL, $1, $2, $3::jsonb, 30)`,
        [topicBySlug.get(m.slug) ?? null, m.title, JSON.stringify(m.payload)]
      );
    }
  }
}
