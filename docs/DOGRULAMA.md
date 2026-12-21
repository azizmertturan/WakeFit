# WakeFit 1.1 doğrulama kaydı

**Kontrol tarihi:** 18 Aralık 2026 · Windows x64 · Python 3.13.3 · NumPy 2.2.6 · OpenCV 4.11.0 · Node.js 24.24.0 · JDK 17

## Bilgisayarda doğrulananlar

| Kontrol | Girdi ve gözlem |
|---|---|
| [Sayaç testi](../tests/counter.mjs) | Dört egzersizde yapay koordinat dizileriyle tam döngü ve ikinci tekrar sayıldı. Hedefte bekleme, uzun poz kaybı ve sıfır hareket yeni tekrar üretmedi. Beyaz ve düşük fark örnekleri beklenen maskeyi verdi. |
| [Panel testleri](../tests/test_panel.py) | Beş test geçti. Tek piksellik gürültü silindi. İki ayrı blokta iki dış kontur, %4 temiz alan ve dolmuş merkez boşluğu görüldü. Eşik sınırı, hatalı boyut ve geçersiz nokta verileri sınandı. |
| [Takvim testi](../tests/PlanTest.java) | İstanbul saat diliminde 7 başlangıç günü × 128 gün maskesi × 3 saat için 2.688 kontrol geçti. Bu test Android hizmetini başlatmaz. |
| Model ve tarayıcı | Yerel Chromium testinde sanal kamera 640 piksel genişliğinde açıldı. Hareket yüzdesi güncellendi ve acil durdurma sonrasında video kaynağı ayrıldı. Ayrı bir VIDEO modu denemesinde [örnek fotoğraftan](https://storage.googleapis.com/mediapipe-assets/pose.jpg) 33 nokta döndü. Fotoğraf depoya eklenmedi. |
| Yerel HTTP | Yalnızca bilgisayarda, geçici 8877 portuyla test edildi. Örnek paket 204 yanıtı aldı. Ardından 1.800 beyaz piksel içeren bant maskesi panelde %37,5 alan ve 1 kontur gösterdi. APK bulunmayan kaynak kopyası algılandı. Denemede hazır APK yolu sağlanınca QR kodu çözüldü ve dosya uç noktası 11.068.705 bayt döndürdü. |
| Android paketi | Windows'ta Platform 35 ve Build Tools 35.0.0 ile ayrı dizinde temiz derleme yapıldı. Yeni ve önceki APK'ların imzaları doğrulandı. Yeni paketteki META-INF dışındaki girdilerin içerikleri önceki sürümle eşleşti. Deneme anahtarı ve paket Git kapsamı dışındadır. |

Tarayıcı ve derleme gözlemleri bu incelemede elde edildi. Otomatik test dosyaları ilk üç satırı kapsar. Python kontrollerinde mevcut yerel paketler kullanıldı. Temiz bir bilgisayarda pip ile ilk indirme sınanmadı.

## Fiziksel cihazda kontrol listesi

Aşağıdaki satırları yalnızca ilgili denemeyi yaptıktan sonra işaretleyin. Telefon modeli, Android sürümü ve test tarihini gerçek cihaz kaydına ekleyin.

- [ ] İki dakika sonrasına tek seferlik alarm kur. Ekranı kilitle. Bildirim, ses ve kamera açılışını ayrı ayrı kaydet.
- [ ] Tamamlanmış bir hareketin sayacı bir artırdığını ve yarım hareketin sayılmadığını her egzersizde kontrol et.
- [ ] Hedef pozda bekle, ardından bir saniyeden uzun süre kadrajdan çık. Bekleme veya kayıp tek başına tekrar üretmemeli.
- [ ] Hedef tamamlanınca ses ve kameranın durduğunu, ayrı bir denemede acil durdurmanın çalıştığını kontrol et.
- [ ] Gün seçimi, seçilen müziğin çalması ve çakışan iki alarmın görev sırasını dene.
- [ ] Aynı özel ağda bilgisayara bağlan. Panelde iskelet ve maskeyi gözle. Bağlantıyı kesince telefon saymaya devam etmeli.

## Ölçüm şablonu

Her satırda aynı hareket ve aynı ortam için önceden etiketlediğiniz denemeleri kullanın. Her deneme bir tam hareket veya tek yarım hareket içersin. Sonuçları sayacı gözleyerek yazın. Kadraja girilemeyen denemeleri ayrıca not edin.

| Hareket | Işık ve açı | Tam deneme | Sayılan tam | Yarım deneme | Yanlış sayılan yarım |
|---|---|---:|---:|---:|---:|
| Kolları kaldır | — | — | — | — | — |
| Squat | — | — | — | — | — |
| Diz çek | — | — | — | — | — |
| Yıldız açışı | — | — | — | — | — |

Tam hareket kabul oranı = sayılan tam / tam deneme. Yarım hareket yanlış kabul oranı = yanlış sayılan yarım / yarım deneme. Payda sıfırsa oran hesaplamayın. Kişilerin görüntülerini veya özel cihaz bilgilerini depoya eklemeyin.
