-- ========================================================
-- İKÇÜ Tiyatro Topluluk Uygulaması - Veritabanı Şeması
-- ========================================================

-- 1. USERS TABLOSU
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    student_number VARCHAR(30),
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER', -- Yalnızca MEMBER veya ADMIN
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. REHEARSALS (PROVALAR) TABLOSU
CREATE TABLE IF NOT EXISTS rehearsals (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    location VARCHAR(150) NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED', -- SCHEDULED, ACTIVE, COMPLETED, CANCELLED
    notes TEXT,
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rehearsals_time ON rehearsals(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_rehearsals_status ON rehearsals(status);

-- 3. EVENTS (ETKİNLİKLER) TABLOSU
CREATE TABLE IF NOT EXISTS events (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    location VARCHAR(150) NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    event_type VARCHAR(50) NOT NULL DEFAULT 'STAGE_PLAY', -- STAGE_PLAY, WORKSHOP, FESTIVAL, MEETING
    poster_url VARCHAR(500),
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. ATTENDANCE (YOKLAMA) TABLOSU
-- Kural: Aynı üye aynı prova için birden fazla kez yoklama kaydı oluşturamaz!
CREATE TABLE IF NOT EXISTS attendance (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rehearsal_id BIGINT NOT NULL REFERENCES rehearsals(id) ON DELETE CASCADE,
    scanned_by BIGINT REFERENCES users(id) ON DELETE SET NULL, -- Taramayı yapan yönetici
    scanned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'PRESENT', -- PRESENT, EXCUSED, ABSENT
    notes VARCHAR(255),
    CONSTRAINT uk_attendance_user_rehearsal UNIQUE (user_id, rehearsal_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_rehearsal ON attendance(rehearsal_id);
CREATE INDEX IF NOT EXISTS idx_attendance_user ON attendance(user_id);

-- 5. EDUCATIONAL_MATERIALS (EĞİTİM MATERYALLERİ) TABLOSU
CREATE TABLE IF NOT EXISTS educational_materials (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL DEFAULT 'PDF', -- PDF, SCRIPT, NOTES
    category VARCHAR(50) NOT NULL DEFAULT 'ACTING', -- ACTING, DICTION, STAGE_CRAFT, PLAYWRITING
    uploaded_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. QUIZ QUESTIONS & OPTIONS (TİYATRO BİLGİ YARIŞMASI)
CREATE TABLE IF NOT EXISTS quiz_questions (
    id BIGSERIAL PRIMARY KEY,
    question_text TEXT NOT NULL,
    explanation TEXT,
    points INT NOT NULL DEFAULT 10,
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quiz_options (
    id BIGSERIAL PRIMARY KEY,
    question_id BIGINT NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score INT NOT NULL DEFAULT 0,
    total_questions INT NOT NULL DEFAULT 0,
    correct_count INT NOT NULL DEFAULT 0,
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. FEEDBACK (GERİ BİLDİRİM) TABLOSU
-- Kural: Anonim geri bildirimde kullanıcının kimliği yöneticilere gösterilmez!
CREATE TABLE IF NOT EXISTS feedback (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    subject VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
