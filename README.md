# WakeFit | Görüntü işleme ile egzersiz doğrulama

WakeFit, alarmı kapatmak için kullanıcının seçtiği bir hareketi belirli sayıda tamamlamasını isteyen bir projedir. Görüntü işleme açısından temel soru şudur: Kamera önünde çömelmiş hâlde duran bir kişiyle bir kez çömelip yeniden doğrulan kişiyi nasıl ayırt ederiz?

WakeFit her karede vücut noktalarını belirler, ardışık kareler arasındaki piksel değişimini ölçer ve pozların sırasını izler. Örneğin squat sayacının artması için kişinin ayakta başlayıp çömelmesi ve tekrar doğrulması gerekir.

## 1. Kamera ve egzersiz sayacı

### Bilgisayarda hızlı deneme

Python 3.13 ve kamera erişimini destekleyen güncel bir tarayıcıyla proje kökünde aşağıdaki komutu çalıştırın.

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory assets
```

[Webcam denemesini açın](http://127.0.0.1:8000/). Sayfayı dosya olarak açmak yerine bu yerel adresi kullanın. Sunucuyu durdurmak için Ctrl+C tuşlarına basın. Bu deneme, egzersiz sayacını ve sesli görevi incelemek içindir. Tarayıcı sekmesi bir uyandırma alarmı zamanlamaz.

1. **Kolları kaldır** seçeneğinde tekrar sayısını 1 yapın. **Hemen dene** düğmesi ses ve kamera akışını başlatır. Kamera iznini verin.
2. Yüzünüz ve iki eliniz kadrajdayken ellerinizi omuz hizasının altında tutun. İki elinizi burnunuzun üzerine kaldırıp kısa süre bekleyin. Kollar yukarıdayken sayaç henüz artmamalıdır.
3. Ellerinizi başlangıç konumuna indirin. Tam döngü kabul edilirse tamamlanma ekranı açılır. Yarım hareketi de deneyerek farkı gözlemleyin.

### Kullanılan teknolojiler

| Bileşen | Projedeki görevi |
|---|---|
| JavaScript, HTML ve CSS | Görev seçimi, sayaç ve kullanıcı arayüzü |
| getUserMedia ve Canvas | Kameradan kare alma, hareket maskesi ve iskelet çizimi |
| MediaPipe Tasks Vision 0.10.22-rc.20250304, WebAssembly | Pose Landmarker Lite modelini cihazda çalıştırma |
| Python http.server | Web arayüzünü ve yerel model dosyalarını tarayıcıya sunma |
| Node.js | Hareket kurallarını kamera gerektirmeyen testlerle sınama |

[app.mjs](assets/app.mjs) kamera akışını ve görevleri yönetir. [engine.mjs](assets/engine.mjs) kare farkını, eklem açılarını ve tekrarları hesaplar. [coach.mjs](assets/coach.mjs) seçilen egzersizi küçük bir animasyonla gösterir. Kullanıcı dört egzersizden birini veya rastgele seçimi kullanabilir.

### 1.1 Kameradan iki ayrı veri elde etme

[app.mjs](assets/app.mjs) içindeki `camera()`, ön kameradan ideal olarak 640 × 480 görüntü ister. Gerçek çözünürlüğü cihaz belirler. Mikrofon istenmez. `frame()` iki işleme arasında en az 66 ms bırakır. Bu, sabit kare hızı garantisi vermez.

**Poz yolu.** MediaPipe Tasks Vision, WebAssembly çalışma ortamını ve yerel [Pose Landmarker Lite modelini](assets/pose.task) yükler. Pose Landmarker, CPU üzerinde VIDEO modunda `detectForVideo` ile bir kişiye kadar 33 vücut referans noktası üretir. Uygulama 2B konumları kullanır. Normalize edilmiş x ve y değerleri sırasıyla gerçek kare genişliği ve yüksekliğiyle çarpılır. Böylece açı hesapları görüntünün en boy oranını dikkate alır. İlgili noktaların görünürlük değeri 0,52'den büyük olmalı ve noktalar kadraj içinde kalmalıdır. Model doğrudan tekrar sayısı üretmez.

**Piksel yolu.** Aynı kare Canvas üzerinde 80 × 60 boyutuna küçültülür. `diff()` her piksel için aşağıdaki işlemleri uygular.

```text
G = floor((77 × R + 150 × G_yeşil + 29 × B) / 256)
M = 255, eğer |G_şimdi − G_önceki| > 24
M = 0,   diğer durumlarda
hareket oranı = değişen piksel sayısı / 4800
```

İlk görüntünün karşılaştırılacak önceki karesi yoktur ve maskesi boştur. Ortalama gri değer 30'un altındaysa ekranda karanlık uyarısı gösterilir. Bu uyarı tek başına sayımı engellemez.

### 1.2 Egzersizin kurallarını uygulama

[Counter.step()](assets/engine.mjs) seçili görevin gerektirdiği noktaları kontrol eder. Ekran koordinatında y aşağı doğru büyür. Aşağıdaki eşikler uygulamanın mevcut sezgisel kurallarıdır.

| Egzersiz | Başlangıç ve geri dönüş | Hedef poz |
|---|---|---|
| Kolları kaldır | İki bilek de kendi omzundan aşağıda ve düşey fark görüntü yüksekliğinin %6'sından büyük | İki bilek de burnun üstünde |
| Squat | Diz açısı > 155° | 40° < diz açısı < 116° |
| Diz çek | Küçük olan diz–kalça düşey farkının gövde yüksekliğine oranı > 0,52 | Aynı oran < 0,14 |
| Yıldız açışı | Kollar aşağıda ve ayak bileği açıklığının omuz açıklığına oranı < 1,10 | Bilekler burnun üstünde ve ayak açıklığı oranı > 1,45 |

Squat için geçerli kalça–diz–ayak bileği üçlüleri arasından kalça görünürlüğü yüksek taraf seçilir. Dizden kalçaya ve dizden ayak bileğine uzanan vektörler için `θ = arccos((u · v) / (‖u‖ ‖v‖))` hesaplanıp dereceye çevrilir. Yandan görüntü tercih edilir. Diz çekmede gövde yüksekliği, ortalama kalça ve omuz y değerlerinin farkıdır. Görüntü yüksekliğinin %9'unu aşmalıdır. Yıldız açışında yatay açıklıklar kullanılır ve zıplama aranmaz.

### 1.3 Tekrarı zamana göre doğrulama

```text
Başlangıç doğrulandı → Hedef doğrulandı → Başlangıca dönüldü → Karar
                            ↑                                     |
                            └───────── Yeni tekrar bekle ──────────┘
```

- Her aşamada koşulun en az 125 ms boyunca korunması gerekir. Ara karede koşul bozulursa o aşamanın bekleme süresi yeniden başlar.
- Başlangıç doğrulamasından dönüşe kadar en az 420 ms geçmelidir. Süre 12 saniyeyi aşarsa döngü başa alınır.
- Döngü sırasında en az bir karede hareket oranı 0,004'ten büyük olmalıdır. 4.800 piksel için bu en az 20 piksel demektir.
- Son geçerli pozdan sonra 850 ms'den uzun süre geçtiğinde takip sıfırlanır. Hedefte beklemek tekrar üretmez.
- Koşullar sağlanırsa sayaç bir artar. Hedef sayıda kamera akışı kapatılır ve görev sonucu kaydedilir.

### Sayaç testi ve sınırlar

```powershell
node tests/counter.mjs
```

[Bu test](tests/counter.mjs) ek npm paketi gerektirmez. Yapay eklem konumlarıyla dört egzersizin tam döngülerini, hedefte beklemeyi, poz kaybını ve hareketsiz kareleri sınar. Başarı durumunda OK 0 ile OK 3 arasındaki dört sonuç görülür. Karanlık ortam, kamera açısı ve kadraja giren başka bir kişi sonucu etkileyebilir. Testler gerçek bir kullanıcı grubunda doğruluk ölçümü değildir.

**Model ve lisans.** [MediaPipe Tasks Vision paketi](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) için [Apache 2.0 metni](LICENSE-Apache.txt) ve [Pose Landmarker Lite model kaynağı](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) verilmiştir.

## 2. OpenCV ile hareket analizi

Webcam denemesinde görülen maske, son iki karede hangi piksellerin değiştiğini gösterir. Bilgisayar paneli bu maskeyi temizler ve hareketli bölgeleri birbirinden ayırır. Tek piksel gürültüsünün ayrı bir bölge gibi sayılmasını önlemek, bu adımın amaçlarından biridir.

### Panelin kurulumu

Windows'ta proje kökünden **Başlat.cmd** dosyasını açın. İlk çalıştırmada betik bir sanal ortam oluşturur ve eksik Python paketlerini yükler. Aynı işlemleri elle yapmak için PowerShell'de şu komutları çalıştırın.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe desktop\server.py
```

[Paneli açın](http://127.0.0.1:8765/). **Webcam ile dene** bağlantısı birinci bölümdeki denemeyi ayrı sekmede çalıştırır. Bu sekme otomatik olarak panele veri göndermez. Panel canlı veriyi telefon istemcisinden bekler. Telefon olmadan görüntü işleme işlemlerini aşağıdaki Python testleriyle doğrulayabilirsiniz.

### Kütüphaneler ve maske işleme

[requirements.txt](requirements.txt) iki bağımlılığı sabitler. NumPy 2.2.6 piksel matrislerini oluşturur. opencv-python-headless 4.11.0.86 eşikleme, morfolojik filtreleme, kontur analizi, PNG kodlama ve QR üretimi sağlar. Python'un http.server ve threading modülleri yerel sunucuda kullanılır. [Panel arayüzü](desktop/panel.html) sonuçları tarayıcıda çizer.

[desktop/server.py](desktop/server.py) içindeki `process()`, Base64 olarak taşınan maskeyi NumPy ile 60 satır ve 80 sütuna dönüştürür. OpenCV'de 127 ile ikili eşikleme, 3 × 3 eliptik çekirdekle önce açma ve ardından kapama uygulanır. Açma küçük gürültüleri azaltır, kapama küçük boşlukları doldurur. Dış konturlar `RETR_EXTERNAL` ve `CHAIN_APPROX_SIMPLE` ile bulunur. Panel, konturlu PNG'yi, temiz maskenin doluluk yüzdesini, kontur sayısını, iskeleti ve hareket grafiğini gösterir.

Telefonun hareket yüzdesi ham maskeden, panelin yüzdesi temizlenmiş maskeden gelir. Bu iki sayının farklı olması beklenebilir. Kontur sayısı egzersiz tekrarı veya kişi sayısı değildir.

### Maske testleri

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

[Beş test](tests/test_panel.py) gürültü temizleme, iki ayrı bölgenin korunması, eşik değerleri, hatalı matris boyutu ve geçersiz poz verilerini sınar. Örneğin iki adet 10 × 10 piksel bloğundaki küçük bir boşluk doldurulurken köşeler temizlenir. Sonuçta 192 beyaz piksel kalır. Bu, 4.800 piksellik görüntüde %4 hareket alanı ve iki dış kontur demektir.

Paneli güvenilir bir özel ağda çalıştırın. Yerel HTTP üzerinden aktarılan veriler şifrelenmez. İşiniz bitince sunucuyu Ctrl+C ile durdurun.
