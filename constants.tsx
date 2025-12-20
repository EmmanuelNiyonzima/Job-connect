
import React from 'react';
import { User, Job } from './types';

export const COLORS = {
  primary: '#1E40AF', // Professional Blue
  secondary: '#10B981', // Growth Green
  accent: '#F59E0B', // Trust Amber
};

export const MOCK_USERS: User[] = [
  {
    uid: 's1',
    role: 'student',
    name: 'Jean-Claude Niyomugabo',
    email: 'jc@example.rw',
    isVerified: true,
    // Fix: Added missing major, gpa, and isOnboarded properties to satisfied StudentProfile interface
    profile: {
      university: 'University of Rwanda',
      degree: 'Computer Science',
      major: 'Software Engineering',
      gpa: '3.8/4.0',
      skills: ['React', 'TypeScript', 'Node.js', 'English Proficiency'],
      bio: 'Aspiring software engineer passionate about building community solutions.',
      videoIntroUrl: 'https://youtube.com/watch?v=example',
      gradYear: 2024,
      isOnboarded: true,
      // Fix: Added missing status property to satisfy the StudentProfile interface
      status: 'verified'
    }
  },
  {
    uid: 's2',
    role: 'student',
    name: 'Divine Uwase',
    email: 'divine@example.rw',
    isVerified: false,
    // Fix: Added missing major, gpa, and isOnboarded properties to satisfied StudentProfile interface
    profile: {
      university: 'Kigali Independent University',
      degree: 'Business Administration',
      major: 'Logistics',
      gpa: '3.5/4.0',
      skills: ['Project Management', 'Market Research', 'Kinyarwanda'],
      bio: 'Detailed oriented business graduate looking for growth in logistics.',
      gradYear: 2023,
      isOnboarded: false,
      // Fix: Added missing status property to satisfy the StudentProfile interface
      status: 'pending_verification'
    }
  },
  {
    uid: 'e1',
    role: 'sme',
    name: 'Alice Mutoni',
    email: 'alice@kigalitech.rw',
    isVerified: true,
    companyDetails: {
      companyName: 'Kigali Tech Hub',
      sector: 'IT & Services',
      location: 'Kacyiru, Kigali',
      description: 'Leading digital transformation for local businesses.'
    }
  }
];

export const MOCK_JOBS: Job[] = [
  {
    id: 'j1',
    employerId: 'e1',
    companyName: 'Kigali Tech Hub',
    title: 'Junior Web Developer',
    type: 'Internship',
    location: 'Kigali',
    salary: 'RWF 150,000/mo',
    description: 'Help build modern web applications using React and Tailwind.',
    postedAt: '2023-10-25',
    tags: ['React', 'Frontend']
  },
  {
    id: 'j2',
    employerId: 'e1',
    companyName: 'Kigali Tech Hub',
    title: 'Marketing Intern',
    type: 'Internship',
    location: 'Remote',
    salary: 'RWF 100,000/mo',
    description: 'Social media management and content creation for our partners.',
    postedAt: '2023-10-24',
    tags: ['Marketing', 'Social Media']
  }
];
