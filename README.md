# Okul Zil ve Pano

Zil sistemi, koridor TV panosu, İstiklal Marşı / saygı duruşu törenleri ve acil durum alarmları tek programda.
İnternet gerekmez; okulun yerel ağında çalışır.

## Nasıl çalışır?

- **Sistem odasındaki bilgisayar:** Program açılınca TV'lere giden ekranda tam ekran pano gösterilir. Zil, tören ve alarm sesleri bu bilgisayardan çıkar.
- **Telefon / öğretmenler odası bilgisayarı:** Aynı ağdan `http://<sistem-odası-ip>:3000/panel/` adresi açılır, PIN ile girilir. Varsayılan PIN: **1234** (ilk iş değiştirin).
- **Saatin yanındaki simge (sistem tepsisi):** Tam ekran pano / Pencerede pano / Panoyu gizle (gizliyken de zil ve anonslar çalar), Kontrol panelini aç, Windows açılınca başlasın, Programı kapat. Seçim bu bilgisayarda hatırlanır. Pano penceresinin X düğmesi programı kapatmaz, panoyu gizler.
- **Pano ekranındayken kısayollar:** `Ctrl+Shift+F` tam ekran ↔ pencere, `Ctrl+Shift+H` gizle, `Ctrl+Shift+P` küçük kontrol paneli (3 dk işlem yapılmazsa kapanır), `Ctrl+Shift+Alt+Q` programı kapat. Kısayollar sadece pano penceresi öndeyken çalışır, başka programları etkilemez.

## Kurulum (Windows, önerilen)

1. GitHub'da **Releases** sayfasından en son `OkulZil-Kurulum-x.y.z.exe` dosyasını indirin.
2. Çalıştırın. Windows "Bilinmeyen yayımcı" uyarısı verirse **Ek bilgi → Yine de çalıştır** deyin.
3. Kurulum bitince program açılır, pano TV'lere tam ekran gelir ve Windows her açıldığında kendiliğinden başlar.
4. Telefondan paneli açın (adres: Ayarlar › Sistem). İlk girişte kurulum sihirbazı açılır.

Ayarlar `%APPDATA%\Okul Zil ve Pano\` klasöründe saklanır. Proje klasöründen (`npm start`) çalışırken de aynı klasör kullanılır; exe'ye geçince ayarlar aynen gelir.

**Otomatik güncelleme:** Kurulu program 3 saatte bir GitHub'da yeni sürüm olup olmadığına bakar, varsa arka planda indirir ve **ders yokken** (ilk zilden 1 saat önceye kadar, son zilden 30 dakika sonra, hafta sonu ve tatillerde) kendiliğinden kurup yeniden açılır. Tören ya da alarm sürerken kurmaz. Durumu ve "Şimdi kur" düğmesi: Ayarlar › Sistem ve yedekleme › Güncelleme.

**Yeni sürüm yayınlamak (geliştirici):** `main` dalına her gönderimde GitHub Actions kurulum dosyasını derler ve `v0.3.<no>` sürümü olarak Releases'a koyar (sadece README ve .bat değişikliklerinde derlemez). Actions sekmesinden "Run workflow" ile de çalıştırılabilir.

## Kurulum (geliştirme)

1. [Node.js LTS](https://nodejs.org) kurun.
2. Bu klasörde komut satırı açın:
   ```
   npm install
   npm start
   ```
3. Kurulum dosyası (.exe) üretmek için: `npm run dist` → `dist/` klasörü.

Sadece tarayıcıda denemek için (Electron olmadan): `npm run server`, sonra
- Pano: http://localhost:3000/pano/ (sesi açmak için ekrana bir kez tıklayın; ek ekranlarda sessiz istenirse sonuna ?audio=0 ekleyin)
- Panel: http://localhost:3000/panel/

Testler: `npm test`

### Güncelleme

Proje klasöründeki **`guncelle.bat`** dosyasına çift tıklayın. Açık programı kapatır, yeni sürümü GitHub'dan indirir, gerekirse paketleri kurar ve programı yeniden açar. Ayarlar, sesler ve medya bu işlemden etkilenmez (onlar ayrı bir klasörde saklanır).

Programı sadece açmak için **`baslat.bat`** kullanılır. Masaüstüne kısayol için dosyaya sağ tıklayın › **Gönder › Masaüstü (kısayol oluştur)**.

Elle yapmak isterseniz: `git pull`, `npm install`, sonra programı yeniden başlatın. Açık olan TV panosu ve paneller yeni sürümü kendiliğinden algılayıp yenilenir (tören ya da alarm sürüyorsa bittikten sonra). Çalışan sürüm panelde **Ayarlar › Sistem ve yedekleme** sayfasında yazar.

## Kontrol paneli

Telefon ve bilgisayarda aynı panel açılır (geniş ekranda yan menü, telefonda alt menü). Açık / koyu tema sağ üstteki düğmeyle değişir.

- **Ana sayfa:** şu anki durum (ders / teneffüs ve kalan süre), sıradaki ziller, zil çal, zil atla, sesli anons, tören başlat, acil durum alarmları.
- **Zil:** bugünkü program, haftanın günlerine ve tarih aralıklarına göre program, ders saatleri, **Hızlı oluştur**, günün akışı.
- **Törenler:** tören listesi ("Ekranı aç / Başlat"), tören ayrıntıları (zamanlama, ses, adımlar, saygı duruşu ekranı) ve İstiklal Marşı ekranı.
- **Duyurular:** sadece TV'de görünen içerik: duyurular, kayan yazı, nöbetçiler, menü, geri sayımlar, günün sözü, medya.
- **Ayarlar:** Okul bilgileri, Güvenlik, TV ekranı (tema, düzen, ekranda görünenler, teneffüs görünümü, karartma), Sesler, Takvim, Hava durumu, Telefona bildirim, Sistem ve yedekleme. Üstteki arama kutusuyla ayar bulunur (örn. "karartma", "logo").

Bütün sayfalar aynı düzendedir: başlık, kısa açıklama, gruplar halinde satırlar. Her ayar tek yerdedir ve **değiştirildiği anda kaydedilir** ("Kaydedildi" bildirimi çıkar). Tek istisna ders saatleridir: değişiklik yapınca altta "Kaydet" çubuğu çıkar, zil programı yanlışlıkla bozulmasın diye.

İlk açılışta **kurulum sihirbazı** okul adı, logo, ders saatleri, sesler, tema ve PIN'i adım adım sorar. Sonradan Ayarlar › Kurulum sihirbazı'ndan yeniden açılabilir.

## Ses dosyaları

Sesler panelden yüklenir: **Ayarlar › Sesler**. Her iş (giriş zili, öğretmen zili, çıkış zili, İstiklal Marşı, siren, anons sesi, alarmlar) için yüklenen seslerden biri seçilir; "Dinle" sesi telefonda çalar. Teneffüs müzikleri de aynı sayfadan yüklenir.

Elle eklemek isterseniz dosyaları ayar klasöründeki `sounds/` klasörüne (ya da paneldeki **Ayarlar › Sistem ve yedekleme** sayfasında yazan ses klasörüne) şu adlarla koyun:

| Dosya | Ne için |
|---|---|
| `zil-ogrenci.mp3` | Derse giriş zili |
| `zil-ogretmen.mp3` | Öğretmen zili |
| `zil-cikis.mp3` | Çıkış zili |
| `istiklal-marsi.mp3` | İstiklal Marşı (MEB'in resmî kaydı önerilir) |
| `siren.mp3` | Saygı duruşu sireni |
| `anons.mp3` | Anons öncesi "ding-dong" |
| `deprem.mp3`, `yangin.mp3`, `tahliye.mp3`, `sinifta-kal.mp3` | Acil durum sesleri |
| `muzik/*.mp3` | Teneffüs müzikleri (rastgele çalar) |

Dosya yoksa program yedek olarak kendi ürettiği zil ve siren seslerini çalar; yine de gerçek dosyaları koymanız önerilir.
İstiklal Marşı dosyası yoksa tören ekranı gösterilir ama marş çalmaz.

Sesli anons Windows'un metin okuma sesini kullanır. Türkçe ses yoksa:
**Ayarlar → Saat ve dil → Konuşma → Ses ekle → Türkçe.**

## Okul bilgisayarı için ayarlar

- Windows bildirimlerini ve **Odaklanma Yardımı**'nı kapatın (TV'lere bildirim yansımasın).
- Windows Update'te **etkin saatleri** 07:00–18:00 yapın, otomatik yeniden başlatmayı kapatın.
- Güç ayarlarında uyku ve ekran kapanmasını **Hiçbir zaman** yapın (program ayrıca uykuyu engeller).
- Saatin doğru olması için **Saati otomatik ayarla** açık kalsın.
- Bilgisayara sabit IP verin; telefon paneli adresi değişmesin.
- Windows Güvenlik Duvarı ilk açılışta soracak: **Özel ağlarda izin ver**.

## Törenler: ekran ve ses ayrı

Her tören iki adımlıdır:
1. **Ekran açılır** (panelden "Ekranı aç" ya da otomatik saatinde). TV'lerde bayrak / saygı duruşu ekranı görünür, ses çalmaz.
2. **Öğretmen işaret verince ses başlar:** panelde "▶ Başlat" ya da sistem odasındaki bilgisayarda **Enter / Boşluk**.

Tören ayarlarında "Ses ne zaman başlasın" seçeneği:
- **Öğretmen komutuyla** (varsayılan)
- **Kendiliğinden**: otomatik açılışta ekran açıldıktan belirli dakika sonra çalar. Örn. 10 Kasım: ekran 09:00'da açılır, siren 09:05'te kendiliğinden başlar (yine de istenirse daha önce "Başlat"a basılabilir).

Birden fazla adımlı törenlerde (örn. saygı duruşu → İstiklal Marşı) her adım için "öncesinde komut bekle" seçilebilir.
Ekran açık kalıp 3 saat içinde komut gelmezse kendiliğinden kapanır.

### Tören ekranlarını özelleştirme

Panelde **Törenler** sayfasında:
- **İstiklal Marşı ekranı:** üst yazı, başlık, arka plan rengi, tören adı, ay yıldız ya da yüklenen bir görsel (bayrak fotoğrafı, amblem), ilerleme çubuğu.
- **Saygı duruşu ekranı** (her tören için ayrı, törenin ayrıntı sayfasında): başlık, üst yazı (boşsa tarih/saat), mesaj, görsel (örn. Atatürk fotoğrafı), siyah-beyaz görünüm, adımların gösterilmesi, arka plan rengi.

Önizleme için töreni **Ekranı aç** ile açın; ses komut gelene kadar çalmaz.

## TV görünümü ve medya

Panelde **Ayarlar › TV ekranı** (logo için **Ayarlar › Okul bilgileri**, medya için **Duyurular**):
- **Okul logosu:** PNG (şeffaf arka planlı önerilir), SVG, JPG, WEBP. Logo ve okul adı için ayrı ayrı Küçük / Orta / Büyük boyut; koyu temada görünmeyen logolar için beyaz zemin seçeneği. Logo TV'de ve panelin üstünde görünür.
- **Tema:** Gece, Gündüz, Okyanus, Orman, Bayrak, Kum, Yüksek kontrast. Vurgu rengi hazır renklerden ya da özel renk ile değiştirilebilir.
- **Düzen:** Klasik (saat, zil, duyurular), Medya + bilgi (büyük video/afiş alanı + saat, zil, duyurular), Tam ekran medya (medya ekranın tamamında, altta ince bir şerit: saat, kayan yazı, zile kalan süre; duyurular, nöbetçiler, menü ve günün sözü kayan yazıda akar, şerit medyanın üstüne binmez; şerit İnce / Orta / Kalın seçilebilir ve temanın renklerini alır).
- **Teneffüs görünümü:** teneffüs (yeşil), öğle arası (turuncu) ve ders başlamadan önceki uyarı (sarı, yanıp söner) için ekran rengi değişir; teneffüste en büyük yazı "derse kalan süre" olur. Yazılar ("TENEFFÜS", "SINIFLARINIZA GEÇİN"...), renkler ve uyarının kaç dakika önce çıkacağı panelden değiştirilir.
- **Tarih aralığı:** Duyuru ve medyaya başlangıç–bitiş tarihi verilebilir (Bugün, Yarın, 1 hafta, 1 ay kısayolları). Günü gelince kendiliğinden yayına girer, bitince kalkar; panelde "Bekliyor" ya da "Süresi doldu" diye görünür ve süresi dolanlar tek düğmeyle silinir. Tarih verilmezse her gün gösterilir.
- **Başarı kartları:** Duyurular › Başarılar'dan başlık ("İl Birinciliği"), kim ("Robotik Takımımız", "7-A · Ayşe Yılmaz"), kısa açıklama ve isteğe bağlı fotoğraf girilir. TV'de medyaların arasına eşit aralıklarla serpiştirilmiş 12 saniyelik "TEBRİKLER" kartı olarak, hafif konfetiyle gösterilir; fotoğraf yoksa kupa çıkar. Tarih aralığı verilebilir. Medya düzenlerinde (Medya + duyurular, Tam ekran medya) görünür; hiç medya yoksa sadece kartlar döner.
- **Medya göstergesi:** Sıradaki medyaya ne kadar kaldığı ekranda görünür: Çubuklar (üstte, Instagram hikâyeleri gibi; varsayılan), İnce çizgi, Köşede sayaç ya da Bilgi satırı ("2 / 5 · Sıradaki: Bilim Fuarı · 4 sn"). Videolarda gösterge videonun gerçek uzunluğuna göre dolar; tek medya varken gizlenir. Ayarlar › TV ekranı › Medya › Gösterge.
- **Medya:** JPG, PNG, WEBP, GIF, MP4, MOV (iPhone), WEBM yüklenir (dosya başına en fazla 2 GB). Adı (kalem simgesi ya da ada tıklayarak), sıra, resim süresi ve yayında olup olmadığı ayarlanır. Geçiş efekti: yumuşak geçiş, kayarak ya da yavaş yakınlaşma. Dikey afiş ve videolarda kenarlar afişin ya da videonun bulanık haliyle doldurulur; videoda arka plan 3 saniyede bir yumuşak geçişle yenilenir, video takılmaz (kapatılabilir).
- "Medyayı sadece teneffüs ve ders dışında göster" seçilirse ders sırasında Klasik düzene geçer.

Videolar **her zaman sessiz** oynar; bilgisayar zil sistemine bağlı olduğu için video sesi açılamaz.
Medya dosyaları ayar klasöründeki `media/` klasöründe saklanır.

Panelin kendi teması sağ üstteki düğmeyle değişir: Otomatik (cihaza göre) → Açık → Koyu.

## Otomatik program seçimi

**Zil** sayfasında: haftanın her günü için ayrı program (örn. Cuma → Cuma programı) ve tarih aralıkları (örn. 12–16 Ocak → Sınav günü). Öncelik: bugüne elle seçim › tarih aralığı › haftanın günü › varsayılan program.

## Hava durumu ve geri sayım

- **Hava durumu:** Ayarlar › Hava durumu'ndan şehir aranıp seçilir; TV'nin sağ üstünde sıcaklık ve gün içi en yüksek/en düşük görünür. Open-Meteo kullanılır (ücretsiz, anahtar gerekmez). Okul bilgisayarında internet yoksa görünmez, zil etkilenmez.
- **Geri sayım:** Duyurular sayfasından eklenir (örn. "LGS · 187 gün"). En yakın ikisi TV'de görünür; tarihi geçenler kendiliğinden kalkar.

## Günün sözü

Her gün bir atasözü ya da deyim, anlamıyla TV'de görünür (Klasik düzende kart, diğer düzenlerde kayan yazıda). TV'de gösterilmesi Ayarlar › TV ekranı'ndan açılıp kapatılır; içerik Duyurular sayfasındadır: atasözü / deyim / ikisi / sadece kendi sözleriniz seçilebilir, kendi sözlerinizi ekleyebilirsiniz.

## Ekran karartma

Ayarlar › TV ekranı › **Ekran karartma**: ilk dersten belirli süre önceye ve son dersten belirli süre sonrasına kadar TV açık, dışında siyah ekran (hafta sonu ve tatiller dahil). Törenler, alarmlar ve anonslar karartmayı her zaman açar. Panelden "Şimdi karart" / "Şimdi aç" (3 saatliğine) ve "Otomatiğe dön".
Karartma sırasında ekran tamamen siyah olmaz: köşede soluk bir saat ve "Ekran 08:20'de açılacak" gibi bir yazı durur (ekran yanmasın diye 5 dakikada bir yer değiştirir).

## Telefona bildirim (Telegram)

Ayarlar › **Bildirim**: Telegram'da @BotFather ile bot oluşturup anahtarını yapıştırın, bildirim alacak kişiler bota bir mesaj yazsın (ya da botu idareci grubuna ekleyin), "Sohbetleri bul" ile ekleyin, "Test mesajı gönder" ile deneyin.
Bildirim gönderilen durumlar (her biri açılıp kapatılabilir): alarm başlayınca/durunca, zil sesi çıkmayınca (pano kapalı ya da sesi kapalıyken zil çalarsa ya da ders saatinde 3 dakikadan uzun süre ses çıkışı yoksa), tören başlayınca, **sabah kontrolü** (ilk zilden yarım saat önce: bugünkü program, ilk ve son zil, TV panosu açık mı), sistem açılınca. Program elektrik kesintisi ya da çökme gibi bir nedenle kapandıysa yeniden açıldığında bunu ve **arada çalmayan zilleri** bildirir; yeni sürüm kurulduysa onu da yazar. Okul bilgisayarında internet gerekir.

Ayarlar › Sistem ve yedekleme › **Durum**: TV panosu ve ses, son ve sıradaki zil, beklenmedik kapanma, son yedek ve bildirim durumu tek bakışta.

## Yedekleme

- **Otomatik yedek:** Program her gün bir kez (bilgisayar o gün açıldıktan bir dakika sonra) ayarların, seslerin ve logo gibi küçük resimlerin yedeğini alır, son 30 günü saklar. Ayarlar › Sistem ve yedekleme › **Otomatik yedekler** sayfasından istenen güne **Geri dön** denebilir. Video ve afişler yer kaplamasın diye otomatik yedeğe girmez, geri dönüşte de silinmez.
- **Tam yedek:** **Tam yedeği indir** ayarlar, sesler, logo ve medyayı tek ZIP dosyasında verir. Yeni bilgisayarda **Yedek dosyasından geri yükle** ile her şey geri gelir (PIN değişmez, önceki ayarlar ayrıca saklanır).

## Öncelik sırası

Acil durum alarmı > Tören > Zil. Alarm çalarken zil ve tören çalmaz; tören sürerken zil atlanır.
Her şey `kayit.log` dosyasına yazılır.

## Ayar dosyası

Tüm ayarlar `config.json` içinde (kurulumda `%APPDATA%\Okul Zil ve Pano\`). Yedeklemek için bu dosyayı kopyalamanız yeterli.
