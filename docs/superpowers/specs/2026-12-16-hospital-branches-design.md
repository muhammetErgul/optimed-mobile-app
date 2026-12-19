# Şube Fotoğrafları ve Bölüm Listeleri

## Amaç

Optimed mobil uygulamasındaki hastane rehberini paylaşılan şube fotoğrafları ve şubelere özel bölüm kataloglarıyla güncellemek; kullanıcıların randevuya geçmeden önce doğru şube hizmetlerini görmesini sağlamak.

## Kapsam

- Çerkezköy, Çorlu ve Kapaklı fotoğraflarını mobil uygulamada yerel asset olarak kullan.
- Mevcut hastane rehber kartlarından şube detay ekranına geçiş ekle; mevcut randevuya geçişi koru.
- Detay ekranında fotoğraf, şube bilgileri ve API'den gelen bölümleri göster; yükleniyor, hata, boş ve çevrimdışı durumlarını mevcut UI kalıplarıyla ele al.
- Prisma seed verisini ekran görüntülerindeki şube bazlı bölüm adlarıyla güncelle; tekrar çalıştırılabilirliği ve eski bölüm kayıtlarının ilişkilerini koru.
- Yeni route için erişilebilirlik ve Türkçe arayüzü koru; çeviri dosyalarını güncelle.

## Kapsam dışı

- HBYS/BizMed gerçek katalog entegrasyonu, doktor kataloğunu doğrulama ve randevu iş kurallarını değiştirme.
- Hastane adresi, telefon veya çalışma saatlerini değiştirme.
- Kullanıcının “sonraki adım” olarak belirttiği hasta yakını iş akışına henüz başlama.

## Yaklaşımlar

1. **Kart içinde açılır bölüm listesi:** Az navigasyon; uzun bölüm listeleri rehber ekranını uzatır.
2. **Şube detay ekranı (seçilen):** Kartta fotoğraf ve detay bağlantısı; bölüm listesi için ayrı, taraması kolay ekran. Mevcut katalog API'sini kullanır ve yeni veri katmanı gerektirmez.

## Kararlar ve uygulama notları

- Hastane fotoğrafları `docs/designs/screens` kaynağından mobil asset klasörüne kopyalanır; çevrimdışı kullanım için uzak URL kullanılmaz.
- Detay rotası şube koduyla çalışır ve şube kimliğini mevcut hastane kataloğundan bulup mevcut sayfalı bölüm API'sini çağırır.
- Şube-bölüm ilişkisi mevcut `Department.hospitalId` ile modellenmiştir; yeni migration gerekmez.
- Seed, görüntülerdeki bölümleri her şubeye ayrı ayrı bağlar. Yalnızca `hbysDepartmentId` değeri `hbys-dept-<şube-kodu>-` önekiyle başlayan, seed tarafından yönetilen eski kayıtlar ilişkileri silinmeden görünür katalogdan çıkarılmalıdır.
- Var olan hastane kartı arama, harita/arama ve randevu davranışları korunur.

## Kabul ölçütleri

- Rehberde üç doğru şube fotoğrafı görünür ve her karttan doğru şube detayına gidilir.
- Her detay ekranında yalnızca o şubeye ait bölümler listelenir; katalog istek hatasında yeniden deneme sunulur.
- Seed tekrar çalıştırıldığında yinelenen bölüm oluşmaz; her şubenin bölüm sayısı/adları kaynağıyla eşleşir.
- Typecheck, lint ve ilgili birim testleri başarılıdır.
