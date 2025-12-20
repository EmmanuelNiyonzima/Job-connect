
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Briefcase, 
  Users, 
  ShieldCheck, 
  LayoutDashboard, 
  FileText, 
  PlusCircle, 
  CheckCircle2, 
  Menu, 
  X,
  ChevronRight,
  TrendingUp,
  MapPin,
  Clock,
  LogOut,
  Sparkles
} from 'lucide-react';
import { User, Job, UserRole, Application } from './types';
import { MOCK_USERS, MOCK_JOBS } from './constants';
import { GoogleGenAI } from '@google/genai';

// --- Global Context Mocking ---
const AppContext = React.createContext<{
  currentUser: User | null;
  setCurrentUser: (u: User | null) => void;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  jobs: Job[];
  setJobs: React.Dispatch<React.SetStateAction<Job[]>>;
  applications: Application[];
  setApplications: React.Dispatch<React.SetStateAction<Application[]>>;
  view: string;
  setView: (v: string) => void;
} | null>(null);

// --- Components ---

const Badge: React.FC<{ label: string; verified?: boolean }> = ({ label, verified }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
    verified ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
  }`}>
    {verified && <CheckCircle2 className="w-3 h-3 mr-1" />}
    {label}
  </span>
);

const Navbar: React.FC = () => {
  const context = React.useContext(AppContext);
  const [isOpen, setIsOpen] = useState(false);

  if (!context) return null;
  const { currentUser, setView, setCurrentUser } = context;

  const handleLogout = () => {
    setCurrentUser(null);
    setView('landing');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center cursor-pointer" onClick={() => setView('landing')}>
            <div className="flex-shrink-0 flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-blue-900 tracking-tight">JobConnect <span className="text-green-600">Rwanda</span></span>
            </div>
          </div>
          
          <div className="hidden sm:ml-6 sm:flex sm:items-center space-x-4">
            {currentUser ? (
              <>
                <button onClick={() => setView('dashboard')} className="text-gray-600 hover:text-blue-600 px-3 py-2 text-sm font-medium">Dashboard</button>
                {currentUser.role === 'admin' && (
                  <button onClick={() => setView('admin')} className="text-gray-600 hover:text-blue-600 px-3 py-2 text-sm font-medium">Verification Center</button>
                )}
                <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                  <div className="text-right">
                    <p className="text-xs font-semibold text-gray-900">{currentUser.name}</p>
                    <p className="text-[10px] text-gray-500 capitalize">{currentUser.role}</p>
                  </div>
                  <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-red-500">
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button onClick={() => setView('login')} className="text-gray-600 hover:text-blue-600 px-3 py-2 text-sm font-medium">Login</button>
                <button onClick={() => setView('signup')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition">Join Platform</button>
              </>
            )}
          </div>

          <div className="flex items-center sm:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-500 hover:text-gray-600">
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Menu */}
      {isOpen && (
        <div className="sm:hidden bg-white border-b border-gray-100 p-4 space-y-2">
          {currentUser ? (
             <>
                <button onClick={() => { setView('dashboard'); setIsOpen(false); }} className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700">Dashboard</button>
                <button onClick={() => { handleLogout(); setIsOpen(false); }} className="block w-full text-left px-3 py-2 text-base font-medium text-red-600">Logout</button>
             </>
          ) : (
            <>
              <button onClick={() => { setView('login'); setIsOpen(false); }} className="block w-full text-left px-3 py-2 text-base font-medium text-gray-700">Login</button>
              <button onClick={() => { setView('signup'); setIsOpen(false); }} className="block w-full text-left px-3 py-2 text-base font-medium text-blue-600">Join Platform</button>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

// --- Pages ---

const LandingPage: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { setView } = context;

  return (
    <div className="animate-in fade-in duration-500">
      {/* Hero Section */}
      <div className="relative bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="relative z-10 pb-8 bg-white sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32">
            <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
              <div className="sm:text-center lg:text-left">
                <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
                  <span className="block xl:inline">The Trusted Gateway to</span>{' '}
                  <span className="block text-blue-600 xl:inline">Rwandan Talent</span>
                </h1>
                <p className="mt-3 text-base text-gray-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                  Connecting Kigali's top university graduates with verified SME opportunities. We don't just share CVs; we provide verified talent pipelines.
                </p>
                <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start gap-4">
                  <div className="rounded-md shadow">
                    <button 
                      onClick={() => setView('signup')}
                      className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 md:py-4 md:text-lg md:px-10"
                    >
                      I am a Student
                    </button>
                  </div>
                  <div className="mt-3 sm:mt-0 sm:ml-3">
                    <button 
                      onClick={() => setView('signup')}
                      className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 md:py-4 md:text-lg md:px-10"
                    >
                      I am a Business
                    </button>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
        <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
          <img 
            className="h-56 w-full object-cover sm:h-72 md:h-96 lg:w-full lg:h-full" 
            src="https://picsum.photos/seed/kigali/800/600" 
            alt="Business professionals in Rwanda" 
          />
        </div>
      </div>

      {/* Partner Section */}
      <div className="bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-semibold uppercase text-gray-500 tracking-wide">
            In collaboration with
          </p>
          <div className="mt-6 grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-4 items-center justify-center opacity-70 grayscale">
            <div className="flex justify-center text-xl font-bold text-gray-400">IGA Rwanda</div>
            <div className="flex justify-center text-xl font-bold text-gray-400">UR</div>
            <div className="flex justify-center text-xl font-bold text-gray-400">RDB</div>
            <div className="flex justify-center text-xl font-bold text-gray-400">Kigali Tech</div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Why JobConnect?</h2>
            <p className="mt-4 text-gray-500">Built for the unique needs of the Rwandan job market.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { icon: ShieldCheck, title: "Verified Skills", desc: "No more fake CVs. Every student badge is manually verified by our team and IGA partners." },
              { icon: Users, title: "Curated Pipeline", desc: "SMEs get a shortlist of verified candidates based on specific degree and skill requirements." },
              { icon: TrendingUp, title: "Career Growth", desc: "Digital portfolios that grow with the student, from university projects to first full-time roles." }
            ].map((f, i) => (
              <div key={i} className="flex flex-col items-center text-center p-6 rounded-xl border border-gray-100 hover:border-blue-100 hover:bg-blue-50/30 transition-all">
                <f.icon className="w-12 h-12 text-blue-600 mb-4" />
                <h3 className="text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const StudentDashboard: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { currentUser, jobs, applications, setApplications } = context;

  const handleApply = (jobId: string) => {
    const newApp: Application = {
      id: Math.random().toString(36).substr(2, 9),
      jobId,
      studentId: currentUser?.uid || '',
      status: 'applied',
      appliedAt: new Date().toISOString()
    };
    setApplications([...applications, newApp]);
    alert("Application sent successfully!");
  };

  const isApplied = (jobId: string) => applications.some(a => a.jobId === jobId && a.studentId === currentUser?.uid);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Profile Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-col items-center">
              <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <Users className="w-12 h-12 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">{currentUser?.name}</h2>
              <div className="mt-1">
                {currentUser?.isVerified ? (
                  <Badge label="Verified Graduate" verified />
                ) : (
                  <Badge label="Verification Pending" />
                )}
              </div>
              <p className="mt-4 text-center text-gray-500 text-sm">{currentUser?.profile?.bio}</p>
            </div>
            
            <div className="mt-8 pt-8 border-t border-gray-100 space-y-4">
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Education</h3>
                <p className="text-sm font-semibold">{currentUser?.profile?.university}</p>
                <p className="text-xs text-gray-500">{currentUser?.profile?.degree}, {currentUser?.profile?.gradYear}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Verified Badges</h3>
                <div className="flex flex-wrap gap-2">
                  {currentUser?.profile?.skills.map(skill => (
                    <Badge key={skill} label={skill} />
                  ))}
                </div>
              </div>
              {currentUser?.profile?.videoIntroUrl && (
                <div className="bg-blue-50 p-3 rounded-lg flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <a href={currentUser.profile.videoIntroUrl} target="_blank" className="text-sm text-blue-700 font-medium">Watch Intro Video</a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Job Feed */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-bold text-gray-900">Recommended for You</h2>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="w-4 h-4" />
              Recent Postings
            </div>
          </div>

          <div className="space-y-4">
            {jobs.map(job => (
              <div key={job.id} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{job.title}</h3>
                    <p className="text-sm text-blue-600 font-medium mb-2">{job.companyName}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {job.location}
                      </div>
                      <div className="flex items-center gap-1">
                        <Briefcase className="w-3 h-3" />
                        {job.type}
                      </div>
                      <div className="text-green-600 font-semibold">{job.salary}</div>
                    </div>
                  </div>
                  <button 
                    disabled={isApplied(job.id)}
                    onClick={() => handleApply(job.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      isApplied(job.id) 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isApplied(job.id) ? 'Applied' : 'One-Click Apply'}
                  </button>
                </div>
                <p className="mt-4 text-sm text-gray-600 line-clamp-2">{job.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {job.tags.map(tag => (
                    <span key={tag} className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] uppercase font-bold">{tag}</span>
                  ))}
                </div>
              </div>
            ))}
            
            <button className="w-full py-4 text-gray-400 font-medium text-sm hover:text-blue-600 border-2 border-dashed border-gray-200 rounded-2xl transition">
              Load More Positions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SMEPortal: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { currentUser, users, setJobs, jobs, applications, setApplications } = context;
  const [showPostJob, setShowPostJob] = useState(false);
  const [filterVerified, setFilterVerified] = useState(true);

  const students = users.filter(u => u.role === 'student' && (!filterVerified || u.isVerified));

  const handleCreateJob = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newJob: Job = {
      id: Math.random().toString(36).substr(2, 9),
      employerId: currentUser?.uid || '',
      companyName: currentUser?.companyDetails?.companyName || 'Unknown SME',
      title: formData.get('title') as string,
      type: 'Internship',
      location: formData.get('location') as string,
      salary: formData.get('salary') as string,
      description: formData.get('description') as string,
      postedAt: new Date().toISOString(),
      tags: ['New']
    };
    setJobs([newJob, ...jobs]);
    setShowPostJob(false);
    alert("Job posted successfully!");
  };

  const handleShortlist = (appId: string) => {
    setApplications(apps => apps.map(a => a.id === appId ? { ...a, status: 'shortlisted' } : a));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">SME Dashboard</h1>
          <p className="text-gray-500">Welcome back, {currentUser?.companyDetails?.companyName}</p>
        </div>
        <button 
          onClick={() => setShowPostJob(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-700 shadow-sm transition"
        >
          <PlusCircle className="w-5 h-5" />
          Post a New Role
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Candidates Search / Filter */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Discover Verified Talent</h2>
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={filterVerified} 
                  onChange={(e) => setFilterVerified(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                Verified Only
              </label>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {students.map(student => (
                <div key={student.uid} className="p-4 rounded-xl border border-gray-100 hover:border-blue-100 bg-gray-50/50">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-gray-900">{student.name}</h3>
                    {student.isVerified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                  </div>
                  <p className="text-xs text-gray-500 mb-3">{student.profile?.degree} • {student.profile?.university}</p>
                  <div className="flex flex-wrap gap-1 mb-4">
                    {student.profile?.skills.slice(0, 3).map(s => (
                      <span key={s} className="text-[10px] bg-white border border-gray-200 px-1.5 py-0.5 rounded">{s}</span>
                    ))}
                  </div>
                  <button className="w-full py-2 text-xs font-bold text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50">
                    View Full Portfolio
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Applications Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Active Applications</h2>
            <div className="space-y-4">
              {applications.filter(a => jobs.find(j => j.id === a.jobId)?.employerId === currentUser?.uid).length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No applications received yet.</p>
              ) : (
                applications
                  .filter(a => jobs.find(j => j.id === a.jobId)?.employerId === currentUser?.uid)
                  .map(app => {
                    const student = users.find(u => u.uid === app.studentId);
                    const job = jobs.find(j => j.id === app.jobId);
                    return (
                      <div key={app.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <div className="flex justify-between items-start mb-1">
                          <p className="text-sm font-bold">{student?.name}</p>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                            app.status === 'shortlisted' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {app.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500 mb-2">Applied for: {job?.title}</p>
                        {app.status === 'applied' && (
                          <button 
                            onClick={() => handleShortlist(app.id)}
                            className="w-full py-1.5 bg-blue-600 text-white text-[10px] font-bold rounded hover:bg-blue-700"
                          >
                            Shortlist for Interview
                          </button>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal for Job Posting */}
      {showPostJob && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold">New Internship Opportunity</h3>
              <button onClick={() => setShowPostJob(false)} className="text-gray-400 hover:text-gray-600"><X /></button>
            </div>
            <form onSubmit={handleCreateJob} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Role Title</label>
                <input required name="title" placeholder="e.g. Accounting Intern" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Location</label>
                <input required name="location" placeholder="e.g. Kigali, Nyarugenge" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Monthly Stipend (RWF)</label>
                <input required name="salary" placeholder="e.g. 100,000" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Role Description</label>
                <textarea required name="description" rows={3} placeholder="Key responsibilities..." className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
              </div>
              <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition">
                Publish Opportunity
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminPortal: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { users, setUsers } = context;

  const toggleVerify = (uid: string) => {
    setUsers(prev => prev.map(u => u.uid === uid ? { ...u, isVerified: !u.isVerified } : u));
  };

  const students = users.filter(u => u.role === 'student');

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="mb-8 flex items-center gap-3">
        <ShieldCheck className="w-10 h-10 text-green-600" />
        <div>
          <h1 className="text-3xl font-bold">Verification Center</h1>
          <p className="text-gray-500">Concierge review for new platform members</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Candidate</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Education</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {students.map(s => (
              <tr key={s.uid} className="hover:bg-gray-50/50 transition">
                <td className="px-6 py-4">
                  <p className="font-bold text-sm">{s.name}</p>
                  <p className="text-xs text-gray-400">{s.email}</p>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {s.profile?.university}
                </td>
                <td className="px-6 py-4">
                  <Badge label={s.isVerified ? "Verified" : "Pending"} verified={s.isVerified} />
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => toggleVerify(s.uid)}
                    className={`text-xs font-bold px-4 py-1.5 rounded-lg border transition ${
                      s.isVerified 
                        ? 'border-red-200 text-red-600 hover:bg-red-50' 
                        : 'border-green-200 text-green-600 hover:bg-green-50'
                    }`}
                  >
                    {s.isVerified ? 'Revoke Verification' : 'Verify Talent'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const AuthPage: React.FC<{ type: 'login' | 'signup' }> = ({ type }) => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { setView, setCurrentUser, users } = context;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const role = formData.get('role') as UserRole || 'student';

    // Mock login logic: find user or create new
    let user = users.find(u => u.email === email);
    if (!user) {
      user = {
        uid: Math.random().toString(36).substr(2, 9),
        role,
        name: email.split('@')[0],
        email,
        isVerified: false,
        profile: role === 'student' ? {
          university: 'University of Rwanda',
          degree: 'Management',
          skills: ['Communication', 'Kinyarwanda'],
          bio: 'I am a new user on this platform.',
          gradYear: 2024
        } : undefined,
        companyDetails: role === 'sme' ? {
          companyName: 'New Enterprise Ltd',
          sector: 'Retail',
          location: 'Kigali',
          description: 'A growing Rwandan business.'
        } : undefined
      };
    }
    
    setCurrentUser(user);
    setView('dashboard');
  };

  return (
    <div className="max-w-md mx-auto py-16 px-4">
      <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-blue-100 rounded-2xl text-blue-600 mb-4">
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{type === 'login' ? 'Welcome Back' : 'Join JobConnect'}</h2>
          <p className="text-gray-500 mt-2">Connecting verified Rwandan talent with top SMEs.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
            <input required name="email" type="email" placeholder="email@domain.rw" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          
          {type === 'signup' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">I am joining as a:</label>
              <div className="grid grid-cols-2 gap-4">
                <label className="relative border rounded-xl p-4 flex flex-col items-center cursor-pointer hover:bg-blue-50/50 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                  <input type="radio" name="role" value="student" className="hidden" defaultChecked />
                  <Users className="w-6 h-6 mb-1 text-gray-400 group-checked:text-blue-600" />
                  <span className="text-xs font-bold">Student</span>
                </label>
                <label className="relative border rounded-xl p-4 flex flex-col items-center cursor-pointer hover:bg-blue-50/50 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                  <input type="radio" name="role" value="sme" className="hidden" />
                  <Briefcase className="w-6 h-6 mb-1 text-gray-400" />
                  <span className="text-xs font-bold">Business</span>
                </label>
              </div>
            </div>
          )}

          <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition">
            {type === 'login' ? 'Sign In' : 'Create My Account'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-gray-500">
          {type === 'login' ? "Don't have an account?" : "Already have an account?"}{' '}
          <button onClick={() => setView(type === 'login' ? 'signup' : 'login')} className="text-blue-600 font-bold hover:underline">
            {type === 'login' ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  );
};

// --- Main App Logic ---

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [jobs, setJobs] = useState<Job[]>(MOCK_JOBS);
  const [applications, setApplications] = useState<Application[]>([]);
  const [view, setView] = useState<string>('landing');

  const contextValue = useMemo(() => ({
    currentUser,
    setCurrentUser,
    users,
    setUsers,
    jobs,
    setJobs,
    applications,
    setApplications,
    view,
    setView
  }), [currentUser, users, jobs, applications, view]);

  const renderView = () => {
    if (view === 'login') return <AuthPage type="login" />;
    if (view === 'signup') return <AuthPage type="signup" />;
    if (view === 'landing') return <LandingPage />;
    if (view === 'admin') return <AdminPortal />;
    
    // Auth-protected views
    if (!currentUser) return <AuthPage type="login" />;
    
    if (view === 'dashboard' || view === 'profile') {
      if (currentUser.role === 'student') return <StudentDashboard />;
      if (currentUser.role === 'sme') return <SMEPortal />;
      if (currentUser.role === 'admin') return <AdminPortal />;
    }
    
    return <LandingPage />;
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-grow">
          {renderView()}
        </main>
        
        <footer className="bg-white border-t border-gray-200 py-8">
          <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-sm text-gray-500 gap-4">
            <p>© 2023 JobConnect Rwanda. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-blue-600">Privacy Policy</a>
              <a href="#" className="hover:text-blue-600">Terms of Service</a>
              <a href="#" className="hover:text-blue-600">Support</a>
            </div>
            <p className="font-bold text-blue-900">Partner of <span className="text-green-600">IGA Rwanda</span></p>
          </div>
        </footer>
      </div>
    </AppContext.Provider>
  );
}
