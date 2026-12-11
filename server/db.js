'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./security');

const DEFAULT_DB_PATH = path.join(__dirname, 'data', 'ikcu_tiyatro.sqlite');

function isoOffset({ days = 0, hours = 0, minutes = 0 } = {}) {
  const ms =
    Date.now() +
    days * 24 * 60 * 60 * 1000 +
    hours * 60 * 60 * 1000 +
    minutes * 60 * 1000;
  return new Date(ms).toISOString();
}

function createSchema(db) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      student_number TEXT,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('MEMBER', 'ADMIN')),
      stage_title TEXT NOT NULL DEFAULT 'Yeni Dönem Üyesi',
      team_unit TEXT NOT NULL DEFAULT 'Oyuncu',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rehearsals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      act_scene TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      mandatory INTEGER NOT NULL DEFAULT 1,
      rehearsal_type TEXT NOT NULL DEFAULT 'REHEARSAL' CHECK (rehearsal_type IN ('REHEARSAL', 'WORKSHOP')),
      status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('ACTIVE', 'SCHEDULED', 'COMPLETED')),
      notes TEXT NOT NULL DEFAULT '',
      created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_by_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (event_type IN ('STAGE_PLAY', 'WORKSHOP', 'AUDITION')),
      created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_by_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('CAST', 'COSTUME', 'STAGE_NOTE', 'GENERAL')),
      pinned INTEGER NOT NULL DEFAULT 0,
      image_url TEXT,
      created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rehearsal_id INTEGER NOT NULL REFERENCES rehearsals(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('PRESENT', 'EXCUSED', 'ABSENT')),
      scanned_at TEXT NOT NULL,
      scanned_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      scanned_by_name TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      UNIQUE(user_id, rehearsal_id)
    );

    CREATE TABLE IF NOT EXISTS materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      content_preview TEXT NOT NULL DEFAULT '',
      file_url TEXT NOT NULL DEFAULT '',
      file_type TEXT NOT NULL CHECK (file_type IN ('PDF', 'SCRIPT', 'NOTE')),
      category TEXT NOT NULL CHECK (category IN ('DICTION', 'ACTING', 'SCRIPT', 'STAGE_TECH')),
      uploaded_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      uploaded_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_text TEXT NOT NULL,
      points INTEGER NOT NULL DEFAULT 20
    );

    CREATE TABLE IF NOT EXISTS quiz_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
      option_text TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      total_score INTEGER NOT NULL,
      max_score INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      subject TEXT NOT NULL,
      content TEXT NOT NULL,
      anonymous INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
}

function seedDatabase(db) {
  const { cnt } = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  if (cnt > 0) return;

  db.exec('BEGIN');
  try {
    const insertUser = db.prepare(`
      INSERT INTO users (
        email, password_hash, full_name, student_number, phone,
        role, stage_title, team_unit, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const seedUsers = [
      {
        email: 'admin@ikcu.edu.tr',
        passwordHash: hashPassword('Admin123!'),
        fullName: 'Kerem Soylu',
        studentNumber: 'IKCU-ADM-01',
        phone: '+90 532 100 0101',
        role: 'ADMIN',
        stageTitle: 'Genel Sanat Yönetmeni',
        teamUnit: 'Reji Masası',
        createdAt: isoOffset({ days: -90 }),
      },
      {
        email: 'zeynep@ikcu.edu.tr',
        passwordHash: hashPassword('Zeynep123!'),
        fullName: 'Zeynep Yılmaz',
        studentNumber: '210101045',
        phone: '+90 533 204 4512',
        role: 'MEMBER',
        stageTitle: 'Repertuar Dönemi • Aktif Oyuncu',
        teamUnit: 'Oyuncu',
        createdAt: isoOffset({ days: -60 }),
      },
      {
        email: 'elif@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Elif Aydın',
        studentNumber: '210102018',
        phone: '+90 534 310 1122',
        role: 'MEMBER',
        stageTitle: 'Karakter: Ophelia',
        teamUnit: 'Oyuncu',
        createdAt: isoOffset({ days: -58 }),
      },
      {
        email: 'burak@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Burak Kaya',
        studentNumber: '210103027',
        phone: '+90 535 412 3344',
        role: 'MEMBER',
        stageTitle: 'Karakter: Hamlet',
        teamUnit: 'Oyuncu',
        createdAt: isoOffset({ days: -55 }),
      },
      {
        email: 'selin@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Selin Yıldız',
        studentNumber: '220201014',
        phone: '+90 536 518 5566',
        role: 'MEMBER',
        stageTitle: 'Işık & Ses Masası',
        teamUnit: 'Işık & Ses',
        createdAt: isoOffset({ days: -50 }),
      },
      {
        email: 'mert@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Mert Demir',
        studentNumber: '200401009',
        phone: '+90 537 620 7788',
        role: 'MEMBER',
        stageTitle: 'Sahne Amiri & Dekor',
        teamUnit: 'Dekor & Teknik',
        createdAt: isoOffset({ days: -48 }),
      },
      {
        email: 'ceren@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Ceren Aksoy',
        studentNumber: '220105033',
        phone: '+90 538 725 9900',
        role: 'MEMBER',
        stageTitle: 'Kostüm & Aksesuar',
        teamUnit: 'Dekor & Teknik',
        createdAt: isoOffset({ days: -45 }),
      },
      {
        email: 'deniz@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Deniz Arslan',
        studentNumber: '210304051',
        phone: '+90 539 830 1213',
        role: 'MEMBER',
        stageTitle: 'Karakter: Horatio',
        teamUnit: 'Oyuncu',
        createdAt: isoOffset({ days: -40 }),
      },
      {
        email: 'ece@ikcu.edu.tr',
        passwordHash: hashPassword('Tiyatro123!'),
        fullName: 'Ece Korkmaz',
        studentNumber: '230101062',
        phone: '+90 541 935 1415',
        role: 'MEMBER',
        stageTitle: 'Reji Asistanı',
        teamUnit: 'Reji Masası',
        createdAt: isoOffset({ days: -35 }),
      },
    ];

    for (const u of seedUsers) {
      insertUser.run(
        u.email,
        u.passwordHash,
        u.fullName,
        u.studentNumber,
        u.phone,
        u.role,
        u.stageTitle,
        u.teamUnit,
        u.createdAt
      );
    }

    const insertRehearsal = db.prepare(`
      INSERT INTO rehearsals (
        title, act_scene, description, location, start_time, end_time,
        mandatory, rehearsal_type, status, notes, created_by_id, created_by_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Kerem Soylu')
    `);

    const seedRehearsals = [
      // #1 Active Rehearsal (starting in 1 hour, 3h duration)
      {
        title: 'Sahne Oyunu Genel Provası',
        actScene: 'Lüküs Hayat • 2. Perde',
        description:
          'Ana sahnede tüm kadro ile 2. perde kesintisiz akış, müzik geçişleri ve ışık küplerinin senkronizasyon provası.',
        location: 'Ana Sahne (Salon A)',
        startTime: isoOffset({ hours: 1 }),
        endTime: isoOffset({ hours: 4 }),
        mandatory: 1,
        rehearsalType: 'REHEARSAL',
        status: 'ACTIVE',
        notes:
          'Provadan 15 dakika önce kostüm ve yaka mikrofonu kontrolleri için kuliste hazır olunması gerekmektedir.',
      },
      // #2 Scheduled Workshop (+3 days)
      {
        title: 'Sahne Analizi & Diksiyon',
        actScene: 'Perde I · Sahne 1-2',
        description:
          'Diyafram nefesi, tonlama ve 1. perde açılış repliklerinin ritim çalışması.',
        location: 'Stüdyo B',
        startTime: isoOffset({ days: 3, hours: 2 }),
        endTime: isoOffset({ days: 3, hours: 4 }),
        mandatory: 0,
        rehearsalType: 'WORKSHOP',
        status: 'SCHEDULED',
        notes: 'Rahat prova kıyafeti, su şişesi ve kurşun kalem getiriniz.',
      },
      // #3 Scheduled Mandatory Rehearsal (+5 days)
      {
        title: 'Genel Prova & Işık Provası',
        actScene: 'Perde I · Sahne 2-4',
        description:
          'Sahne arkası dekor değişimleri, takip spotları ve final selamlama trafiğinin sabitlenmesi.',
        location: 'Ana Sahne (Salon A)',
        startTime: isoOffset({ days: 5, hours: 1 }),
        endTime: isoOffset({ days: 5, hours: 4 }),
        mandatory: 1,
        rehearsalType: 'REHEARSAL',
        status: 'SCHEDULED',
        notes: 'Teknik ekip ve ışık masası provadan 30 dakika önce salonda olacaktır.',
      },
      // #4 Completed (-18 days)
      {
        title: 'Okuma Provası — I. Perde',
        actScene: 'Lüküs Hayat • 1. Perde',
        description:
          'Masa başı metin çözümlemesi, karakter motivasyonları ve tempo okuması.',
        location: 'Stüdyo B',
        startTime: isoOffset({ days: -18, hours: -3 }),
        endTime: isoOffset({ days: -18 }),
        mandatory: 1,
        rehearsalType: 'REHEARSAL',
        status: 'COMPLETED',
        notes: 'Tüm karakter notları reji defterine işlendi.',
      },
      // #5 Completed (-13 days)
      {
        title: 'Mizanpaj & Sahne Trafiği',
        actScene: 'Lüküs Hayat • 1. Perde Sahne 3',
        description:
          'Giriş-çıkış kapılarının belirlenmesi ve sahne önü blokaj yerleşimi.',
        location: 'Ana Sahne (Salon A)',
        startTime: isoOffset({ days: -13, hours: -3 }),
        endTime: isoOffset({ days: -13 }),
        mandatory: 1,
        rehearsalType: 'REHEARSAL',
        status: 'COMPLETED',
        notes: 'Dekor bantları sahne zeminine yerleştirildi.',
      },
      // #6 Completed (-8 days)
      {
        title: 'Beden Dili & Doğaçlama Atölyesi',
        actScene: 'Hareket & Ritim',
        description:
          'Partner uyumu, sahne enerjisi ve doğaçlama geçiş egzersizleri.',
        location: 'Stüdyo B',
        startTime: isoOffset({ days: -8, hours: -2 }),
        endTime: isoOffset({ days: -8 }),
        mandatory: 0,
        rehearsalType: 'WORKSHOP',
        status: 'COMPLETED',
        notes: 'Isınma egzersizleri başarıyla tamamlandı.',
      },
      // #7 Completed (-3 days)
      {
        title: 'Kostümlü 1. Perde Akışı',
        actScene: 'Lüküs Hayat • 1. Perde Final',
        description:
          'Kostüm değişim sürelerinin ölçümü ve kesintisiz 1. perde akışı.',
        location: 'Ana Sahne (Salon A)',
        startTime: isoOffset({ days: -3, hours: -3 }),
        endTime: isoOffset({ days: -3 }),
        mandatory: 1,
        rehearsalType: 'REHEARSAL',
        status: 'COMPLETED',
        notes: 'Kulis ışıklandırması prömiyer düzenine alındı.',
      },
    ];

    for (const r of seedRehearsals) {
      insertRehearsal.run(
        r.title,
        r.actScene,
        r.description,
        r.location,
        r.startTime,
        r.endTime,
        r.mandatory,
        r.rehearsalType,
        r.status,
        r.notes
      );
    }

    // Seed Attendance
    const insertAttendance = db.prepare(`
      INSERT INTO attendance (
        user_id, rehearsal_id, status, scanned_at, scanned_by_id, scanned_by_name, notes
      ) VALUES (?, ?, ?, ?, 1, 'Kerem Soylu', ?)
    `);

    // Rehearsal #1 (ACTIVE): Pre-seed Elif (3), Burak (4), Selin (5) as PRESENT, Ceren (7) as EXCUSED.
    // IMPORTANT: Do NOT pre-seed Zeynep (id=2) on Rehearsal #1!
    insertAttendance.run(3, 1, 'PRESENT', isoOffset({ minutes: -25 }), 'QR yoklama ile giriş');
    insertAttendance.run(4, 1, 'PRESENT', isoOffset({ minutes: -22 }), 'QR yoklama ile giriş');
    insertAttendance.run(5, 1, 'PRESENT', isoOffset({ minutes: -18 }), 'Işık masası erken hazırlık');
    insertAttendance.run(7, 1, 'EXCUSED', isoOffset({ minutes: -15 }), 'Kostüm atölyesi teslimatı');

    // Past Completed Rehearsals #4..#7 across cast (1..9)
    // Zeynep (id=2): 3 PRESENT (#4, #5, #7) + 1 EXCUSED (#6)
    const pastMatrix = {
      4: {
        1: 'PRESENT',
        2: 'PRESENT',
        3: 'PRESENT',
        4: 'PRESENT',
        5: 'PRESENT',
        6: 'PRESENT',
        7: 'EXCUSED',
        8: 'PRESENT',
        9: 'PRESENT',
      },
      5: {
        1: 'PRESENT',
        2: 'PRESENT',
        3: 'PRESENT',
        4: 'ABSENT',
        5: 'PRESENT',
        6: 'PRESENT',
        7: 'PRESENT',
        8: 'PRESENT',
        9: 'EXCUSED',
      },
      6: {
        1: 'PRESENT',
        2: 'EXCUSED',
        3: 'PRESENT',
        4: 'PRESENT',
        5: 'ABSENT',
        6: 'EXCUSED',
        7: 'PRESENT',
        8: 'ABSENT',
        9: 'PRESENT',
      },
      7: {
        1: 'PRESENT',
        2: 'PRESENT',
        3: 'PRESENT',
        4: 'PRESENT',
        5: 'PRESENT',
        6: 'PRESENT',
        7: 'PRESENT',
        8: 'EXCUSED',
        9: 'PRESENT',
      },
    };

    const rehearsalDaysAgo = { 4: -18, 5: -13, 6: -8, 7: -3 };
    for (const [rehIdStr, statuses] of Object.entries(pastMatrix)) {
      const rehId = Number(rehIdStr);
      const dayOffset = rehearsalDaysAgo[rehId];
      for (const [uidStr, status] of Object.entries(statuses)) {
        const uid = Number(uidStr);
        const note =
          status === 'PRESENT'
            ? 'Yoklama onaylandı'
            : status === 'EXCUSED'
            ? 'Sınav / fakülte mazereti onaylı'
            : 'Katılım sağlanamadı';
        insertAttendance.run(
          uid,
          rehId,
          status,
          isoOffset({ days: dayOffset, minutes: -5 }),
          note
        );
      }
    }

    // Seed Events (3 items: STAGE_PLAY, WORKSHOP, AUDITION)
    const insertEvent = db.prepare(`
      INSERT INTO events (
        title, description, location, start_time, end_time, event_type, created_by_id, created_by_name
      ) VALUES (?, ?, ?, ?, ?, ?, 1, 'Kerem Soylu')
    `);

    insertEvent.run(
      'Lüküs Hayat — Bahar Prömiyeri',
      'İKÇÜ Tiyatro Topluluğu bahar sezonu büyük sahne gösterimi. Tüm üniversite mensuplarına açıktır.',
      'İKÇÜ Merkezi Konferans Salonu',
      isoOffset({ days: 14, hours: 3 }),
      isoOffset({ days: 14, hours: 5 }),
      'STAGE_PLAY'
    );
    insertEvent.run(
      'Stanislavski Yöntemi ile Rol İnşası',
      'Konuk yönetmen eşliğinde duygu belleği, eylem analizi ve sahne içi odaklanma atölyesi.',
      'Stüdyo B',
      isoOffset({ days: 7, hours: 1 }),
      isoOffset({ days: 7, hours: 4 }),
      'WORKSHOP'
    );
    insertEvent.run(
      'Yeni Dönem Sahne & Teknik Ekip Seçmeleri',
      'Güz sezonu prodüksiyonları için oyuncu, ışık-ses operatörü ve dekor ekibi tanışma seçmeleri.',
      'Ana Sahne (Salon A)',
      isoOffset({ days: 21, hours: 2 }),
      isoOffset({ days: 21, hours: 6 }),
      'AUDITION'
    );

    // Seed Announcements (4 items across CAST pinned, COSTUME, STAGE_NOTE, GENERAL)
    const insertAnnouncement = db.prepare(`
      INSERT INTO announcements (
        title, summary, content, category, pinned, image_url, created_by_id, created_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, 'Kerem Soylu', ?)
    `);

    insertAnnouncement.run(
      'Bahar Dönemi Ana Kadro & Sahne Takvimi',
      'Lüküs Hayat 2. perde genel prova saatleri ve prömiyer öncesi son hafta disiplin kuralları güncellendi.',
      'Değerli İKÇÜ Tiyatro Topluluğu üyeleri,\n\nPrömiyer öncesi son prova haftasına girmiş bulunuyoruz. Ana Sahne (Salon A) provalarında tüm oyuncuların başlangıç saatinden en az 15 dakika önce kuliste hazır bulunması ve QR yoklama ekranını aktif etmesi gerekmektedir.\n\nReji masası ile mazeret bildirimleri provadan en geç 4 saat önce iletilmelidir.',
      'CAST',
      1,
      '/assets/stage-curtain.jpg',
      isoOffset({ hours: -6 })
    );

    insertAnnouncement.run(
      'Lüküs Hayat Kostüm Ölçümleri ve Kulis Düzeni',
      'Dönem kostümleri ve aksesuar teslimatları için Çarşamba günü kulis provası yapılacaktır.',
      '2. perde balo sahnesi kostümlerinin son ütü ve ölçü kontrolleri Ceren Aksoy koordinasyonunda gerçekleştirilecektir. Oyuncularımızın kendi sahne ayakkabılarını provaya getirmeleri önemle rica olunur.',
      'COSTUME',
      0,
      null,
      isoOffset({ days: -1 })
    );

    insertAnnouncement.run(
      'Salon A Teknik Ekip Hazırlığı',
      'Işık küpleri, kulis telsiz frekansları ve dekor raylarının kontrolü hakkında teknik bilgilendirme.',
      'Ana Sahne ışık köprüsü ve ses masası kalibrasyonu Selin Yıldız ve Mert Demir gözetiminde saat 17:00 itibarıyla başlayacaktır. Dekor taşıma esnasında sahne güvenlik şeritlerine dikkat edilmelidir.',
      'STAGE_NOTE',
      0,
      null,
      isoOffset({ days: -2 })
    );

    insertAnnouncement.run(
      'Topluluk Kütüphanesi & Haftalık Diksiyon Çalışmaları',
      'Yeni eklenen PDF diksiyon föyleri ve tirat metinleri Kulüp Merkezi > Materyaller bölümünde yayında.',
      'Bu hafta itibarıyla stüdyo dışı bireysel çalışmalar için nefes egzersizi föyleri ve Hamlet/Lüküs Hayat sahne notları dijital arşive eklenmiştir. Çalışma öncesi ses ısıtma yönergelerini inceleyebilirsiniz.',
      'GENERAL',
      0,
      null,
      isoOffset({ days: -4 })
    );

    // Seed Materials (4 items across DICTION, ACTING, SCRIPT, STAGE_TECH)
    const insertMaterial = db.prepare(`
      INSERT INTO materials (
        title, description, content_preview, file_url, file_type, category, uploaded_by_id, uploaded_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, 'Kerem Soylu', ?)
    `);

    insertMaterial.run(
      'Nefes Kontrolü ve Artikülasyon Egzersizleri',
      'Sahne üzerinde güçlü ses projeksiyonu için diyafram nefesi, dudak tembelliğini gideren tekerlemeler ve duraklama teknikleri.',
      '1. BÖLÜM: DİYAFRAM FARKINDALIĞI\nSırt üstü düz bir zemine uzanın ve bir elinizi göğsünüze, diğer elinizi karnınızın üst kısmına yerleştirin. Burundan 4 saniyede derin nefes alın; yalnızca karnınızdaki elin yükseldiğinden emin olun. 4 saniye nefesi tutun ve 8 saniyede kontrollü bir "sss" sesiyle nefesi boşaltın.\n\n2. BÖLÜM: ARTİKÜLASYON VE VURGU\nKalem egzersizi ile dudak ve dil kaslarını ısıttıktan sonra "Şu köşe yaz köşesi, şu köşe kış köşesi" ve "Bir tarlaya kemeken ekmişler" tekerlemelerini önce yavaş ve net, ardından tempo artırarak tekrarlayın.\n\n3. BÖLÜM: SAHNE PROJEKSİYONU\nSesi boğazdan zorlamak yerine maske bölgesinde (elmacık kemikleri ve burun kökü) tınlatarak salonun en arka sırasına ulaşmayı hedefleyin.',
      '/materials/diksyon-nefesi.pdf',
      'PDF',
      'DICTION',
      isoOffset({ days: -12 })
    );

    insertMaterial.run(
      'Sahne Varlığı ve Odaklanma Teknikleri',
      'Stanislavski sisteminde "Amaç-Eylem", "Verili Koşullar" ve partnerle göz teması üzerinden sahne enerjisini diri tutma rehberi.',
      'SAHNEDE ANDA KALMAK\nOyuncunun sahnedeki en temel görevi, bir sonraki repliğini beklemek değil; partnerinin sözünü ve beden dilini ilk kez duyuyormuş gibi dinlemektir. Aktif dinleme, sahne üzerindeki gerilimi ve inandırıcılığı doğal biçimde besler.\n\nVERİLİ KOŞULLAR ANALİZİ\nHer sahneye girmeden önce şu dört soruyu yanıtlayın:\n• Neredeyim ve fiziksel çevrem nasıl?\n• Buraya az önce nereden geldim?\n• Karşımdaki kişiden ne elde etmek istiyorum?\n• Amacıma ulaşmamı engelleyen en büyük engel nedir?\n\nBu yanıtlar, yürüyüşünüzün temposunu ve ses tonunuzun rengini kendiliğinden belirleyecektir.',
      '/materials/oyunculuk-odak.note',
      'NOTE',
      'ACTING',
      isoOffset({ days: -9 })
    );

    insertMaterial.run(
      'Lüküs Hayat — Uyarlama Sahne Metni (1. & 2. Perde)',
      'İKÇÜ Tiyatro Topluluğu bahar dönemi prodüksiyonu için güncellenmiş reji notlu sahne metni ve ışık giriş işaretleri.',
      'İKİNCİ PERDE — BALO SALONU SAHNESİ\n(Sahne loş mavi ambiyansla açılır. Orkestra çukurundan hafif vals teması yükselir. Rıza ve Fıstık kulis sağından hızlı adımlarla girerler.)\n\nRIZA: (Fısıldayarak, etrafı süzerek) Aman dikkat et, bu smokinin yakası az kalsın avizeye takılıyordu!\nFISTIK: (Papyonunu düzelterek) Merak etme ağabey, bu akşam herkes bizim cemiyetin en has beyefendisi olduğumuzu sanacak.\n\n[IŞIK KÜPÜ #14 — Sıcak altın spot merkez alana açılır. Müzik temposu yükselir.]\n\nZEHRA: (Merdiven başından iner, elindeki yelpazeyi zarifçe kapatır) Hoş geldiniz beyefendiler, balomuzu şereflendirdiniz.',
      '/materials/lukus-hayat-metin.pdf',
      'SCRIPT',
      'SCRIPT',
      isoOffset({ days: -6 })
    );

    insertMaterial.run(
      'Ana Sahne Işık Planı ve Küp Akış Rehberi',
      'Salon A dimmer kanalları, ön cephe yıkama ışıkları, takip spotu koordinasyonu ve acil durum kulis güvenlik prosedürü.',
      'SALON A IŞIK KÖPRÜSÜ DÜZENİ\n• Kanal 1-4: Ön Cephe Sıcak Yıkama (3200K Fresnel)\n• Kanal 5-8: Arka Fon Siklorama RGBW LED Bar\n• Kanal 9-12: Yan Çapraz Soğuk Vurgu (5600K Profil)\n\nSAHNE GEÇİŞ KURALI\nBlackout (kararma) anlarında sahne amiri kulis fenerini yalnızca yere doğrultmalı, dekor taşıma ekibi fosforlu bant ile işaretlenmiş yoldan ilerlemelidir. Her küp geçişi reji asistanının "Hazır — Git!" komutuyla eş zamanlı uygulanır.',
      '/materials/salon-a-isik-plani.pdf',
      'PDF',
      'STAGE_TECH',
      isoOffset({ days: -3 })
    );

    // Seed Quiz Questions (5 questions x 4 options)
    const insertQuestion = db.prepare(
      'INSERT INTO quiz_questions (question_text, points) VALUES (?, ?)'
    );
    const insertOption = db.prepare(
      'INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)'
    );

    const quizData = [
      {
        questionText:
          'Türk tiyatrosunun klasikleri arasında yer alan "Lüküs Hayat" operetinin bestecisi ve libretto yazarı ikilisi kimdir?',
        points: 20,
        options: [
          { text: 'Cemal Reşit Rey & Ekrem Reşit Rey', correct: true },
          { text: 'Haldun Taner & Yalçın Tura', correct: false },
          { text: 'Muhsin Ertuğrul & Nazım Hikmet', correct: false },
          { text: 'Turgut Özakman & Muammer Sun', correct: false },
        ],
      },
      {
        questionText:
          'Epik tiyatronun kuramcısı olarak bilinen ve "Yabancılaştırma Efekti" kavramını geliştiren oyun yazarı kimdir?',
        points: 20,
        options: [
          { text: 'Konstantin Stanislavski', correct: false },
          { text: 'Bertolt Brecht', correct: true },
          { text: 'Anton Çehov', correct: false },
          { text: 'Henrik Ibsen', correct: false },
        ],
      },
      {
        questionText:
          'Geleneksel Türk tiyatrosunda doğaçlamaya dayanan, Pişekâr ile Kavuklu ekseninde meydanda oynanan tür hangisidir?',
        points: 20,
        options: [
          { text: 'Karagöz', correct: false },
          { text: 'Meddah', correct: false },
          { text: 'Orta Oyunu', correct: true },
          { text: 'Tuluat Opereti', correct: false },
        ],
      },
      {
        questionText:
          'Tiyatro terminolojisinde "Sahne Sağı" (Stage Right) ve "Sahne Solu" (Stage Left) yönleri hangi bakış açısına göre belirlenir?',
        points: 20,
        options: [
          { text: 'Seyircinin salondan sahneye baktığı yön', correct: false },
          { text: 'Oyuncunun sahneden seyirciye baktığı yön', correct: true },
          { text: 'Yönetmenin reji masasından baktığı yön', correct: false },
          { text: 'Işık teknisyeninin kabinden baktığı yön', correct: false },
        ],
      },
      {
        questionText:
          'William Shakespeare\'in "Hamlet" tragedyasında geçen "Olmak ya da olmamak" tiradı oyunun hangi bölümünde yer alır?',
        points: 20,
        options: [
          { text: '1. Perde, 2. Sahne', correct: false },
          { text: '2. Perde, 4. Sahne', correct: false },
          { text: '3. Perde, 1. Sahne', correct: true },
          { text: '5. Perde, 2. Sahne', correct: false },
        ],
      },
    ];

    for (const q of quizData) {
      const qRes = insertQuestion.run(q.questionText, q.points);
      const questionId = Number(qRes.lastInsertRowid);
      for (const opt of q.options) {
        insertOption.run(questionId, opt.text, opt.correct ? 1 : 0);
      }
    }

    // Seed Feedback (2 items: 1 anonymous, 1 named)
    const insertFeedback = db.prepare(`
      INSERT INTO feedback (user_id, subject, content, anonymous, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertFeedback.run(
      2,
      'Kulis Isıtma ve Su İstasyonu Talebi',
      'Akşam saatlerindeki uzun genel provalarda kulis koridoru oldukça serin oluyor. Prova öncesi içme suyu takviyesi ve kulis ısıtmasının erken açılması çok iyi olur.',
      1,
      isoOffset({ days: -2 })
    );
    insertFeedback.run(
      3,
      'Işık Geçişleri İçin Kulis Yönlendirmesi',
      '2. perde girişlerinde kulis kapısının yanında küçük bir mavi uyarı lambası olursa sahne ekibi müzik işaretini kaçırmadan hazırlanabilir.',
      0,
      isoOffset({ days: -1 })
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

/**
 * Initializes the SQLite database schema and seeds initial theater club data if empty.
 * @param {string} [dbPath]
 * @returns {DatabaseSync}
 */
function initDb(dbPath = DEFAULT_DB_PATH) {
  const targetPath = dbPath || DEFAULT_DB_PATH;
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  createSchema(db);
  seedDatabase(db);
  return db;
}

module.exports = {
  DEFAULT_DB_PATH,
  initDb,
};
