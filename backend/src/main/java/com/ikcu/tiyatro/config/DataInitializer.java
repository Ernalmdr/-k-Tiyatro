package com.ikcu.tiyatro.config;

import com.ikcu.tiyatro.model.*;
import com.ikcu.tiyatro.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RehearsalRepository rehearsalRepository;
    private final EventRepository eventRepository;
    private final EducationalMaterialRepository materialRepository;
    private final QuizQuestionRepository quizQuestionRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Veritabanında kayıtlı kullanıcılar mevcut. Başlangıç tohum verisi atlanıyor.");
            return;
        }

        log.info("Veritabanı boş. İKÇÜ Tiyatro başlangıç tohum verileri oluşturuluyor...");

        // 1. Yönetici Hesabı
        User admin = User.builder()
                .email("admin@ikcu.edu.tr")
                .passwordHash(passwordEncoder.encode("Admin123!"))
                .fullName("Topluluk Yöneticisi")
                .studentNumber("IKCU-ADM-01")
                .phone("+90 555 111 2233")
                .role(Role.ADMIN)
                .active(true)
                .build();
        userRepository.save(admin);

        // 2. Örnek Üye Hesabı (Tasarım referansındaki Zeynep)
        User memberZeynep = User.builder()
                .email("zeynep@ikcu.edu.tr")
                .passwordHash(passwordEncoder.encode("Zeynep123!"))
                .fullName("Zeynep Yılmaz")
                .studentNumber("210101045")
                .phone("+90 532 999 8877")
                .role(Role.MEMBER)
                .active(true)
                .build();
        userRepository.save(memberZeynep);

        // 3. Örnek Provalar
        Rehearsal rehearsal1 = Rehearsal.builder()
                .title("Sahne Oyunu Genel Provası")
                .description("Salonu A (Ana Sahne Kulisi) • 2. Perde Akışı ve Işık/Ses Senkronizasyonu")
                .location("Salonu A (Ana Sahne Kulisi)")
                .startTime(OffsetDateTime.now().plusHours(1))
                .endTime(OffsetDateTime.now().plusHours(4))
                .mandatory(true)
                .status(RehearsalStatus.ACTIVE)
                .notes("Tüm ana kadronun kostüm ve aksesuarlarıyla hazır bulunması zorunludur.")
                .createdBy(admin)
                .build();
        rehearsalRepository.save(rehearsal1);

        Rehearsal rehearsal2 = Rehearsal.builder()
                .title("Reji ve Diksiyon Çalışması")
                .description("1. Perde diyalogları ve sahne yerleşimi")
                .location("Prova Salonu 2")
                .startTime(OffsetDateTime.now().plusDays(2).withHour(17).withMinute(0))
                .endTime(OffsetDateTime.now().plusDays(2).withHour(20).withMinute(0))
                .mandatory(false)
                .status(RehearsalStatus.SCHEDULED)
                .notes("Teknik ekip için katılım opsiyoneldir.")
                .createdBy(admin)
                .build();
        rehearsalRepository.save(rehearsal2);

        // 4. Örnek Etkinlikler
        Event event1 = Event.builder()
                .title("Bahar Tiyatro Festivali Açılış Oyunu")
                .description("İKÇÜ Tiyatro Topluluğu sezon açılış oyunu: 'Lüküs Hayat'. Tüm üniversiteye açık ve ücretsizdir.")
                .location("İKÇÜ Konferans Salonu")
                .startTime(OffsetDateTime.now().plusDays(5).withHour(19).withMinute(30))
                .endTime(OffsetDateTime.now().plusDays(5).withHour(22).withMinute(0))
                .eventType("STAGE_PLAY")
                .createdBy(admin)
                .build();
        eventRepository.save(event1);

        Event event2 = Event.builder()
                .title("Sahne Duruşu ve Beden Dili Atölyesi")
                .description("Konuk Devlet Tiyatrosu sanatçıları ile interaktif fiziksel tiyatro ve mimik atölyesi.")
                .location("Cep Sahnesi")
                .startTime(OffsetDateTime.now().plusDays(8).withHour(14).withMinute(0))
                .endTime(OffsetDateTime.now().plusDays(8).withHour(17).withMinute(0))
                .eventType("WORKSHOP")
                .createdBy(admin)
                .build();
        eventRepository.save(event2);

        // 5. Eğitim Materyalleri
        EducationalMaterial mat1 = EducationalMaterial.builder()
                .title("Oyunculukta Diksiyon ve Nefes Egzersizleri")
                .description("Sahne öncesi diyafram nefesi, artikülasyon ve fonetik çalışma rehberi.")
                .fileUrl("https://example.com/materials/diksiyon_egzersizleri.pdf")
                .fileType("PDF")
                .category("DICTION")
                .uploadedBy(admin)
                .build();
        materialRepository.save(mat1);

        EducationalMaterial mat2 = EducationalMaterial.builder()
                .title("Stanislavski Metodu ve Karakter Çözümlemesi")
                .description("Karakter analizi, duygu belleği ve motivasyon oluşturma ders notları.")
                .fileUrl("https://example.com/materials/stanislavski_metodu.pdf")
                .fileType("PDF")
                .category("ACTING")
                .uploadedBy(admin)
                .build();
        materialRepository.save(mat2);

        // 6. Tiyatro Bilgi Yarışması Soruları
        QuizQuestion q1 = QuizQuestion.builder()
                .questionText("Türk Tiyatrosu'nun batılı anlamda sahnelenen ilk tiyatro eseri ve yazarı aşağıdakilerden hangisidir?")
                .explanation("Şinasi'nin 1859'da yazdığı 'Şair Evlenmesi' batılı anlamdaki ilk Türk tiyatro oyunudur.")
                .points(10)
                .createdBy(admin)
                .options(new ArrayList<>())
                .build();

        q1.getOptions().add(QuizOption.builder().question(q1).optionText("Şair Evlenmesi - İbrahim Şinasi").correct(true).build());
        q1.getOptions().add(QuizOption.builder().question(q1).optionText("Vatan yahut Silistre - Namık Kemal").correct(false).build());
        q1.getOptions().add(QuizOption.builder().question(q1).optionText("Çok Bilen Çok Yanılır - Recaizade Mahmut Ekrem").correct(false).build());
        q1.getOptions().add(QuizOption.builder().question(q1).optionText("Kösem Sultan - Turan Oflazoğlu").correct(false).build());
        quizQuestionRepository.save(q1);

        QuizQuestion q2 = QuizQuestion.builder()
                .questionText("Antik Yunan tiyatrosunda trajedinin babası olarak kabul edilen ve 'Zincire Vurulmuş Prometheus' eserinin yazarı kimdir?")
                .explanation("Aiskhylos (Eshilos), antik tragedyanın kurucularından kabul edilir.")
                .points(10)
                .createdBy(admin)
                .options(new ArrayList<>())
                .build();

        q2.getOptions().add(QuizOption.builder().question(q2).optionText("Sophokles").correct(false).build());
        q2.getOptions().add(QuizOption.builder().question(q2).optionText("Aiskhylos (Eshilos)").correct(true).build());
        q2.getOptions().add(QuizOption.builder().question(q2).optionText("Euripides").correct(false).build());
        q2.getOptions().add(QuizOption.builder().question(q2).optionText("Aristophanes").correct(false).build());
        quizQuestionRepository.save(q2);

        log.info("Başlangıç verileri başarıyla yüklendi:");
        log.info("Admin Hesabı: admin@ikcu.edu.tr (Şifre: Admin123!)");
        log.info("Üye Hesabı  : zeynep@ikcu.edu.tr (Şifre: Zeynep123!)");
    }
}
