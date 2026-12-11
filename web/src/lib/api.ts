import type {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  AuthResponse,
  FeedbackItem,
  MaterialItem,
  MyAttendanceStatusResponse,
  QrGenerateResponse,
  QuizQuestion,
  QuizSubmitResponse,
  Rehearsal,
  ReportsOverview,
  TheatreEvent,
  User,
  UserRole,
} from '../types';

const TOKEN_KEY = 'ikcu_tiyatro_jwt';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as unknown as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.message || `Sunucu hatası (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Public / Auth
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    studentNumber?: string;
    phone?: string;
    teamUnit?: string;
  }) =>
    request<AuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<User>('/api/v1/auth/me'),

  getPublicNextRehearsal: () => request<Rehearsal | null>('/api/v1/public/next-rehearsal'),

  // Users (Admin)
  getUsers: () => request<User[]>('/api/v1/users'),
  updateUser: (
    id: number,
    payload: Partial<{ role: UserRole; stageTitle: string; teamUnit: string; active: boolean }>
  ) =>
    request<User>(`/api/v1/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Rehearsals & Events
  getRehearsals: () => request<Rehearsal[]>('/api/v1/rehearsals'),
  createRehearsal: (payload: {
    title: string;
    actScene?: string;
    description?: string;
    location: string;
    startTime: string;
    endTime: string;
    mandatory?: boolean;
    rehearsalType?: 'REHEARSAL' | 'WORKSHOP';
    status?: 'ACTIVE' | 'SCHEDULED' | 'COMPLETED';
    notes?: string;
  }) =>
    request<Rehearsal>('/api/v1/rehearsals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateRehearsal: (id: number, payload: Partial<Rehearsal>) =>
    request<Rehearsal>(`/api/v1/rehearsals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteRehearsal: (id: number) =>
    request<void>(`/api/v1/rehearsals/${id}`, {
      method: 'DELETE',
    }),

  getEvents: () => request<TheatreEvent[]>('/api/v1/events'),
  createEvent: (payload: {
    title: string;
    description: string;
    location: string;
    startTime: string;
    endTime: string;
    eventType: 'STAGE_PLAY' | 'WORKSHOP' | 'AUDITION';
  }) =>
    request<TheatreEvent>('/api/v1/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Announcements
  getAnnouncements: () => request<Announcement[]>('/api/v1/announcements'),
  createAnnouncement: (payload: {
    title: string;
    summary?: string;
    content: string;
    category: 'CAST' | 'COSTUME' | 'STAGE_NOTE' | 'GENERAL';
    pinned?: boolean;
    imageUrl?: string;
  }) =>
    request<Announcement>('/api/v1/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAnnouncement: (id: number) =>
    request<void>(`/api/v1/announcements/${id}`, {
      method: 'DELETE',
    }),

  // Attendance & Dynamic QR
  generateQr: (rehearsalId: number) =>
    request<QrGenerateResponse>(`/api/v1/attendance/generate-qr?rehearsalId=${rehearsalId}`, {
      method: 'POST',
    }),

  scanQr: (qrToken: string, rehearsalId: number) =>
    request<AttendanceRecord>('/api/v1/attendance/scan', {
      method: 'POST',
      body: JSON.stringify({ qrToken, rehearsalId }),
    }),

  setManualAttendance: (payload: {
    userId: number;
    rehearsalId: number;
    status: AttendanceStatus;
    notes?: string;
  }) =>
    request<AttendanceRecord>('/api/v1/attendance/manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRehearsalAttendance: (rehearsalId: number) =>
    request<AttendanceRecord[]>(`/api/v1/attendance/rehearsal/${rehearsalId}`),

  getMyAttendanceStatus: (rehearsalId: number) =>
    request<MyAttendanceStatusResponse>(`/api/v1/attendance/my-status?rehearsalId=${rehearsalId}`),

  // Reports & Analytics
  getReportsOverview: () => request<ReportsOverview>('/api/v1/reports/overview'),

  // Club Hub: Materials, Quiz, Feedback
  getMaterials: (category?: string) =>
    request<MaterialItem[]>(
      category ? `/api/v1/materials?category=${encodeURIComponent(category)}` : '/api/v1/materials'
    ),
  createMaterial: (payload: {
    title: string;
    description: string;
    contentPreview?: string;
    fileUrl?: string;
    fileType: 'PDF' | 'SCRIPT' | 'NOTE';
    category: 'DICTION' | 'ACTING' | 'SCRIPT' | 'STAGE_TECH';
  }) =>
    request<MaterialItem>('/api/v1/materials', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getQuizQuestions: () => request<QuizQuestion[]>('/api/v1/quiz/questions'),
  submitQuiz: (answers: Array<{ questionId: number; selectedOptionId: number }>) =>
    request<QuizSubmitResponse>('/api/v1/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  submitFeedback: (payload: { subject: string; content: string; anonymous: boolean }) =>
    request<FeedbackItem>('/api/v1/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAllFeedback: () => request<FeedbackItem[]>('/api/v1/feedback/all'),
};
