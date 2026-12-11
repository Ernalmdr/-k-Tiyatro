'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppServer } = require('./app');

async function startTestServer() {
  const { server, db } = createAppServer({ dbPath: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, db, baseUrl };
}

async function apiFetch(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) {
    return { status: 204, data: null };
  }
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

test('İKÇÜ Tiyatro Topluluğu API entegrasyon testleri', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  let memberToken = '';
  let adminToken = '';

  await t.test('(a) Register ignores role: ADMIN and forces MEMBER', async () => {
    const res = await apiFetch(baseUrl, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'yeni.uye@ikcu.edu.tr',
        password: 'Password123!',
        fullName: 'Emre Can',
        studentNumber: '240101099',
        phone: '+90 555 111 2233',
        teamUnit: 'Işık & Ses',
        role: 'ADMIN',
      },
    });

    assert.equal(res.status, 201);
    assert.ok(res.data.token);
    assert.equal(res.data.tokenType, 'Bearer');
    assert.equal(res.data.user.email, 'yeni.uye@ikcu.edu.tr');
    assert.equal(res.data.user.role, 'MEMBER');
    assert.equal(res.data.user.teamUnit, 'Işık & Ses');

    // Member cannot access admin-only users endpoint
    const rbacRes = await apiFetch(baseUrl, '/api/v1/users', {
      token: res.data.token,
    });
    assert.equal(rbacRes.status, 403);
  });

  await t.test('(b) Login & /api/v1/auth/me for seeded Member and Admin', async () => {
    const memberLogin = await apiFetch(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'zeynep@ikcu.edu.tr', password: 'Zeynep123!' },
    });
    assert.equal(memberLogin.status, 200);
    assert.equal(memberLogin.data.user.role, 'MEMBER');
    assert.equal(memberLogin.data.user.fullName, 'Zeynep Yılmaz');
    memberToken = memberLogin.data.token;

    const meRes = await apiFetch(baseUrl, '/api/v1/auth/me', { token: memberToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.id, 2);
    assert.equal(meRes.data.email, 'zeynep@ikcu.edu.tr');

    const adminLogin = await apiFetch(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'admin@ikcu.edu.tr', password: 'Admin123!' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'ADMIN');
    assert.equal(adminLogin.data.user.fullName, 'Kerem Soylu');
    adminToken = adminLogin.data.token;
  });

  await t.test(
    '(c) Member generates QR -> Admin scans (201) -> Duplicate scan rejected (409)',
    async () => {
      const publicNext = await apiFetch(baseUrl, '/api/v1/public/next-rehearsal');
      assert.equal(publicNext.status, 200);
      assert.equal(publicNext.data.id, 1);
      assert.equal(publicNext.data.status, 'ACTIVE');

      // Zeynep should not yet have attendance on Rehearsal #1
      const beforeStatus = await apiFetch(
        baseUrl,
        '/api/v1/attendance/my-status?rehearsalId=1',
        { token: memberToken }
      );
      assert.equal(beforeStatus.status, 200);
      assert.equal(beforeStatus.data.attended, false);
      assert.equal(beforeStatus.data.record, null);

      // Generate 90s QR
      const qrRes = await apiFetch(
        baseUrl,
        '/api/v1/attendance/generate-qr?rehearsalId=1',
        { method: 'POST', token: memberToken }
      );
      assert.equal(qrRes.status, 200);
      assert.ok(qrRes.data.qrToken);
      assert.equal(qrRes.data.rehearsalId, 1);
      assert.equal(qrRes.data.memberId, 2);
      assert.equal(qrRes.data.expiresInSeconds, 90);

      // Admin scans QR -> 201
      const scan1 = await apiFetch(baseUrl, '/api/v1/attendance/scan', {
        method: 'POST',
        token: adminToken,
        body: { qrToken: qrRes.data.qrToken, rehearsalId: 1 },
      });
      assert.equal(scan1.status, 201);
      assert.equal(scan1.data.userId, 2);
      assert.equal(scan1.data.rehearsalId, 1);
      assert.equal(scan1.data.status, 'PRESENT');

      // My status now shows attended: true
      const afterStatus = await apiFetch(
        baseUrl,
        '/api/v1/attendance/my-status?rehearsalId=1',
        { token: memberToken }
      );
      assert.equal(afterStatus.status, 200);
      assert.equal(afterStatus.data.attended, true);
      assert.equal(afterStatus.data.record.status, 'PRESENT');

      // Admin scans same member + rehearsal again -> 409 Conflict
      const qrRes2 = await apiFetch(
        baseUrl,
        '/api/v1/attendance/generate-qr?rehearsalId=1',
        { method: 'POST', token: memberToken }
      );
      assert.equal(qrRes2.status, 200);

      const scan2 = await apiFetch(baseUrl, '/api/v1/attendance/scan', {
        method: 'POST',
        token: adminToken,
        body: { qrToken: qrRes2.data.qrToken, rehearsalId: 1 },
      });
      assert.equal(scan2.status, 409);
      assert.ok(scan2.data.message);
    }
  );

  await t.test(
    '(d) Anonymous feedback masks userName & userEmail in /api/v1/feedback/all',
    async () => {
      const anonCreate = await apiFetch(baseUrl, '/api/v1/feedback', {
        method: 'POST',
        token: memberToken,
        body: {
          subject: 'Anonim Sahne Önerisi',
          content: 'Kulis aynalarının ışığı güçlendirilebilir.',
          anonymous: true,
        },
      });
      assert.equal(anonCreate.status, 201);
      assert.equal(anonCreate.data.anonymous, true);
      assert.equal(anonCreate.data.userName, 'Anonim Üye');
      assert.equal(anonCreate.data.userEmail, null);

      const namedCreate = await apiFetch(baseUrl, '/api/v1/feedback', {
        method: 'POST',
        token: memberToken,
        body: {
          subject: 'Açık İsimli Öneri',
          content: 'Prova sonrası kısa değerlendirme toplantısı harika olur.',
          anonymous: false,
        },
      });
      assert.equal(namedCreate.status, 201);
      assert.equal(namedCreate.data.anonymous, false);
      assert.equal(namedCreate.data.userName, 'Zeynep Yılmaz');
      assert.equal(namedCreate.data.userEmail, 'zeynep@ikcu.edu.tr');

      const allRes = await apiFetch(baseUrl, '/api/v1/feedback/all', {
        token: adminToken,
      });
      assert.equal(allRes.status, 200);
      assert.ok(Array.isArray(allRes.data));

      const anonFound = allRes.data.find((f) => f.subject === 'Anonim Sahne Önerisi');
      assert.ok(anonFound);
      assert.equal(anonFound.userName, 'Anonim Üye');
      assert.equal(anonFound.userEmail, null);

      const namedFound = allRes.data.find((f) => f.subject === 'Açık İsimli Öneri');
      assert.ok(namedFound);
      assert.equal(namedFound.userName, 'Zeynep Yılmaz');
      assert.equal(namedFound.userEmail, 'zeynep@ikcu.edu.tr');
    }
  );

  await t.test('(e) /api/v1/reports/overview returns valid member & admin stats', async () => {
    const memberReport = await apiFetch(baseUrl, '/api/v1/reports/overview', {
      token: memberToken,
    });
    assert.equal(memberReport.status, 200);

    const { memberStats, adminStats, rehearsalBreakdown, memberLeaderboard } =
      memberReport.data;

    // Zeynep had 3 PRESENT + 1 EXCUSED on 4 completed rehearsals, plus 1 PRESENT after scan on #1
    assert.equal(memberStats.recentAttended, 4);
    assert.equal(memberStats.recentTotal, 5);
    assert.equal(memberStats.ratePercent, 80);
    assert.equal(memberStats.total30, 5);
    assert.equal(memberStats.present30, 4);
    assert.equal(memberStats.excusedOrAbsent30, 1);

    assert.ok(adminStats.presentCount > 0);
    assert.ok(adminStats.absentCount > 0);
    assert.ok(adminStats.excusedCount > 0);
    assert.ok(adminStats.totalMembers >= 9);
    assert.equal(adminStats.teamCount, 4);
    assert.ok(adminStats.activeRehearsalReady >= 4);

    assert.ok(Array.isArray(rehearsalBreakdown) && rehearsalBreakdown.length >= 5);
    assert.ok(Array.isArray(memberLeaderboard) && memberLeaderboard.length >= 9);
  });

  await t.test('(f) Quiz questions hide answers & submit grades accurately', async () => {
    const qRes = await apiFetch(baseUrl, '/api/v1/quiz/questions', {
      token: memberToken,
    });
    assert.equal(qRes.status, 200);
    assert.equal(qRes.data.length, 5);

    for (const q of qRes.data) {
      assert.equal(q.options.length, 4);
      for (const opt of q.options) {
        assert.equal(Object.prototype.hasOwnProperty.call(opt, 'isCorrect'), false);
        assert.equal(Object.prototype.hasOwnProperty.call(opt, 'correct'), false);
      }
    }

    const answers = qRes.data.map((q) => ({
      questionId: q.id,
      selectedOptionId: q.options[0].id,
    }));
    const subRes = await apiFetch(baseUrl, '/api/v1/quiz/submit', {
      method: 'POST',
      token: memberToken,
      body: { answers },
    });
    assert.equal(subRes.status, 200);
    assert.equal(subRes.data.totalQuestions, 5);
    assert.equal(subRes.data.maxScore, 100);
    assert.equal(subRes.data.results.length, 5);
  });

  await t.test('(g) Admin CRUD endpoints (users, rehearsals, events, announcements, manual attendance, materials)', async () => {
    const usersRes = await apiFetch(baseUrl, '/api/v1/users', { token: adminToken });
    assert.equal(usersRes.status, 200);
    assert.ok(usersRes.data.length >= 9);

    const patchRes = await apiFetch(baseUrl, '/api/v1/users/3', {
      method: 'PATCH',
      token: adminToken,
      body: { stageTitle: 'Başrol: Ophelia' },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.stageTitle, 'Başrol: Ophelia');

    const rehList = await apiFetch(baseUrl, '/api/v1/rehearsals', { token: memberToken });
    assert.equal(rehList.status, 200);
    assert.ok(rehList.data[0].presentCount >= 4);
    assert.ok(rehList.data[0].totalRoster >= 9);

    const createReh = await apiFetch(baseUrl, '/api/v1/rehearsals', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Test Ek Provası',
        actScene: '3. Perde',
        location: 'Stüdyo C',
        startTime: new Date(Date.now() + 86400000).toISOString(),
        endTime: new Date(Date.now() + 90000000).toISOString(),
        mandatory: true,
        rehearsalType: 'REHEARSAL',
        status: 'SCHEDULED',
      },
    });
    assert.equal(createReh.status, 201);
    const createdRehId = createReh.data.id;

    const updateReh = await apiFetch(baseUrl, `/api/v1/rehearsals/${createdRehId}`, {
      method: 'PUT',
      token: adminToken,
      body: { location: 'Ana Sahne (Salon A)' },
    });
    assert.equal(updateReh.status, 200);
    assert.equal(updateReh.data.location, 'Ana Sahne (Salon A)');

    const delReh = await apiFetch(baseUrl, `/api/v1/rehearsals/${createdRehId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delReh.status, 204);

    const evCreate = await apiFetch(baseUrl, '/api/v1/events', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Özel Sahne Buluşması',
        description: 'Söyleşi ve okuma',
        location: 'Salon A',
        startTime: new Date(Date.now() + 86400000).toISOString(),
        endTime: new Date(Date.now() + 90000000).toISOString(),
        eventType: 'WORKSHOP',
      },
    });
    assert.equal(evCreate.status, 201);
    const evList = await apiFetch(baseUrl, '/api/v1/events', { token: memberToken });
    assert.equal(evList.status, 200);
    assert.ok(evList.data.length >= 4);

    const annCreate = await apiFetch(baseUrl, '/api/v1/announcements', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Geçici Duyuru',
        content: 'Duyuru içeriği',
        category: 'GENERAL',
        pinned: false,
      },
    });
    assert.equal(annCreate.status, 201);
    const annList = await apiFetch(baseUrl, '/api/v1/announcements', { token: memberToken });
    assert.equal(annList.status, 200);
    assert.ok(annList.data.length >= 5);
    const annDel = await apiFetch(baseUrl, `/api/v1/announcements/${annCreate.data.id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(annDel.status, 204);

    const manualRes = await apiFetch(baseUrl, '/api/v1/attendance/manual', {
      method: 'POST',
      token: adminToken,
      body: {
        userId: 6,
        rehearsalId: 1,
        status: 'EXCUSED',
        notes: 'Dekor atölyesi çalışması',
      },
    });
    assert.equal(manualRes.status, 200);
    assert.equal(manualRes.data.status, 'EXCUSED');

    const rehAttRes = await apiFetch(baseUrl, '/api/v1/attendance/rehearsal/1', {
      token: adminToken,
    });
    assert.equal(rehAttRes.status, 200);
    assert.ok(rehAttRes.data.length >= 5);

    const matFiltered = await apiFetch(baseUrl, '/api/v1/materials?category=DICTION', {
      token: memberToken,
    });
    assert.equal(matFiltered.status, 200);
    assert.equal(matFiltered.data.length, 1);

    const matCreate = await apiFetch(baseUrl, '/api/v1/materials', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Yeni Ses Isınma Föyü',
        description: 'Koro ve bireysel ses açma teknikleri',
        fileType: 'NOTE',
        category: 'DICTION',
      },
    });
    assert.equal(matCreate.status, 201);
  });
});
