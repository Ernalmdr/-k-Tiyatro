# İKÇÜ Tiyatro Topluluk Uygulaması

İzmir Kâtip Çelebi Üniversitesi (İKÇÜ) Tiyatro Topluluğu için geliştirilmiş; üyelik, prova/etkinlik takvimi, dinamik QR yoklama, eğitim materyalleri, tiyatro bilgi yarışması ve gizlilik odaklı geri bildirim sistemini tek bir çatı altında toplayan entegre mobil ve backend platformu.

---

## 🎭 Tasarım Sistemi: "Stage Presence & Heritage"
Uygulama, klasik tiyatro sahne estetiğini modern mobil kullanıcı deneyimiyle buluşturan **Stage Presence & Heritage** tasarım sistemine sadık kalınarak geliştirilmiştir:
- **Ana Renk (Primary):** Kadife Kırmızı / Royal Burgundy (`#660B14`, `#430007`)
- **Vurgu Rengi (Secondary):** Antik Sahne Altını / Pirinç (`#C59B27`, `#FECE57`)
- **Yüzey Rengi (Surface):** Sıcak Fildişi & Parşömen (`#FAF6F0`, `#FDF9F3`)
- **Sahne Karanlığı (Stage Black):** Gece & QR Tarayıcı Arka Planı (`#120F10`)
- **Tipografi:** Başlıklarda editoryal zarafet için **Playfair Display**, içerik ve formlarda yüksek okunabilirlik için **Plus Jakarta Sans**.

---

## 🛠️ Teknoloji Yığını

| Katman | Teknoloji | Açıklama |
|---|---|---|
| **Mobil Uygulama** | Flutter 3.x & Dart | Android & iOS uyumlu, zengin animasyonlu arayüz |
| **Backend API** | Java 17, Spring Boot 3.2.x | RESTful servisler, Spring Data JPA, Hibernate |
| **Güvenlik & Yetki** | Spring Security 6 & JJWT | Stateless JWT kimlik doğrulama, RBAC |
| **Dinamik QR Doğrulama**| HMAC-SHA256 İmzalı Token | Sunucu taraflı 90 sn geçerlilik süreli dinamik yoklama |
| **Veritabanı** | PostgreSQL 16 | ACID uyumlu, `UNIQUE(user_id, rehearsal_id)` korumalı |
| **Konteyner** | Docker & Docker Compose | Tek komutla yerel PostgreSQL kurulumu |

---

## 👥 Kullanıcı Rolleri ve Güvenlik Kuralları

Sistemde yalnızca iki rol bulunur:
1. **Üye (`ROLE_MEMBER`):** Provaları ve etkinlikleri inceler, kendi hesabından dinamik imzalı QR üretir, eğitim dokümanlarını okur, bilgi yarışmasına katılır, geri bildirim gönderir.
2. **Yönetici (`ROLE_ADMIN`):** Prova ve etkinlik oluşturur/düzenler, üyelerin QR kodlarını tarayarak yoklamayı anında onaylar, eğitim notları ekler, geri bildirimleri inceler.

> ⚠️ **Kritik Güvenlik Kuralı:** Normal kayıt sırasında rol seçimi kullanıcıya bırakılmaz; sunucu yeni kaydolan her kullanıcıya zorunlu olarak `MEMBER` rolü atar. Yöneticilik yetkisi yalnızca sistem yöneticisi tarafından verilebilir.

---

## 🎟️ Dinamik QR Yoklama Akışı (Çift Katmanlı Koruma)

1. **Üye Ekranı:** Üye, aktif prova için "QR Kodum" ekranını açar. Backend 90 saniye geçerli, HMAC-SHA256 ile imzalanmış bir JWT token üretir (`userId`, `rehearsalId`, `exp`). Ekranda canlı geri sayım halkası çalışır.
2. **Yönetici Ekranı:** Yönetici "QR Yoklama Tara" modunu açarak üyenin telefonundaki kodu okutur.
3. **Backend Doğrulama:**
   - Token'ın kriptografik imzası ve son kullanma tarihi doğrulanır.
   - QR'daki prova ID'si ile taranan prova ID'si eşleştirilir.
   - PostgreSQL üzerinden mükerrerlik sorgulanır (`attendanceRepository.existsByUserIdAndRehearsalId`).
   - Eğer üye daha önce yoklama verdiyse `409 CONFLICT` hatası üretilir ve yeni kayıt açılmaz.
   - Geçerli ise yoklama anında kaydedilir; veritabanındaki `UNIQUE(user_id, rehearsal_id)` kısıtı yarış durumlarına (race condition) karşı son güvenceyi sağlar.

---

## 📂 Klasör Yapısı

```
stitch_creative_design_studio/
├── docker-compose.yml              # PostgreSQL yerel geliştirme konteyneri
├── README.md                       # Kapsamlı proje dokümantasyonu
│
├── backend/                        # Spring Boot 3 Backend Projesi
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/ikcu/tiyatro/
│       │   │   ├── config/         # SecurityConfig, DataInitializer
│       │   │   ├── controller/     # Auth, Rehearsal, Event, Attendance, Material, Quiz, Feedback
│       │   │   ├── dto/            # Request & Response veri transfer nesneleri
│       │   │   ├── exception/      # GlobalExceptionHandler, Custom Exceptions
│       │   │   ├── model/          # User, Rehearsal, Event, Attendance, Quiz vb. JPA Varlıkları
│       │   │   ├── repository/     # Spring Data JPA Repository'leri
│       │   │   ├── security/       # JwtTokenProvider, JwtAuthenticationFilter, CustomUserDetails
│       │   │   └── service/        # İş kuralları ve yoklama motoru
│       │   └── resources/
│       │       ├── application.yml # Yapılandırma ayarları
│       │       └── schema.sql      # Tablolar, indeksler ve UNIQUE kısıtları
│       └── test/                   # AttendanceServiceTest, AuthServiceTest
│
├── frontend/                       # Flutter Mobil Uygulaması
│   ├── pubspec.yaml
│   └── lib/
│       ├── core/
│       │   ├── constants/          # AppColors, AppTheme (Playfair & Plus Jakarta Sans)
│       │   └── services/           # ApiService (REST API ve JWT yönetimi)
│       ├── models/                 # UserModel, RehearsalModel, AttendanceModel vb.
│       ├── screens/
│       │   ├── auth/               # Login & Register Screen (Giriş & Rol Doğrulama)
│       │   ├── member/             # MemberHomeScreen, MemberQrScreen (Dinamik Sayaç)
│       │   ├── admin/              # AdminDashboardScreen, AdminQrScannerScreen
│       │   ├── calendar/           # CalendarScreen (Provalar ve Etkinlikler)
│       │   ├── materials/          # MaterialsScreen (PDF & Not Listesi)
│       │   ├── quiz/               # QuizScreen (Tiyatro Bilgi Yarışması)
│       │   └── feedback/           # FeedbackScreen (Anonimlik Korumalı)
│       └── main.dart               # Başlangıç ve rol tabanlı yönlendirme
│
└── stitch_creative_design_studio/   # Tasarım şablonları, CSS ve prototipler
```

---

## 🚀 Çalıştırma ve Kurulum Adımları

### 1. Veritabanını Başlatma (Docker)
Proje kök dizininde terminalden:
```bash
docker compose up -d postgres
```
Bu komut PostgreSQL 16'yı `5432` portunda başlatır ve `schema.sql` dosyasını otomatik olarak çalıştırır.

### 2. Backend'i Başlatma (Spring Boot)
`backend/` klasörüne geçerek:
```bash
cd backend
mvn spring-boot:run
```
veya kurulu Maven Wrapper ile:
```bash
./mvnw spring-boot:run
```
Backend `http://localhost:8080` portunda ayağa kalkar ve `DataInitializer` ile tohum verileri otomatik yüklenir.

### 3. Mobil Uygulamayı Başlatma (Flutter)
`frontend/` klasörüne geçerek:
```bash
cd frontend
flutter pub get
flutter run
```

---

## 🔑 Hazır Test Hesapları

Uygulama ilk kez ayağa kalktığında test için iki adet kullanıcı otomatik olarak oluşturulur:

| Rol | E-Posta | Şifre | Açıklama |
|---|---|---|---|
| **Yönetici (Admin)** | `admin@ikcu.edu.tr` | `Admin123!` | Tüm prova yönetimi ve QR tarama yetkisi |
| **Üye (Member)** | `zeynep@ikcu.edu.tr` | `Zeynep123!` | Prova takvimi, dinamik QR üretimi ve yarışma |

*(Giriş ekranında bu hesaplar arasında tek tıkla geçiş yapabilmeniz için hızlı test butonları yer almaktadır.)*

---

## 📡 REST API Uç Noktaları Özeti

| Metot | Uç Nokta | Yetki | Açıklama |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Herkese Açık | Üye kaydı (rol sunucu tarafından atanır) |
| `POST` | `/api/v1/auth/login` | Herkese Açık | Giriş yapıp JWT token alma |
| `GET` | `/api/v1/auth/me` | Kimlik Doğrulanmış | Aktif kullanıcı profilini getirme |
| `GET` | `/api/v1/rehearsals` | Kimlik Doğrulanmış | Prova listesi |
| `POST` | `/api/v1/rehearsals` | **YÖNETİCİ** | Yeni prova oluşturma |
| `POST` | `/api/v1/attendance/generate-qr` | Kimlik Doğrulanmış | İmzalı dinamik yoklama QR token'ı üretme |
| `POST` | `/api/v1/attendance/scan` | **YÖNETİCİ** | QR okutup yoklama kaydetme (mükerrerlik denetimli) |
| `GET` | `/api/v1/attendance/rehearsal/{id}` | **YÖNETİCİ** | Prova katılım listesi |
| `GET` | `/api/v1/materials` | Kimlik Doğrulanmış | Eğitim notları ve PDF'ler |
| `GET` | `/api/v1/quiz/questions` | Kimlik Doğrulanmış | Bilgi yarışması soruları |
| `POST` | `/api/v1/quiz/submit` | Kimlik Doğrulanmış | Yarışma cevaplarını gönderip puan hesaplama |
| `POST` | `/api/v1/feedback` | Kimlik Doğrulanmış | Geri bildirim gönderme (anonim seçeneği) |
| `GET` | `/api/v1/feedback/all` | **YÖNETİCİ** | Tüm geri bildirimleri inceleme (anonimler maskeli) |
