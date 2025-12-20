
export type UserRole = 'student' | 'sme' | 'admin' | 'guest';

export interface InterviewRecording {
  question: string;
  videoUrl?: string; // Mock URL for demo
  timestamp: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  type: 'match' | 'system';
}

export interface StudentProfile {
  university: string;
  degree: string;
  major: string;
  gpa: string;
  skills: string[];
  videoIntroUrl?: string;
  bio: string;
  gradYear: number;
  aiGrade?: string; // e.g., "A+", "B"
  interviewScore?: number; // 0-100
  interviewFeedback?: string;
  isOnboarded: boolean;
  recordings?: InterviewRecording[];
  status: 'pending_verification' | 'verified' | 'rejected';
}

export interface CompanyDetails {
  companyName: string;
  sector: string;
  location: string;
  description: string;
}

export interface User {
  uid: string;
  role: UserRole;
  name: string;
  email: string;
  isVerified: boolean;
  profile?: StudentProfile;
  companyDetails?: CompanyDetails;
}

export interface Job {
  id: string;
  employerId: string;
  companyName: string;
  title: string;
  type: 'Internship' | 'Full-time';
  location: string;
  salary: string;
  description: string;
  postedAt: string;
  tags: string[];
  customQuestions?: string[];
}

export interface Application {
  id: string;
  jobId: string;
  studentId: string;
  status: 'applied' | 'shortlisted' | 'interview' | 'rejected';
  appliedAt: string;
  answers?: Record<string, string>;
  aiMatchScore?: number;
  aiMatchAnalysis?: string;
}
