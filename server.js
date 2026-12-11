const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = 3000;
const JWT_SECRET = 'IkcuTiyatroTopluluguSecretKeyForJwtSigningMustBeVeryLongAndSecure2026';

// In-Memory Database for instant local test & demo
const db = {
  users: [
    {
      id: 1,
      email: 'admin@ikcu.edu.tr',
      password: 'Admin123!',
      fullName: 'Topluluk Yöneticisi',
      studentNumber: 'IKCU-ADM-01',
      phone: '+90 555 111 2233',
      role: 'ADMIN',
      active: true,
    },
    {
      id: 2,
      email: 'zeynep@ikcu.edu.tr',
      password: 'Zeynep123!',
      fullName: 'Zeynep Yılmaz',
      studentNumber: '210101045',
      phone: '+90 532 999 8877',
      role: 'MEMBER',
      active: true,
    },
  ],
  rehearsals: [
    {
      id: 1,
      title: 'Sahne Oyunu Genel Provası',
      description: 'Salonu A (Ana Sahne Kulisi) • 2. Perde Akışı ve Işık/Ses Senkronizasyonu',
      location: 'Salonu A (Ana Sahne Kulisi)',
      startTime: new Date(Date.now() + 3600000).toISOString(),
      endTime: new Date(Date.now() + 14400000).toISOString(),
      mandatory: true,
      status: 'ACTIVE',
      notes: 'Tüm ana kadronun kostüm ve aksesuarlarıyla hazır bulunması zorunludur.',
      createdByName: 'Topluluk Yöneticisi',
    },
    {
      id: 2,
      title: 'Reji ve Diksiyon Çalışması',
      description: '1. Perde diyalogları ve sahne yerleşimi',
      location: 'Prova Salonu 2',
      startTime: new Date(Date.now() + 172800000).toISOString(),
      endTime: new Date(Date.now() + 183600000).toISOString(),
      mandatory: false,
      status: 'SCHEDULED',
      notes: 'Teknik ekip için katılım opsiyoneldir.',
      createdByName: 'Topluluk Yöneticisi',
    },
  ],
  events: [
    {
      id: 1,
      title: 'Bahar Tiyatro Festivali Açılış Oyunu',
      description: 'İKÇÜ Tiyatro Topluluğu sezon açılış oyunu: "Lüküs Hayat"',
      location: 'İKÇÜ Konferans Salonu',
      startTime: new Date(Date.now() + 432000000).toISOString(),
      endTime: new Date(Date.now() + 442800000).toISOString(),
      eventType: 'STAGE_PLAY',
      createdByName: 'Topluluk Yöneticisi',
    },
    {
      id: 2,
      title: 'Sahne Duruşu ve Beden Dili Atölyesi',
      description: 'Devlet Tiyatrosu sanatçıları ile interaktif fiziksel tiyatro atölyesi.',
      location: 'Cep Sahnesi',
      startTime: new Date(Date.now() + 691200000).toISOString(),
      endTime: new Date(Date.now() + 702000000).toISOString(),
      eventType: 'WORKSHOP',
      createdByName: 'Topluluk Yöneticisi',
    },
  ],
  attendance: [
    {
      id: 1,
      userId: 2,
      userName: 'Zeynep Yılmaz',
      studentNumber: '210101045',
      rehearsalId: 1,
      rehearsalTitle: 'Sahne Oyunu Genel Provası',
      status: 'PRESENT',
      scannedAt: new Date(Date.now() - 600000).toISOString(),
      scannedByName: 'Topluluk Yöneticisi',
      notes: 'QR ile başarıyla doğrulandı',
    },
  ],
  materials: [
    {
      id: 1,
      title: 'Oyunculukta Diksiyon ve Nefes Egzersizleri',
      description: 'Sahne öncesi diyafram nefesi, artikülasyon ve fonetik çalışma rehberi.',
      fileUrl: 'https://example.com/materials/diksiyon_egzersizleri.pdf',
      fileType: 'PDF',
      category: 'DICTION',
      uploadedByName: 'Topluluk Yöneticisi',
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      title: 'Stanislavski Metodu ve Karakter Çözümlemesi',
      description: 'Karakter analizi, duygu belleği ve motivasyon oluşturma ders notları.',
      fileUrl: 'https://example.com/materials/stanislavski_metodu.pdf',
      fileType: 'PDF',
      category: 'ACTING',
      uploadedByName: 'Topluluk Yöneticisi',
      createdAt: new Date().toISOString(),
    },
  ],
  quizQuestions: [
    {
      id: 1,
      questionText: 'Türk Tiyatrosu\'nun batılı anlamda sahnelenen ilk tiyatro eseri ve yazarı aşağıdakilerden hangisidir?',
      points: 10,
      options: [
        { id: 101, optionText: 'Şair Evlenmesi - İbrahim Şinasi', correct: true },
        { id: 102, optionText: 'Vatan yahut Silistre - Namık Kemal', correct: false },
        { id: 103, optionText: 'Çok Bilen Çok Yanılır - Recaizade Mahmut Ekrem', correct: false },
        { id: 104, optionText: 'Kösem Sultan - Turan Oflazoğlu', correct: false },
      ],
    },
    {
      id: 2,
      questionText: 'Antik Yunan tiyatrosunda trajedinin babası olarak kabul edilen ve "Zincire Vurulmuş Prometheus" eserinin yazarı kimdir?',
      points: 10,
      options: [
        { id: 201, optionText: 'Sophokles', correct: false },
        { id: 202, optionText: 'Aiskhylos (Eshilos)', correct: true },
        { id: 203, optionText: 'Euripides', correct: false },
        { id: 204, optionText: 'Aristophanes', correct: false },
      ],
    },
  ],
  feedback: [
    {
      id: 1,
      subject: 'Akşam Provaları Saati',
      content: 'Akşam provalarının 18:30 yerine 19:00\'da başlaması ders çıkışları açısından daha uygun olabilir.',
      anonymous: true,
      userName: 'Anonim Üye',
      userEmail: null,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
};

function signJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expected) return null;
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
}

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // --------------------------------------------------------------------------
  // REST API ENDPOINTS
  // --------------------------------------------------------------------------
  if (pathname.startsWith('/api/v1/')) {
    let bodyData = '';
    req.on('data', chunk => { bodyData += chunk; });
    req.on('end', () => {
      let body = {};
      try { if (bodyData) body = JSON.parse(bodyData); } catch (e) {}

      // 1. AUTH LOGIN
      if (pathname === '/api/v1/auth/login' && req.method === 'POST') {
        const user = db.users.find(u => u.email.toLowerCase() === (body.email || '').toLowerCase() && u.password === body.password);
        if (!user) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ status: 401, message: 'E-posta veya şifre hatalı.' }));
          return;
        }
        const token = signJwt({ userId: user.id, email: user.email, role: user.role, type: 'AUTH_SESSION', exp: Date.now() + 86400000 });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          token,
          tokenType: 'Bearer',
          user: { id: user.id, email: user.email, fullName: user.fullName, studentNumber: user.studentNumber, role: user.role, active: user.active },
        }));
        return;
      }

      // 2. AUTH REGISTER
      if (pathname === '/api/v1/auth/register' && req.method === 'POST') {
        if (db.users.find(u => u.email.toLowerCase() === (body.email || '').toLowerCase())) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ status: 400, message: 'Bu e-posta adresi zaten kullanımda.' }));
          return;
        }
        const newUser = {
          id: db.users.length + 1,
          email: body.email.toLowerCase(),
          password: body.password,
          fullName: body.fullName,
          studentNumber: body.studentNumber || null,
          phone: body.phone || null,
          role: 'MEMBER', // Rol seçimi kullanıcıya bırakılmaz!
          active: true,
        };
        db.users.push(newUser);
        const token = signJwt({ userId: newUser.id, email: newUser.email, role: 'MEMBER', type: 'AUTH_SESSION', exp: Date.now() + 86400000 });
        res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          token,
          tokenType: 'Bearer',
          user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName, studentNumber: newUser.studentNumber, role: newUser.role, active: newUser.active },
        }));
        return;
      }

      // 3. REHEARSALS
      if (pathname === '/api/v1/rehearsals') {
        if (req.method === 'GET') {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(db.rehearsals));
          return;
        }
        if (req.method === 'POST') {
          const newRehearsal = {
            id: db.rehearsals.length + 1,
            title: body.title,
            description: body.description || '',
            location: body.location,
            startTime: body.startTime,
            endTime: body.endTime,
            mandatory: body.mandatory !== false,
            status: 'SCHEDULED',
            notes: body.notes || '',
            createdByName: 'Topluluk Yöneticisi',
          };
          db.rehearsals.unshift(newRehearsal);
          res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(newRehearsal));
          return;
        }
      }

      // 4. EVENTS
      if (pathname === '/api/v1/events') {
        if (req.method === 'GET') {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(db.events));
          return;
        }
      }

      // 5. ATTENDANCE GENERATE QR
      if (pathname === '/api/v1/attendance/generate-qr' && req.method === 'POST') {
        const rehearsalId = parseInt(parsedUrl.searchParams.get('rehearsalId') || '1', 10);
        const rehearsal = db.rehearsals.find(r => r.id === rehearsalId) || db.rehearsals[0];
        
        // Örnek aktif kullanıcı Zeynep
        const userId = 2;
        const member = db.users.find(u => u.id === userId);

        const qrToken = signJwt({
          sub: String(userId),
          rehearsalId: rehearsal.id,
          type: 'ATTENDANCE_QR',
          exp: Math.floor(Date.now() / 1000) + 90, // 90 saniye geçerlilik
        });

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          qrToken,
          rehearsalId: rehearsal.id,
          rehearsalTitle: rehearsal.title,
          memberName: member.fullName,
          expiresInSeconds: 90,
          expiresAt: new Date(Date.now() + 90000).toISOString(),
        }));
        return;
      }

      // 6. ATTENDANCE SCAN QR
      if (pathname === '/api/v1/attendance/scan' && req.method === 'POST') {
        const { qrToken, rehearsalId } = body;
        const claims = verifyJwt(qrToken);

        if (!claims) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ status: 400, message: 'Geçersiz veya tahrif edilmiş QR kod imzası!' }));
          return;
        }

        if (claims.type !== 'ATTENDANCE_QR') {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ status: 400, message: 'Geçersiz QR token tipi.' }));
          return;
        }

        if (claims.exp < Math.floor(Date.now() / 1000)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ status: 400, message: 'QR kodunun geçerlilik süresi (90 sn) dolmuştur. Lütfen yeni kod oluşturun.' }));
          return;
        }

        const memberId = parseInt(claims.sub, 10);
        const member = db.users.find(u => u.id === memberId);
        const rehearsal = db.rehearsals.find(r => r.id === parseInt(rehearsalId, 10));

        if (!member || !rehearsal) {
          res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ status: 404, message: 'Üye veya prova bulunamadı.' }));
          return;
        }

        // MÜKERRERLİK KONTROLÜ (İŞ KURALI & UNIQUE KISITI)
        const alreadyAttended = db.attendance.some(a => a.userId === memberId && a.rehearsalId === rehearsal.id);
        if (alreadyAttended) {
          res.writeHead(409, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            status: 409,
            error: 'Conflict',
            message: `Mükerrer Yoklama Reddedildi: Bu üye (${member.fullName}) için "${rehearsal.title}" provasında zaten yoklama kaydı bulunmaktadır!`,
          }));
          return;
        }

        const newAttendance = {
          id: db.attendance.length + 1,
          userId: member.id,
          userName: member.fullName,
          studentNumber: member.studentNumber,
          rehearsalId: rehearsal.id,
          rehearsalTitle: rehearsal.title,
          status: 'PRESENT',
          scannedAt: new Date().toISOString(),
          scannedByName: 'Topluluk Yöneticisi',
          notes: 'QR ile başarıyla doğrulandı',
        };
        db.attendance.unshift(newAttendance);

        res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(newAttendance));
        return;
      }

      // 7. ATTENDANCE LIST FOR REHEARSAL
      if (pathname.startsWith('/api/v1/attendance/rehearsal/')) {
        const rId = parseInt(pathname.split('/').pop(), 10);
        const list = db.attendance.filter(a => a.rehearsalId === rId);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(list));
        return;
      }

      // 8. MATERIALS
      if (pathname === '/api/v1/materials') {
        if (req.method === 'GET') {
          const category = parsedUrl.searchParams.get('category');
          let list = db.materials;
          if (category) list = list.filter(m => m.category === category);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(list));
          return;
        }
      }

      // 9. QUIZ
      if (pathname === '/api/v1/quiz/questions') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(db.quizQuestions));
        return;
      }

      if (pathname === '/api/v1/quiz/submit' && req.method === 'POST') {
        const answers = body.answers || [];
        let score = 0;
        let correct = 0;
        answers.forEach(ans => {
          const q = db.quizQuestions.find(item => item.id === ans.questionId);
          if (q) {
            const opt = q.options.find(o => o.id === ans.selectedOptionId);
            if (opt && opt.correct) {
              correct++;
              score += q.points;
            }
          }
        });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ attemptId: Date.now(), totalQuestions: db.quizQuestions.length, correctCount: correct, totalScore: score }));
        return;
      }

      // 10. FEEDBACK
      if (pathname === '/api/v1/feedback') {
        if (req.method === 'POST') {
          const newFb = {
            id: db.feedback.length + 1,
            subject: body.subject,
            content: body.content,
            anonymous: !!body.anonymous,
            userName: body.anonymous ? 'Anonim Üye' : 'Zeynep Yılmaz',
            userEmail: body.anonymous ? null : 'zeynep@ikcu.edu.tr',
            createdAt: new Date().toISOString(),
          };
          db.feedback.unshift(newFb);
          res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(newFb));
          return;
        }
      }

      if (pathname === '/api/v1/feedback/all') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(db.feedback));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ status: 404, message: 'API rotası bulunamadı.' }));
    });
    return;
  }

  // --------------------------------------------------------------------------
  // STATIC FILES & PORTAL
  // --------------------------------------------------------------------------
  if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(getInteractivePortalHtml());
    return;
  }

  const filePath = path.join(__dirname, pathname);
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 - Bulunamadı');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.json': 'application/json',
    };
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
});

function getInteractivePortalHtml() {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>İKÇÜ Tiyatro Topluluğu - İnteraktif Çalışır Simülasyon</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background: #120F10;
      color: #FAF6F0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      background: #200407;
      border-bottom: 1px solid #C59B27;
      padding: 14px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-icon {
      font-size: 26px;
      background: #660B14;
      padding: 8px;
      border-radius: 12px;
      border: 1px solid #C59B27;
    }
    h1 { font-family: 'Playfair Display', serif; font-size: 20px; color: #FAF6F0; }
    .sub { font-size: 10px; color: #C59B27; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700; }
    
    .role-badge-box {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .role-btn {
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.2s;
    }
    .role-btn.active {
      background: #C59B27;
      color: #120F10;
      border-color: #FECE57;
    }
    .role-btn:not(.active) {
      background: #2A2627;
      color: #FAF6F0;
      border-color: rgba(255,255,255,0.1);
    }

    .main-layout {
      display: flex;
      flex: 1;
      height: calc(100vh - 68px);
      overflow: hidden;
    }
    .sidebar {
      width: 340px;
      background: #171415;
      border-right: 1px solid rgba(197, 155, 39, 0.2);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
    }
    .sidebar-section-title {
      font-size: 11px;
      color: #C59B27;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      font-weight: 700;
      margin: 12px 0 6px 0;
    }
    .nav-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      background: #231F20;
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 12px;
      color: #FAF6F0;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .nav-btn:hover, .nav-btn.active {
      background: #660B14;
      border-color: #C59B27;
      transform: translateX(3px);
    }
    .nav-btn .icon { font-size: 20px; }
    .nav-btn .info h3 { font-size: 13px; font-weight: 600; }
    .nav-btn .info p { font-size: 10px; color: rgba(250, 246, 240, 0.6); }

    .test-box {
      margin-top: auto;
      background: #200407;
      border: 1px dashed #C59B27;
      border-radius: 12px;
      padding: 14px;
    }
    .test-box h4 { font-size: 12px; color: #FECE57; margin-bottom: 6px; }
    .test-box p { font-size: 11px; color: rgba(255,255,255,0.7); line-height: 1.4; }
    .action-btn {
      width: 100%;
      margin-top: 10px;
      padding: 8px;
      background: #C59B27;
      color: #120F10;
      border: none;
      border-radius: 8px;
      font-weight: 700;
      font-size: 11px;
      cursor: pointer;
    }

    .center-stage {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at center top, rgba(102, 11, 20, 0.4) 0%, rgba(18, 15, 16, 0.98) 75%);
      padding: 16px;
      position: relative;
    }
    .phone-container {
      width: 400px;
      height: 800px;
      background: #000;
      border-radius: 44px;
      border: 4px solid #332B2B;
      box-shadow: 0 20px 60px rgba(0,0,0,0.9), 0 0 35px rgba(102, 11, 20, 0.5);
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .phone-notch {
      width: 140px;
      height: 22px;
      background: #000;
      border-bottom-left-radius: 16px;
      border-bottom-right-radius: 16px;
      position: absolute;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      z-index: 20;
    }
    iframe {
      width: 100%;
      height: 100%;
      border: none;
      background: #FDF9F3;
    }
    .api-monitor {
      width: 320px;
      background: #141213;
      border-left: 1px solid rgba(197, 155, 39, 0.2);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
    }
    .log-item {
      background: #1D1A1B;
      border-left: 3px solid #C59B27;
      padding: 8px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-family: monospace;
    }
    .log-item.success { border-color: #2A7A4C; color: #98e4b7; }
    .log-item.error { border-color: #A82222; color: #ff9b9b; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="brand-icon">🎭</div>
      <div>
        <div class="sub">Stage Presence & Heritage</div>
        <h1>İKÇÜ TİYATRO ÇALIŞIR PROJE SİMÜLATÖRÜ</h1>
      </div>
    </div>
    <div class="role-badge-box">
      <span style="font-size: 12px; color: #FAF6F0;">Aktif Rol:</span>
      <button class="role-btn active" id="btnMemberRole" onclick="setRole('MEMBER')">Üye (Zeynep)</button>
      <button class="role-btn" id="btnAdminRole" onclick="setRole('ADMIN')">Yönetici (Admin)</button>
    </div>
  </header>

  <div class="main-layout">
    <!-- Sol Menü -->
    <div class="sidebar">
      <div class="sidebar-section-title">Uygulama Ekranları</div>

      <div class="nav-btn active" id="nav-login" onclick="openScreen('/stitch_creative_design_studio/giri_ve_rol_se_imi/code.html', this)">
        <span class="icon">🔐</span>
        <div class="info">
          <h3>1. Giriş & Rol Doğrulama</h3>
          <p>Kayıt / Giriş (Sunucu kontrollü)</p>
        </div>
      </div>

      <div class="nav-btn" id="nav-member-home" onclick="openScreen('/stitch_creative_design_studio/ye_ana_sayfas/code.html', this)">
        <span class="icon">🏛️</span>
        <div class="info">
          <h3>2. Üye Ana Sayfası</h3>
          <p>Selamlama, afiş banner, yaklaşan prova</p>
        </div>
      </div>

      <div class="nav-btn" id="nav-qr" onclick="openScreen('/stitch_creative_design_studio/prova_qr_kat_l_m/code.html', this)">
        <span class="icon">🎟️</span>
        <div class="info">
          <h3>3. QR Katılım & Yoklama</h3>
          <p>90 sn dinamik sayaç & imzalı token</p>
        </div>
      </div>

      <div class="nav-btn" id="nav-admin" onclick="openScreen('/stitch_creative_design_studio/y_netici_paneli/code.html', this)">
        <span class="icon">👑</span>
        <div class="info">
          <h3>4. Yönetici Paneli</h3>
          <p>QR Tarama & Canlı Katılım Listesi</p>
        </div>
      </div>

      <div class="test-box">
        <h4>⚡ Uçtan Uca QR Testi</h4>
        <p>1. Zeynep için dinamik imzalı token üretin.<br>2. Yönetici ekranında okutun.<br>3. İkinci denemede 409 Mükerrer kısıtını test edin!</p>
        <button class="action-btn" onclick="testQrEndToEnd()">Dinamik QR Üret & Yokla</button>
      </div>
    </div>

    <!-- Orta Canlı Telefon Çerçevesi -->
    <div class="center-stage">
      <div class="phone-container">
        <div class="phone-notch"></div>
        <iframe id="phoneFrame" src="/stitch_creative_design_studio/ye_ana_sayfas/code.html"></iframe>
      </div>
    </div>

    <!-- Sağ Canlı API İzleme Paneli -->
    <div class="api-monitor">
      <div class="sidebar-section-title">Canlı API & Kural İzleyici</div>
      <div id="logsContainer">
        <div class="log-item success">[SİSTEM] REST API Hazır (Port 3000)</div>
        <div class="log-item">[BİLGİ] Veritabanı tohum verileri aktif</div>
        <div class="log-item">[GÜVENLİK] UNIQUE(user_id, rehearsal_id) aktif</div>
      </div>
    </div>
  </div>

  <script>
    let activeToken = null;

    function openScreen(url, element) {
      document.getElementById('phoneFrame').src = url;
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      if (element) element.classList.add('active');
      log('Ekran Açıldı: ' + url);
    }

    function setRole(role) {
      document.getElementById('btnMemberRole').classList.toggle('active', role === 'MEMBER');
      document.getElementById('btnAdminRole').classList.toggle('active', role === 'ADMIN');
      if (role === 'ADMIN') {
        openScreen('/stitch_creative_design_studio/y_netici_paneli/code.html', document.getElementById('nav-admin'));
      } else {
        openScreen('/stitch_creative_design_studio/ye_ana_sayfas/code.html', document.getElementById('nav-member-home'));
      }
      log('Rol Değiştirildi: ' + role);
    }

    function log(msg, type = '') {
      const box = document.getElementById('logsContainer');
      const item = document.createElement('div');
      item.className = 'log-item ' + type;
      item.textContent = '[' + new Date().toLocaleTimeString() + '] ' + msg;
      box.insertBefore(item, box.firstChild);
    }

    async function testQrEndToEnd() {
      log('1. POST /api/v1/attendance/generate-qr çağrılıyor...', '');
      try {
        const genRes = await fetch('/api/v1/attendance/generate-qr?rehearsalId=1', { method: 'POST' });
        const genData = await genRes.json();
        activeToken = genData.qrToken;
        log('✅ İmzalı Token Üretildi (90 sn geçerli)', 'success');

        log('2. Yönetici Taraması Yapılıyor: POST /api/v1/attendance/scan...', '');
        const scanRes = await fetch('/api/v1/attendance/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ qrToken: activeToken, rehearsalId: 1 })
        });
        const scanData = await scanRes.json();

        if (scanRes.status === 201) {
          log('✅ Yoklama Kaydedildi: ' + scanData.userName + ' (Status: PRESENT)', 'success');
          alert('Yoklama Başarılı!\\n\\nOyuncu: ' + scanData.userName + '\\nProva: ' + scanData.rehearsalTitle + '\\nDurum: Onaylandı');
        } else if (scanRes.status === 409) {
          log('❌ ' + scanData.message, 'error');
          alert('MÜKERRER YOKLAMA ENGELLENDİ!\\n\\n' + scanData.message);
        } else {
          log('❌ Hata: ' + scanData.message, 'error');
          alert('Hata: ' + scanData.message);
        }
      } catch (e) {
        log('Ağ Hatası: ' + e.message, 'error');
      }
    }
  </script>
</body>
</html>`;
}

server.listen(PORT, () => {
  console.log('İKÇÜ Tiyatro REST API & Canlı Simülatör çalışıyor: http://localhost:' + PORT);
});
