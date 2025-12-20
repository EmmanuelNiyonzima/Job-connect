
export type UserRole = 'student' | 'sme' | 'admin' | 'guest';

export interface StudentProfile {
  university: string;
  degree: string;
  skills: string[];
  videoIntroUrl?: string;
  bio: string;
  gradYear: number;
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
}

export interface Application {
  id: string;
  jobId: string;
  studentId: string;
  status: 'applied' | 'shortlisted' | 'interview' | 'rejected';
  appliedAt: string;
}
