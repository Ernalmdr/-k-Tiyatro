'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { URL } = require('node:url');
const { initDb } = require('./db');
const {
  hashPassword,
  verifyPassword,
  verifyJwt,
  signSessionJwt,
  signQrJwt,
} = require('./security');

const DIST_DIR = path.join(__dirname, '..', 'web', 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const VALID_ROLES = new Set(['MEMBER', 'ADMIN']);
const VALID_REHEARSAL_TYPES = new Set(['REHEARSAL', 'WORKSHOP']);
const VALID_REHEARSAL_STATUSES = new Set(['ACTIVE', 'SCHEDULED', 'COMPLETED']);
const VALID_EVENT_TYPES = new Set(['STAGE_PLAY', 'WORKSHOP', 'AUDITION']);
const VALID_ANNOUNCEMENT_CATEGORIES = new Set(['CAST', 'COSTUME', 'STAGE_NOTE', 'GENERAL']);
const VALID_ATTENDANCE_STATUSES = new Set(['PRESENT', 'EXCUSED', 'ABSENT']);
const VALID_MATERIAL_FILE_TYPES = new Set(['PDF', 'SCRIPT', 'NOTE']);
const VALID_MATERIAL_CATEGORIES = new Set(['DICTION', 'ACTING', 'SCRIPT', 'STAGE_TECH']);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 1024 * 1024; // 1MB limit

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BYTES) {
        reject(new HttpError(413, 'İstek gövdesi çok büyük.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new HttpError(400, 'Geçersiz JSON yükü.'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new HttpError(400, 'JSON gövdesi ayrıştırılamadı.'));
      }
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

function mapUser(row) {
  return {
    id: Number(row.id),
    email: row.email,
    fullName: row.full_name,
    studentNumber: row.student_number ?? null,
    phone: row.phone ?? null,
    role: row.role,
    stageTitle: row.stage_title,
    teamUnit: row.team_unit,
    active: Boolean(row.active),
    createdAt: row.created_at,
  };
}

function mapRehearsal(row, presentCount = 0, totalRoster = 0) {
  return {
    id: Number(row.id),
    title: row.title,
    actScene: row.act_scene || '',
    description: row.description || '',
    location: row.location,
    startTime: row.start_time,
    endTime: row.end_time,
    mandatory: Boolean(row.mandatory),
    rehearsalType: row.rehearsal_type,
    status: row.status,
    notes: row.notes || '',
    createdByName: row.created_by_name,
    presentCount: Number(row.present_count ?? presentCount ?? 0),
    totalRoster: Number(row.total_roster ?? totalRoster ?? 0),
  };
}

function mapEvent(row) {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description || '',
    location: row.location,
    startTime: row.start_time,
    endTime: row.end_time,
    eventType: row.event_type,
    createdByName: row.created_by_name,
  };
}

function mapAnnouncement(row) {
  return {
    id: Number(row.id),
    title: row.title,
    summary: row.summary || '',
    content: row.content,
    category: row.category,
    pinned: Boolean(row.pinned),
    imageUrl: row.image_url ?? null,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
  };
}

function mapAttendance(row) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    userName: row.user_name,
    studentNumber: row.student_number ?? null,
    stageTitle: row.stage_title,
    teamUnit: row.team_unit,
    rehearsalId: Number(row.rehearsal_id),
    rehearsalTitle: row.rehearsal_title,
    status: row.status,
    scannedAt: row.scanned_at,
    scannedByName: row.scanned_by_name,
    notes: row.notes || '',
  };
}

function mapMaterial(row) {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    contentPreview: row.content_preview || '',
    fileUrl: row.file_url || '',
    fileType: row.file_type,
    category: row.category,
    uploadedByName: row.uploaded_by_name,
    createdAt: row.created_at,
  };
}

function mapFeedback(row) {
  const isAnon = Boolean(row.anonymous);
  return {
    id: Number(row.id),
    subject: row.subject,
    content: row.content,
    anonymous: isAnon,
    userName: isAnon ? 'Anonim Üye' : row.user_name || 'Topluluk Üyesi',
    userEmail: isAnon ? null : row.user_email ?? null,
    createdAt: row.created_at,
  };
}

function parsePositiveId(raw, label = 'Kayıt') {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(400, `Geçersiz ${label} kimliği.`);
  }
  return num;
}

function getRehearsalStatsMap(db) {
  const activeUsersRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM users WHERE active = 1')
    .get();
  const totalRoster = Number(activeUsersRow?.cnt || 0);

  const presentRows = db
    .prepare(
      "SELECT rehearsal_id, COUNT(*) AS cnt FROM attendance WHERE status = 'PRESENT' GROUP BY rehearsal_id"
    )
    .all();

  const presentMap = new Map();
  for (const r of presentRows) {
    presentMap.set(Number(r.rehearsal_id), Number(r.cnt));
  }

  return { totalRoster, presentMap };
}

function fetchAttendanceRecordById(db, id) {
  return db
    .prepare(
      `
      SELECT
        a.id, a.user_id, u.full_name AS user_name, u.student_number,
        u.stage_title, u.team_unit,
        a.rehearsal_id, r.title AS rehearsal_title,
        a.status, a.scanned_at, a.scanned_by_name, a.notes
      FROM attendance a
      JOIN users u ON u.id = a.user_id
      JOIN rehearsals r ON r.id = a.rehearsal_id
      WHERE a.id = ?
      `
    )
    .get(id);
}

function tryServeStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return false;
  }
  if (!fs.existsSync(DIST_DIR)) {
    return false;
  }

  const decodedPath = decodeURIComponent(pathname);
  const safeRel = decodedPath.replace(/^\/+/, '');
  let targetPath = path.resolve(DIST_DIR, safeRel);

  // Prevent directory traversal outside DIST_DIR
  if (!targetPath.startsWith(path.resolve(DIST_DIR))) {
    res.writeHead(403);
    res.end('Forbidden');
    return true;
  }

  if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
    targetPath = path.join(targetPath, 'index.html');
  }

  if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const content = fs.readFileSync(targetPath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
    });
    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(content);
    }
    return true;
  }

  // SPA fallback to web/dist/index.html
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    const html = fs.readFileSync(indexPath);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.length,
    });
    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(html);
    }
    return true;
  }

  return false;
}

/**
 * Creates the HTTP server and initialized SQLite database instance.
 * @param {{ dbPath?: string }} [options]
 * @returns {{ server: http.Server, db: import('node:sqlite').DatabaseSync }}
 */
function createAppServer({ dbPath } = {}) {
  const db = initDb(dbPath);

  function requireAuth(req) {
    const authHeader = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      throw new HttpError(401, 'Oturum açmanız gerekiyor.');
    }

    let payload;
    try {
      payload = verifyJwt(match[1]);
    } catch (err) {
      throw new HttpError(
        401,
        err.code === 'TOKEN_EXPIRED'
          ? 'Oturum süreniz doldu. Lütfen tekrar giriş yapın.'
          : 'Geçersiz oturum anahtarı.'
      );
    }

    if (payload.type !== 'AUTH_SESSION') {
      throw new HttpError(401, 'Geçersiz oturum tipi.');
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new HttpError(401, 'Kullanıcı kimliği doğrulanamadı.');
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
      throw new HttpError(401, 'Kullanıcı hesabı bulunamadı.');
    }
    if (!user.active) {
      throw new HttpError(403, 'Hesabınız pasif duruma alınmış.');
    }
    return user;
  }

  function requireAdmin(req) {
    const user = requireAuth(req);
    if (user.role !== 'ADMIN') {
      throw new HttpError(403, 'Bu işlem için yönetici yetkisi gerekiyor.');
    }
    return user;
  }

  const server = http.createServer(async (req, res) => {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      sendNoContent(res);
      return;
    }

    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;
    const method = (req.method || 'GET').toUpperCase();

    if (!pathname.startsWith('/api/')) {
      if (tryServeStatic(req, res, pathname)) {
        return;
      }
      sendJson(res, 404, { message: 'Sayfa veya kaynak bulunamadı.' });
      return;
    }

    try {
      // --- Auth & Public ---
      if (method === 'POST' && pathname === '/api/v1/auth/login') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!email || !password) {
          throw new HttpError(400, 'E-posta ve şifre alanları zorunludur.');
        }

        const user = db
          .prepare('SELECT * FROM users WHERE LOWER(email) = ?')
          .get(email);

        if (!user || !verifyPassword(password, user.password_hash)) {
          throw new HttpError(401, 'E-posta adresi veya şifre hatalı.');
        }

        if (!user.active) {
          throw new HttpError(403, 'Hesabınız yönetici tarafından pasifleştirilmiş.');
        }

        const token = signSessionJwt(user);
        sendJson(res, 200, {
          token,
          tokenType: 'Bearer',
          user: mapUser(user),
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/auth/register') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const fullName = String(body.fullName || '').trim();
        const studentNumber = body.studentNumber
          ? String(body.studentNumber).trim()
          : null;
        const phone = body.phone ? String(body.phone).trim() : null;
        const teamUnit = String(body.teamUnit || '').trim() || 'Oyuncu';

        if (!email || !email.includes('@')) {
          throw new HttpError(400, 'Geçerli bir e-posta adresi giriniz.');
        }
        if (password.length < 6) {
          throw new HttpError(400, 'Şifre en az 6 karakter olmalıdır.');
        }
        if (!fullName) {
          throw new HttpError(400, 'Ad soyad alanı zorunludur.');
        }

        const existing = db
          .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
          .get(email);
        if (existing) {
          throw new HttpError(409, 'Bu e-posta adresi ile kayıtlı bir üye zaten var.');
        }

        const passwordHash = hashPassword(password);
        const createdAt = new Date().toISOString();

        // Security: Always force role = 'MEMBER' regardless of payload!
        const result = db
          .prepare(
            `
            INSERT INTO users (
              email, password_hash, full_name, student_number, phone,
              role, stage_title, team_unit, active, created_at
            ) VALUES (?, ?, ?, ?, ?, 'MEMBER', 'Yeni Dönem Üyesi', ?, 1, ?)
            `
          )
          .run(email, passwordHash, fullName, studentNumber, phone, teamUnit, createdAt);

        const newUser = db
          .prepare('SELECT * FROM users WHERE id = ?')
          .get(Number(result.lastInsertRowid));
        const token = signSessionJwt(newUser);

        sendJson(res, 201, {
          token,
          tokenType: 'Bearer',
          user: mapUser(newUser),
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/auth/me') {
        const user = requireAuth(req);
        sendJson(res, 200, mapUser(user));
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/public/next-rehearsal') {
        const row =
          db
            .prepare(
              "SELECT * FROM rehearsals WHERE status = 'ACTIVE' ORDER BY start_time ASC LIMIT 1"
            )
            .get() ||
          db
            .prepare(
              "SELECT * FROM rehearsals WHERE status = 'SCHEDULED' ORDER BY start_time ASC LIMIT 1"
            )
            .get();

        if (!row) {
          sendJson(res, 200, null);
          return;
        }

        const { totalRoster, presentMap } = getRehearsalStatsMap(db);
        sendJson(res, 200, mapRehearsal(row, presentMap.get(Number(row.id)) || 0, totalRoster));
        return;
      }

      // --- Users (Admin) ---
      if (method === 'GET' && pathname === '/api/v1/users') {
        requireAdmin(req);
        const rows = db
          .prepare('SELECT * FROM users ORDER BY CASE role WHEN \'ADMIN\' THEN 0 ELSE 1 END, id ASC')
          .all();
        sendJson(res, 200, rows.map(mapUser));
        return;
      }

      const userPatchMatch = /^\/api\/v1\/users\/(\d+)$/.exec(pathname);
      if (method === 'PATCH' && userPatchMatch) {
        requireAdmin(req);
        const userId = parsePositiveId(userPatchMatch[1], 'kullanıcı');
        const target = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        if (!target) {
          throw new HttpError(404, 'Kullanıcı bulunamadı.');
        }

        const body = await readJsonBody(req);
        const nextRole =
          body.role !== undefined ? String(body.role).toUpperCase() : target.role;
        if (!VALID_ROLES.has(nextRole)) {
          throw new HttpError(400, 'Geçersiz kullanıcı rolü.');
        }

        const nextStageTitle =
          body.stageTitle !== undefined ? String(body.stageTitle).trim() : target.stage_title;
        const nextTeamUnit =
          body.teamUnit !== undefined ? String(body.teamUnit).trim() : target.team_unit;
        const nextActive =
          body.active !== undefined ? (body.active ? 1 : 0) : target.active;

        db.prepare(
          `
          UPDATE users
          SET role = ?, stage_title = ?, team_unit = ?, active = ?
          WHERE id = ?
          `
        ).run(nextRole, nextStageTitle, nextTeamUnit, nextActive, userId);

        const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        sendJson(res, 200, mapUser(updated));
        return;
      }

      // --- Rehearsals ---
      if (method === 'GET' && pathname === '/api/v1/rehearsals') {
        requireAuth(req);
        const rows = db
          .prepare(
            `
            SELECT * FROM rehearsals
            ORDER BY
              CASE status
                WHEN 'ACTIVE' THEN 0
                WHEN 'SCHEDULED' THEN 1
                ELSE 2
              END,
              start_time ASC
            `
          )
          .all();

        const { totalRoster, presentMap } = getRehearsalStatsMap(db);
        sendJson(
          res,
          200,
          rows.map((r) => mapRehearsal(r, presentMap.get(Number(r.id)) || 0, totalRoster))
        );
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/rehearsals') {
        const admin = requireAdmin(req);
        const body = await readJsonBody(req);

        const title = String(body.title || '').trim();
        const location = String(body.location || '').trim();
        const startTime = String(body.startTime || '').trim();
        const endTime = String(body.endTime || '').trim();
        const actScene = String(body.actScene || '').trim();
        const description = String(body.description || '').trim();
        const notes = String(body.notes || '').trim();
        const mandatory = body.mandatory === undefined ? 1 : body.mandatory ? 1 : 0;
        const rehearsalType = String(body.rehearsalType || 'REHEARSAL').toUpperCase();
        const status = String(body.status || 'SCHEDULED').toUpperCase();

        if (!title || !location || !startTime || !endTime) {
          throw new HttpError(400, 'Başlık, konum, başlangıç ve bitiş saati zorunludur.');
        }
        if (!VALID_REHEARSAL_TYPES.has(rehearsalType)) {
          throw new HttpError(400, 'Geçersiz prova türü.');
        }
        if (!VALID_REHEARSAL_STATUSES.has(status)) {
          throw new HttpError(400, 'Geçersiz prova durumu.');
        }

        const result = db
          .prepare(
            `
            INSERT INTO rehearsals (
              title, act_scene, description, location, start_time, end_time,
              mandatory, rehearsal_type, status, notes, created_by_id, created_by_name
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            title,
            actScene,
            description,
            location,
            startTime,
            endTime,
            mandatory,
            rehearsalType,
            status,
            notes,
            admin.id,
            admin.full_name
          );

        const created = db
          .prepare('SELECT * FROM rehearsals WHERE id = ?')
          .get(Number(result.lastInsertRowid));
        const { totalRoster } = getRehearsalStatsMap(db);
        sendJson(res, 201, mapRehearsal(created, 0, totalRoster));
        return;
      }

      const rehearsalIdMatch = /^\/api\/v1\/rehearsals\/(\d+)$/.exec(pathname);
      if (rehearsalIdMatch && method === 'PUT') {
        requireAdmin(req);
        const rehearsalId = parsePositiveId(rehearsalIdMatch[1], 'prova');
        const existing = db
          .prepare('SELECT * FROM rehearsals WHERE id = ?')
          .get(rehearsalId);
        if (!existing) {
          throw new HttpError(404, 'Prova bulunamadı.');
        }

        const body = await readJsonBody(req);
        const title = body.title !== undefined ? String(body.title).trim() : existing.title;
        const actScene =
          body.actScene !== undefined ? String(body.actScene).trim() : existing.act_scene;
        const description =
          body.description !== undefined
            ? String(body.description).trim()
            : existing.description;
        const location =
          body.location !== undefined ? String(body.location).trim() : existing.location;
        const startTime =
          body.startTime !== undefined ? String(body.startTime).trim() : existing.start_time;
        const endTime =
          body.endTime !== undefined ? String(body.endTime).trim() : existing.end_time;
        const mandatory =
          body.mandatory !== undefined ? (body.mandatory ? 1 : 0) : existing.mandatory;
        const rehearsalType =
          body.rehearsalType !== undefined
            ? String(body.rehearsalType).toUpperCase()
            : existing.rehearsal_type;
        const status =
          body.status !== undefined ? String(body.status).toUpperCase() : existing.status;
        const notes = body.notes !== undefined ? String(body.notes).trim() : existing.notes;

        if (!title || !location || !startTime || !endTime) {
          throw new HttpError(400, 'Başlık, konum, başlangıç ve bitiş saati boş olamaz.');
        }
        if (!VALID_REHEARSAL_TYPES.has(rehearsalType)) {
          throw new HttpError(400, 'Geçersiz prova türü.');
        }
        if (!VALID_REHEARSAL_STATUSES.has(status)) {
          throw new HttpError(400, 'Geçersiz prova durumu.');
        }

        db.prepare(
          `
          UPDATE rehearsals
          SET title = ?, act_scene = ?, description = ?, location = ?,
              start_time = ?, end_time = ?, mandatory = ?,
              rehearsal_type = ?, status = ?, notes = ?
          WHERE id = ?
          `
        ).run(
          title,
          actScene,
          description,
          location,
          startTime,
          endTime,
          mandatory,
          rehearsalType,
          status,
          notes,
          rehearsalId
        );

        const updated = db
          .prepare('SELECT * FROM rehearsals WHERE id = ?')
          .get(rehearsalId);
        const { totalRoster, presentMap } = getRehearsalStatsMap(db);
        sendJson(
          res,
          200,
          mapRehearsal(updated, presentMap.get(rehearsalId) || 0, totalRoster)
        );
        return;
      }

      if (rehearsalIdMatch && method === 'DELETE') {
        requireAdmin(req);
        const rehearsalId = parsePositiveId(rehearsalIdMatch[1], 'prova');
        const info = db.prepare('DELETE FROM rehearsals WHERE id = ?').run(rehearsalId);
        if (info.changes === 0) {
          throw new HttpError(404, 'Silinecek prova bulunamadı.');
        }
        sendNoContent(res);
        return;
      }

      // --- Events ---
      if (method === 'GET' && pathname === '/api/v1/events') {
        requireAuth(req);
        const rows = db.prepare('SELECT * FROM events ORDER BY start_time ASC').all();
        sendJson(res, 200, rows.map(mapEvent));
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/events') {
        const admin = requireAdmin(req);
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        const description = String(body.description || '').trim();
        const location = String(body.location || '').trim();
        const startTime = String(body.startTime || '').trim();
        const endTime = String(body.endTime || '').trim();
        const eventType = String(body.eventType || 'STAGE_PLAY').toUpperCase();

        if (!title || !location || !startTime || !endTime) {
          throw new HttpError(400, 'Etkinlik başlığı, konum ve tarih bilgileri zorunludur.');
        }
        if (!VALID_EVENT_TYPES.has(eventType)) {
          throw new HttpError(400, 'Geçersiz etkinlik türü.');
        }

        const result = db
          .prepare(
            `
            INSERT INTO events (
              title, description, location, start_time, end_time,
              event_type, created_by_id, created_by_name
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            title,
            description,
            location,
            startTime,
            endTime,
            eventType,
            admin.id,
            admin.full_name
          );

        const created = db
          .prepare('SELECT * FROM events WHERE id = ?')
          .get(Number(result.lastInsertRowid));
        sendJson(res, 201, mapEvent(created));
        return;
      }

      // --- Announcements ---
      if (method === 'GET' && pathname === '/api/v1/announcements') {
        requireAuth(req);
        const rows = db
          .prepare(
            'SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC, id DESC'
          )
          .all();
        sendJson(res, 200, rows.map(mapAnnouncement));
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/announcements') {
        const admin = requireAdmin(req);
        const body = await readJsonBody(req);

        const title = String(body.title || '').trim();
        const content = String(body.content || '').trim();
        const summary =
          String(body.summary || '').trim() ||
          (content.length > 140 ? `${content.slice(0, 137)}...` : content);
        const category = String(body.category || 'GENERAL').toUpperCase();
        const pinned = body.pinned ? 1 : 0;
        const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;

        if (!title || !content) {
          throw new HttpError(400, 'Duyuru başlığı ve içeriği zorunludur.');
        }
        if (!VALID_ANNOUNCEMENT_CATEGORIES.has(category)) {
          throw new HttpError(400, 'Geçersiz duyuru kategorisi.');
        }

        const createdAt = new Date().toISOString();
        const result = db
          .prepare(
            `
            INSERT INTO announcements (
              title, summary, content, category, pinned, image_url,
              created_by_id, created_by_name, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            title,
            summary,
            content,
            category,
            pinned,
            imageUrl,
            admin.id,
            admin.full_name,
            createdAt
          );

        const created = db
          .prepare('SELECT * FROM announcements WHERE id = ?')
          .get(Number(result.lastInsertRowid));
        sendJson(res, 201, mapAnnouncement(created));
        return;
      }

      const announcementDeleteMatch = /^\/api\/v1\/announcements\/(\d+)$/.exec(pathname);
      if (method === 'DELETE' && announcementDeleteMatch) {
        requireAdmin(req);
        const announcementId = parsePositiveId(announcementDeleteMatch[1], 'duyuru');
        const info = db
          .prepare('DELETE FROM announcements WHERE id = ?')
          .run(announcementId);
        if (info.changes === 0) {
          throw new HttpError(404, 'Silinecek duyuru bulunamadı.');
        }
        sendNoContent(res);
        return;
      }

      // --- Attendance & Dynamic QR ---
      if (method === 'POST' && pathname === '/api/v1/attendance/generate-qr') {
        const user = requireAuth(req);
        let rawRehearsalId = reqUrl.searchParams.get('rehearsalId');
        if (!rawRehearsalId) {
          const body = await readJsonBody(req);
          if (body.rehearsalId !== undefined) {
            rawRehearsalId = String(body.rehearsalId);
          }
        }
        const rehearsalId = parsePositiveId(rawRehearsalId, 'prova');
        const rehearsal = db
          .prepare('SELECT * FROM rehearsals WHERE id = ?')
          .get(rehearsalId);
        if (!rehearsal) {
          throw new HttpError(404, 'Seçili prova bulunamadı.');
        }

        const qrToken = signQrJwt({ userId: user.id, rehearsalId: rehearsal.id });
        const expiresInSeconds = 90;
        const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

        sendJson(res, 200, {
          qrToken,
          rehearsalId: Number(rehearsal.id),
          rehearsalTitle: rehearsal.title,
          memberId: Number(user.id),
          memberName: user.full_name,
          expiresInSeconds,
          expiresAt,
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/attendance/scan') {
        const admin = requireAdmin(req);
        const body = await readJsonBody(req);
        const qrToken = String(body.qrToken || '').trim();
        if (!qrToken) {
          throw new HttpError(400, 'QR kod verisi eksik.');
        }

        let payload;
        try {
          payload = verifyJwt(qrToken);
        } catch (err) {
          if (err.code === 'TOKEN_EXPIRED') {
            throw new HttpError(
              401,
              'QR kodun 90 saniyelik süresi dolmuş. Üyeden yeni QR kod üretmesini isteyin.'
            );
          }
          throw new HttpError(400, 'Geçersiz veya doğrulanamayan QR kod.');
        }

        if (payload.type !== 'ATTENDANCE_QR') {
          throw new HttpError(400, 'Okutulan kod bir yoklama QR kodu değil.');
        }

        const tokenRehearsalId = Number(payload.rehearsalId);
        if (
          body.rehearsalId !== undefined &&
          body.rehearsalId !== null &&
          Number(body.rehearsalId) !== tokenRehearsalId
        ) {
          throw new HttpError(400, 'Bu QR kod seçili provaya ait değil.');
        }

        const memberId = parsePositiveId(payload.sub, 'üye');
        const rehearsalId = parsePositiveId(tokenRehearsalId, 'prova');

        const member = db.prepare('SELECT * FROM users WHERE id = ?').get(memberId);
        if (!member || !member.active) {
          throw new HttpError(404, 'Üye kaydı bulunamadı veya pasif durumda.');
        }

        const rehearsal = db
          .prepare('SELECT * FROM rehearsals WHERE id = ?')
          .get(rehearsalId);
        if (!rehearsal) {
          throw new HttpError(404, 'Prova kaydı bulunamadı.');
        }

        const existing = db
          .prepare('SELECT * FROM attendance WHERE user_id = ? AND rehearsal_id = ?')
          .get(memberId, rehearsalId);

        if (existing && existing.status === 'PRESENT') {
          throw new HttpError(
            409,
            `${member.full_name} bu prova için zaten yoklamada MEVCUT olarak işaretlenmiş.`
          );
        }

        const nowIso = new Date().toISOString();
        let recordId;
        if (existing) {
          db.prepare(
            `
            UPDATE attendance
            SET status = 'PRESENT', scanned_at = ?, scanned_by_id = ?,
                scanned_by_name = ?, notes = 'QR yoklama ile giriş onaylandı'
            WHERE id = ?
            `
          ).run(nowIso, admin.id, admin.full_name, existing.id);
          recordId = Number(existing.id);
        } else {
          const insertRes = db
            .prepare(
              `
              INSERT INTO attendance (
                user_id, rehearsal_id, status, scanned_at,
                scanned_by_id, scanned_by_name, notes
              ) VALUES (?, ?, 'PRESENT', ?, ?, ?, 'QR yoklama ile giriş')
              `
            )
            .run(memberId, rehearsalId, nowIso, admin.id, admin.full_name);
          recordId = Number(insertRes.lastInsertRowid);
        }

        const record = fetchAttendanceRecordById(db, recordId);
        sendJson(res, 201, mapAttendance(record));
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/attendance/manual') {
        const admin = requireAdmin(req);
        const body = await readJsonBody(req);
        const userId = parsePositiveId(body.userId, 'üye');
        const rehearsalId = parsePositiveId(body.rehearsalId, 'prova');
        const status = String(body.status || '').toUpperCase();
        const notes = String(body.notes || '').trim();

        if (!VALID_ATTENDANCE_STATUSES.has(status)) {
          throw new HttpError(400, 'Geçersiz yoklama durumu.');
        }

        const member = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
        if (!member) {
          throw new HttpError(404, 'Üye bulunamadı.');
        }
        const rehearsal = db
          .prepare('SELECT id FROM rehearsals WHERE id = ?')
          .get(rehearsalId);
        if (!rehearsal) {
          throw new HttpError(404, 'Prova bulunamadı.');
        }

        const nowIso = new Date().toISOString();
        db.prepare(
          `
          INSERT INTO attendance (
            user_id, rehearsal_id, status, scanned_at,
            scanned_by_id, scanned_by_name, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, rehearsal_id) DO UPDATE SET
            status = excluded.status,
            scanned_at = excluded.scanned_at,
            scanned_by_id = excluded.scanned_by_id,
            scanned_by_name = excluded.scanned_by_name,
            notes = excluded.notes
          `
        ).run(
          userId,
          rehearsalId,
          status,
          nowIso,
          admin.id,
          admin.full_name,
          notes || 'Yönetici manuel güncelleme'
        );

        const row = db
          .prepare('SELECT id FROM attendance WHERE user_id = ? AND rehearsal_id = ?')
          .get(userId, rehearsalId);
        const record = fetchAttendanceRecordById(db, Number(row.id));
        sendJson(res, 200, mapAttendance(record));
        return;
      }

      const rehAttMatch = /^\/api\/v1\/attendance\/rehearsal\/(\d+)$/.exec(pathname);
      if (method === 'GET' && rehAttMatch) {
        requireAuth(req);
        const rehearsalId = parsePositiveId(rehAttMatch[1], 'prova');
        const rehearsal = db
          .prepare('SELECT id FROM rehearsals WHERE id = ?')
          .get(rehearsalId);
        if (!rehearsal) {
          throw new HttpError(404, 'Prova bulunamadı.');
        }

        const rows = db
          .prepare(
            `
            SELECT
              a.id, a.user_id, u.full_name AS user_name, u.student_number,
              u.stage_title, u.team_unit,
              a.rehearsal_id, r.title AS rehearsal_title,
              a.status, a.scanned_at, a.scanned_by_name, a.notes
            FROM attendance a
            JOIN users u ON u.id = a.user_id
            JOIN rehearsals r ON r.id = a.rehearsal_id
            WHERE a.rehearsal_id = ?
            ORDER BY a.scanned_at DESC, a.id DESC
            `
          )
          .all(rehearsalId);

        sendJson(res, 200, rows.map(mapAttendance));
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/attendance/my-status') {
        const user = requireAuth(req);
        const rehearsalId = parsePositiveId(
          reqUrl.searchParams.get('rehearsalId'),
          'prova'
        );
        const row = db
          .prepare(
            `
            SELECT
              a.id, a.user_id, u.full_name AS user_name, u.student_number,
              u.stage_title, u.team_unit,
              a.rehearsal_id, r.title AS rehearsal_title,
              a.status, a.scanned_at, a.scanned_by_name, a.notes
            FROM attendance a
            JOIN users u ON u.id = a.user_id
            JOIN rehearsals r ON r.id = a.rehearsal_id
            WHERE a.user_id = ? AND a.rehearsal_id = ?
            `
          )
          .get(user.id, rehearsalId);

        sendJson(res, 200, {
          attended: Boolean(row && row.status === 'PRESENT'),
          record: row ? mapAttendance(row) : null,
        });
        return;
      }

      // --- Reports & Analytics ---
      if (method === 'GET' && pathname === '/api/v1/reports/overview') {
        const authUser = requireAuth(req);

        const activeUsers = db
          .prepare('SELECT * FROM users WHERE active = 1 ORDER BY id ASC')
          .all();
        const totalMembers = activeUsers.length;
        const teamCount = new Set(activeUsers.map((u) => u.team_unit)).size;

        const rehearsals = db
          .prepare('SELECT * FROM rehearsals ORDER BY start_time DESC, id DESC')
          .all();
        const attendanceRows = db.prepare('SELECT * FROM attendance').all();

        const attByUserReh = new Map();
        const attByReh = new Map();
        for (const a of attendanceRows) {
          const uid = Number(a.user_id);
          const rid = Number(a.rehearsal_id);
          attByUserReh.set(`${uid}:${rid}`, a);
          if (!attByReh.has(rid)) attByReh.set(rid, []);
          attByReh.get(rid).push(a);
        }

        const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;

        // Member stats (personalized for authUser)
        const userRelevantRehearsals = rehearsals.filter((r) => {
          if (r.status === 'COMPLETED') return true;
          return attByUserReh.has(`${authUser.id}:${r.id}`);
        });

        let recentAttended = 0;
        const recentTotal = userRelevantRehearsals.length;
        let present30 = 0;
        let excusedOrAbsent30 = 0;
        let total30 = 0;

        for (const r of userRelevantRehearsals) {
          const rec = attByUserReh.get(`${authUser.id}:${r.id}`);
          const isPresent = rec && rec.status === 'PRESENT';
          if (isPresent) recentAttended += 1;

          const startMs = Date.parse(r.start_time);
          if (!Number.isNaN(startMs) && startMs >= thirtyDaysAgoMs) {
            total30 += 1;
            if (isPresent) {
              present30 += 1;
            } else {
              excusedOrAbsent30 += 1;
            }
          }
        }

        const ratePercent =
          recentTotal > 0 ? Math.round((recentAttended / recentTotal) * 100) : 0;
        const last30DaysPercent =
          total30 > 0 ? Math.round((present30 / total30) * 100) : 0;

        // Admin 30-day aggregate stats & active rehearsal readiness
        let presentCount = 0;
        let absentCount = 0;
        let excusedCount = 0;

        for (const r of rehearsals) {
          const startMs = Date.parse(r.start_time);
          const inWindow = !Number.isNaN(startMs) && startMs >= thirtyDaysAgoMs;
          if (!inWindow || r.status === 'SCHEDULED') continue;

          const recs = attByReh.get(Number(r.id)) || [];
          for (const rec of recs) {
            if (rec.status === 'PRESENT') presentCount += 1;
            else if (rec.status === 'EXCUSED') excusedCount += 1;
            else if (rec.status === 'ABSENT') absentCount += 1;
          }
        }

        const totalAdminRecords = presentCount + absentCount + excusedCount;
        const overallPercent =
          totalAdminRecords > 0
            ? Math.round((presentCount / totalAdminRecords) * 100)
            : 0;

        const activeRehearsal = rehearsals.find((r) => r.status === 'ACTIVE') || null;
        let activeRehearsalReady = 0;
        let activeRehearsalPending = 0;
        if (activeRehearsal) {
          const activeRecs = attByReh.get(Number(activeRehearsal.id)) || [];
          const activePresent = activeRecs.filter((r) => r.status === 'PRESENT').length;
          const activeMarked = activeRecs.length;
          activeRehearsalReady = activePresent;
          activeRehearsalPending = Math.max(0, totalMembers - activeMarked);
        }

        // Rehearsal breakdown (COMPLETED and ACTIVE)
        const rehearsalBreakdown = rehearsals
          .filter((r) => r.status === 'COMPLETED' || r.status === 'ACTIVE')
          .map((r) => {
            const recs = attByReh.get(Number(r.id)) || [];
            const present = recs.filter((x) => x.status === 'PRESENT').length;
            const excused = recs.filter((x) => x.status === 'EXCUSED').length;
            const absent = recs.filter((x) => x.status === 'ABSENT').length;
            const denom = present + excused + absent;
            const rehRate = denom > 0 ? Math.round((present / denom) * 100) : 0;
            return {
              rehearsalId: Number(r.id),
              title: r.title,
              startTime: r.start_time,
              location: r.location,
              present,
              excused,
              absent,
              ratePercent: rehRate,
            };
          });

        // Member leaderboard
        const memberLeaderboard = activeUsers
          .map((u) => {
            const relevant = rehearsals.filter(
              (r) => r.status === 'COMPLETED' || attByUserReh.has(`${u.id}:${r.id}`)
            );
            const total = relevant.length;
            let attended = 0;
            for (const r of relevant) {
              const rec = attByUserReh.get(`${u.id}:${r.id}`);
              if (rec && rec.status === 'PRESENT') attended += 1;
            }
            const userRate = total > 0 ? Math.round((attended / total) * 100) : 0;
            return {
              userId: Number(u.id),
              fullName: u.full_name,
              stageTitle: u.stage_title,
              teamUnit: u.team_unit,
              attended,
              total,
              ratePercent: userRate,
            };
          })
          .sort(
            (a, b) =>
              b.ratePercent - a.ratePercent ||
              b.attended - a.attended ||
              a.fullName.localeCompare(b.fullName, 'tr')
          );

        sendJson(res, 200, {
          memberStats: {
            ratePercent,
            recentAttended,
            recentTotal,
            last30DaysPercent,
            present30,
            excusedOrAbsent30,
            total30,
          },
          adminStats: {
            overallPercent,
            presentCount,
            absentCount,
            excusedCount,
            totalMembers,
            teamCount,
            activeRehearsalReady,
            activeRehearsalPending,
          },
          rehearsalBreakdown,
          memberLeaderboard,
        });
        return;
      }

      // --- Materials ---
      if (method === 'GET' && pathname === '/api/v1/materials') {
        requireAuth(req);
        const categoryParam = reqUrl.searchParams.get('category');
        let rows;
        if (categoryParam && categoryParam.trim()) {
          const category = categoryParam.trim().toUpperCase();
          rows = db
            .prepare(
              'SELECT * FROM materials WHERE category = ? ORDER BY created_at DESC, id DESC'
            )
            .all(category);
        } else {
          rows = db
            .prepare('SELECT * FROM materials ORDER BY created_at DESC, id DESC')
            .all();
        }
        sendJson(res, 200, rows.map(mapMaterial));
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/materials') {
        const admin = requireAdmin(req);
        const body = await readJsonBody(req);

        const title = String(body.title || '').trim();
        const description = String(body.description || '').trim();
        const contentPreview = String(body.contentPreview || '').trim() || description;
        const fileUrl = String(body.fileUrl || '').trim();
        const fileType = String(body.fileType || 'NOTE').toUpperCase();
        const category = String(body.category || 'ACTING').toUpperCase();

        if (!title || !description) {
          throw new HttpError(400, 'Materyal başlığı ve açıklaması zorunludur.');
        }
        if (!VALID_MATERIAL_FILE_TYPES.has(fileType)) {
          throw new HttpError(400, 'Geçersiz dosya türü.');
        }
        if (!VALID_MATERIAL_CATEGORIES.has(category)) {
          throw new HttpError(400, 'Geçersiz materyal kategorisi.');
        }

        const createdAt = new Date().toISOString();
        const result = db
          .prepare(
            `
            INSERT INTO materials (
              title, description, content_preview, file_url, file_type,
              category, uploaded_by_id, uploaded_by_name, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            title,
            description,
            contentPreview,
            fileUrl,
            fileType,
            category,
            admin.id,
            admin.full_name,
            createdAt
          );

        const created = db
          .prepare('SELECT * FROM materials WHERE id = ?')
          .get(Number(result.lastInsertRowid));
        sendJson(res, 201, mapMaterial(created));
        return;
      }

      // --- Quiz ---
      if (method === 'GET' && pathname === '/api/v1/quiz/questions') {
        requireAuth(req);
        const questions = db
          .prepare('SELECT id, question_text, points FROM quiz_questions ORDER BY id ASC')
          .all();
        const options = db
          .prepare('SELECT id, question_id, option_text FROM quiz_options ORDER BY id ASC')
          .all();

        const optionsByQuestion = new Map();
        for (const opt of options) {
          const qid = Number(opt.question_id);
          if (!optionsByQuestion.has(qid)) optionsByQuestion.set(qid, []);
          // Never expose is_correct in GET /quiz/questions
          optionsByQuestion.get(qid).push({
            id: Number(opt.id),
            optionText: opt.option_text,
          });
        }

        sendJson(
          res,
          200,
          questions.map((q) => ({
            id: Number(q.id),
            questionText: q.question_text,
            points: Number(q.points),
            options: optionsByQuestion.get(Number(q.id)) || [],
          }))
        );
        return;
      }

      if (method === 'POST' && pathname === '/api/v1/quiz/submit') {
        const user = requireAuth(req);
        const body = await readJsonBody(req);
        const answers = Array.isArray(body.answers) ? body.answers : [];

        const questions = db
          .prepare('SELECT id, points FROM quiz_questions ORDER BY id ASC')
          .all();
        const correctOptions = db
          .prepare('SELECT id, question_id FROM quiz_options WHERE is_correct = 1')
          .all();

        const correctByQuestion = new Map();
        for (const opt of correctOptions) {
          correctByQuestion.set(Number(opt.question_id), Number(opt.id));
        }

        const answerByQuestion = new Map();
        for (const ans of answers) {
          if (ans && ans.questionId !== undefined) {
            answerByQuestion.set(
              Number(ans.questionId),
              Number(ans.selectedOptionId || 0)
            );
          }
        }

        let correctCount = 0;
        let totalScore = 0;
        let maxScore = 0;
        const results = [];

        for (const q of questions) {
          const qid = Number(q.id);
          const pts = Number(q.points);
          maxScore += pts;

          const correctOptionId = correctByQuestion.get(qid) || 0;
          const selectedOptionId = answerByQuestion.get(qid) || 0;
          const isCorrect =
            selectedOptionId > 0 && selectedOptionId === correctOptionId;

          if (isCorrect) {
            correctCount += 1;
            totalScore += pts;
          }

          results.push({
            questionId: qid,
            selectedOptionId,
            correctOptionId,
            isCorrect,
          });
        }

        const attemptRes = db
          .prepare(
            `
            INSERT INTO quiz_attempts (
              user_id, total_questions, correct_count, total_score, max_score, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            user.id,
            questions.length,
            correctCount,
            totalScore,
            maxScore,
            new Date().toISOString()
          );

        sendJson(res, 200, {
          attemptId: Number(attemptRes.lastInsertRowid),
          totalQuestions: questions.length,
          correctCount,
          totalScore,
          maxScore,
          results,
        });
        return;
      }

      // --- Feedback ---
      if (method === 'POST' && pathname === '/api/v1/feedback') {
        const user = requireAuth(req);
        const body = await readJsonBody(req);
        const subject = String(body.subject || '').trim();
        const content = String(body.content || '').trim();
        const anonymous = Boolean(body.anonymous);

        if (!subject || !content) {
          throw new HttpError(400, 'Konu ve mesaj içeriği zorunludur.');
        }

        const createdAt = new Date().toISOString();
        const result = db
          .prepare(
            `
            INSERT INTO feedback (user_id, subject, content, anonymous, created_at)
            VALUES (?, ?, ?, ?, ?)
            `
          )
          .run(user.id, subject, content, anonymous ? 1 : 0, createdAt);

        const row = db
          .prepare(
            `
            SELECT f.*, u.full_name AS user_name, u.email AS user_email
            FROM feedback f
            LEFT JOIN users u ON u.id = f.user_id
            WHERE f.id = ?
            `
          )
          .get(Number(result.lastInsertRowid));

        sendJson(res, 201, mapFeedback(row));
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/feedback/all') {
        requireAdmin(req);
        const rows = db
          .prepare(
            `
            SELECT f.*, u.full_name AS user_name, u.email AS user_email
            FROM feedback f
            LEFT JOIN users u ON u.id = f.user_id
            ORDER BY f.created_at DESC, f.id DESC
            `
          )
          .all();

        sendJson(res, 200, rows.map(mapFeedback));
        return;
      }

      throw new HttpError(404, 'API uç noktası bulunamadı.');
    } catch (err) {
      if (err instanceof HttpError) {
        sendJson(res, err.status, { message: err.message });
        return;
      }
      console.error('[server] Unexpected error:', err);
      sendJson(res, 500, { message: 'Sunucu tarafında beklenmeyen bir hata oluştu.' });
    }
  });

  server.on('close', () => {
    try {
      db.close();
    } catch {
      // ignore double-close
    }
  });

  return { server, db };
}

module.exports = {
  createAppServer,
};
