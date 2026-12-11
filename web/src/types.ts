export type UserRole = 'MEMBER' | 'ADMIN';

export type AppTab = 'home' | 'calendar' | 'qr' | 'announcements' | 'club';
export type ClubSubTab = 'materials' | 'quiz' | 'feedback' | 'profile';

export interface User {
  id: number;
  email: string;
  fullName: string;
  studentNumber: string | null;
  phone: string | null;
  role: UserRole;
  stageTitle: string;
  teamUnit: string;
  active: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}

export interface Rehearsal {
  id: number;
  title: string;
  actScene: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  mandatory: boolean;
  rehearsalType: 'REHEARSAL' | 'WORKSHOP';
  status: 'ACTIVE' | 'SCHEDULED' | 'COMPLETED';
  notes: string;
  createdByName: string;
  presentCount?: number;
  totalRoster?: number;
}

export interface TheatreEvent {
  id: number;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  eventType: 'STAGE_PLAY' | 'WORKSHOP' | 'AUDITION';
  createdByName: string;
}

export interface Announcement {
  id: number;
  title: string;
  summary: string;
  content: string;
  category: 'CAST' | 'COSTUME' | 'STAGE_NOTE' | 'GENERAL';
  pinned: boolean;
  imageUrl?: string | null;
  createdByName: string;
  createdAt: string;
}

export interface QrGenerateResponse {
  qrToken: string;
  rehearsalId: number;
  rehearsalTitle: string;
  memberId: number;
  memberName: string;
  expiresInSeconds: number;
  expiresAt: string;
}

export type AttendanceStatus = 'PRESENT' | 'EXCUSED' | 'ABSENT';

export interface AttendanceRecord {
  id: number;
  userId: number;
  userName: string;
  studentNumber: string | null;
  stageTitle: string;
  teamUnit: string;
  rehearsalId: number;
  rehearsalTitle: string;
  status: AttendanceStatus;
  scannedAt: string;
  scannedByName: string;
  notes: string;
}

export interface MyAttendanceStatusResponse {
  attended: boolean;
  record: AttendanceRecord | null;
}

export interface ReportsOverview {
  memberStats: {
    ratePercent: number;
    recentAttended: number;
    recentTotal: number;
    last30DaysPercent: number;
    present30: number;
    excusedOrAbsent30: number;
    total30: number;
  };
  adminStats: {
    overallPercent: number;
    presentCount: number;
    absentCount: number;
    excusedCount: number;
    totalMembers: number;
    teamCount: number;
    activeRehearsalReady: number;
    activeRehearsalPending: number;
  };
  rehearsalBreakdown: Array<{
    rehearsalId: number;
    title: string;
    startTime: string;
    location: string;
    present: number;
    excused: number;
    absent: number;
    ratePercent: number;
  }>;
  memberLeaderboard: Array<{
    userId: number;
    fullName: string;
    stageTitle: string;
    teamUnit: string;
    attended: number;
    total: number;
    ratePercent: number;
  }>;
}

export interface MaterialItem {
  id: number;
  title: string;
  description: string;
  contentPreview: string;
  fileUrl: string;
  fileType: 'PDF' | 'SCRIPT' | 'NOTE';
  category: 'DICTION' | 'ACTING' | 'SCRIPT' | 'STAGE_TECH';
  uploadedByName: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: number;
  questionText: string;
  points: number;
  options: Array<{
    id: number;
    optionText: string;
  }>;
}

export interface QuizSubmitResponse {
  attemptId: number;
  totalQuestions: number;
  correctCount: number;
  totalScore: number;
  maxScore: number;
  results: Array<{
    questionId: number;
    selectedOptionId: number;
    correctOptionId: number;
    isCorrect: boolean;
  }>;
}

export interface FeedbackItem {
  id: number;
  subject: string;
  content: string;
  anonymous: boolean;
  userName: string;
  userEmail: string | null;
  createdAt: string;
}
