
import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Sparkles,
  MessageSquare,
  Send,
  Loader2,
  GraduationCap,
  Award,
  Zap,
  Camera,
  Video,
  Info,
  Lock,
  Search,
  BrainCircuit,
  Target,
  Volume2,
  Mic,
  Play,
  Settings,
  Shield
} from 'lucide-react';
import { User, Job, UserRole, Application, StudentProfile, CompanyDetails, InterviewRecording } from './types';
import { MOCK_USERS, MOCK_JOBS } from './constants';
import { GoogleGenAI, Type, Modality } from '@google/genai';

// --- Helpers for TTS Audio ---
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Global Context ---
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

// --- UI Components ---

const Badge: React.FC<{ label: string; verified?: boolean; variant?: 'blue' | 'green' | 'amber' | 'purple' | 'red' }> = ({ label, verified, variant = 'blue' }) => {
  const styles = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    amber: 'bg-amber-100 text-amber-800',
    purple: 'bg-purple-100 text-purple-800',
    red: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant]}`}>
      {verified && <CheckCircle2 className="w-3 h-3 mr-1" />}
      {label}
    </span>
  );
};

// --- Student Assessment with Audio & Timer ---

const StudentAssessment: React.FC = () => {
  const context = React.useContext(AppContext);
  const [step, setStep] = useState<'major' | 'camera' | 'interview' | 'results'>('major');
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState('');
  const [timer, setTimer] = useState(60);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [recordings, setRecordings] = useState<InterviewRecording[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  // Fix: Replaced NodeJS.Timeout with number for standard browser environment compatibility
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  if (!context || !context.currentUser) return null;
  const { currentUser, setCurrentUser, setUsers } = context;

  useEffect(() => {
    if (step === 'camera' || step === 'interview') {
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(err => {
          console.error("Access denied", err);
          alert("Camera and Mic access required.");
        });
    }
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step]);

  const speakQuestion = async (text: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start();
        return new Promise(resolve => {
          source.onended = resolve;
        });
      }
    } catch (e) {
      console.error("TTS failed", e);
    }
  };

  const startInterview = async () => {
    setStep('interview');
    await nextQuestion(0);
  };

  const nextQuestion = async (index: number) => {
    if (index >= 5) {
      finalizeInterview();
      return;
    }
    
    setLoading(true);
    setTimer(60);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = index < 3 
        ? `Generate 1 technical question for a student in ${currentUser.profile?.major}. No more than 15 words.`
        : `Generate 1 behavioral career question. No more than 15 words.`;
      
      const response = await ai.models.generateContent({ 
        model: 'gemini-3-flash-preview', 
        contents: prompt 
      });
      const qText = response.text || "Tell us about your background.";
      setQuestion(qText);
      setLoading(false);

      // Speak then start timer
      await speakQuestion(qText);
      
      // Fix: Used window.setInterval and cast it to number to avoid NodeJS.Timeout mismatch
      timerRef.current = window.setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            handleNextManual();
            return 60;
          }
          return prev - 1;
        });
      }, 1000) as unknown as number;

    } catch (e) {
      setQuestion("Please describe your academic achievements.");
      setLoading(false);
    }
  };

  const handleNextManual = () => {
    const newRecord: InterviewRecording = {
      question,
      timestamp: new Date().toISOString(),
      videoUrl: "MOCK_VIDEO_URL" // In real app, we'd save the MediaRecorder blob
    };
    const updatedRecordings = [...recordings, newRecord];
    setRecordings(updatedRecordings);
    
    const nextIdx = currentQuestionIndex + 1;
    setCurrentQuestionIndex(nextIdx);
    nextQuestion(nextIdx);
  };

  const finalizeInterview = async () => {
    setStep('results');
    setLoading(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Grade this candidate based on their major: ${currentUser.profile?.major}. 
      They completed 5 video questions. Simulate a review.
      Return JSON: { grade: "A-F", score: 0-100, feedback: "text" }`;
      
      const response = await ai.models.generateContent({ 
        model: 'gemini-3-flash-preview', 
        contents: prompt,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              grade: { type: Type.STRING },
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING }
            }
          }
        }
      });

      const result = JSON.parse(response.text || "{}");
      const finalUser: User = {
        ...currentUser,
        isVerified: false, // Wait for admin
        profile: {
          ...currentUser.profile!,
          aiGrade: result.grade || 'B',
          interviewScore: result.score || 70,
          interviewFeedback: result.feedback || "Pending human review.",
          isOnboarded: true,
          status: 'pending_verification',
          recordings
        }
      };
      setCurrentUser(finalUser);
      setUsers(prev => prev.map(u => u.uid === finalUser.uid ? finalUser : u));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-12 px-4 h-full">
      {step === 'major' && (
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 max-w-xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Profile Details</h2>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setCurrentUser({
              ...currentUser,
              profile: {
                ...currentUser.profile!,
                university: fd.get('university') as string,
                major: fd.get('major') as string,
                gpa: fd.get('gpa') as string,
              }
            });
            setStep('camera');
          }} className="space-y-4">
            <input required name="university" placeholder="University Name" className="w-full p-4 bg-gray-50 rounded-xl" />
            <input required name="major" placeholder="Major (e.g. Computer Science)" className="w-full p-4 bg-gray-50 rounded-xl" />
            <input required name="gpa" placeholder="Current GPA" className="w-full p-4 bg-gray-50 rounded-xl" />
            <button className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl">Start Verification</button>
          </form>
        </div>
      )}

      {step === 'camera' && (
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 text-center max-w-2xl mx-auto">
           <video ref={videoRef} autoPlay playsInline muted className="w-full aspect-video bg-black rounded-2xl mb-8 object-cover" />
           <h2 className="text-2xl font-bold mb-2">Voice & Video Check</h2>
           <p className="text-gray-500 mb-8">AI will speak the questions. You have 1 minute to answer each by speaking to the camera.</p>
           <button onClick={startInterview} className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl">I'm Ready</button>
        </div>
      )}

      {step === 'interview' && (
        <div className="relative h-[80vh] w-full bg-black rounded-[40px] overflow-hidden shadow-2xl border-8 border-gray-900">
           <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover opacity-60" />
           
           <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40 p-12 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                 <div className="flex items-center gap-4">
                    <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.8)]" />
                    <span className="text-white font-black tracking-widest text-xs uppercase">Live Verification: {currentQuestionIndex + 1}/5</span>
                 </div>
                 <div className={`text-4xl font-black ${timer < 10 ? 'text-red-500' : 'text-white'}`}>
                    00:{timer < 10 ? `0${timer}` : timer}
                 </div>
              </div>

              <div className="max-w-3xl">
                 {loading ? (
                    <div className="flex items-center gap-3 text-blue-400 font-bold">
                       <Loader2 className="animate-spin" /> Tailoring next challenge...
                    </div>
                 ) : (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
                       <div className="flex items-center gap-2 text-blue-400">
                          <Volume2 className="w-6 h-6" />
                          <span className="text-xs font-black uppercase tracking-widest">AI is speaking...</span>
                       </div>
                       <h2 className="text-4xl md:text-5xl font-black text-white leading-tight drop-shadow-lg">
                          {question}
                       </h2>
                    </div>
                 )}
              </div>

              <div className="flex justify-between items-center">
                 <div className="flex items-center gap-3 text-white/60">
                    <Mic className="w-5 h-5" />
                    <span className="text-sm font-medium">Recording audio & visual cues...</span>
                 </div>
                 <button 
                  onClick={handleNextManual}
                  disabled={loading}
                  className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-8 py-3 rounded-full font-bold transition flex items-center gap-2"
                 >
                    Next Question <ChevronRight className="w-4 h-4" />
                 </button>
              </div>
           </div>
        </div>
      )}

      {step === 'results' && (
        <div className="bg-white p-12 rounded-[40px] shadow-2xl text-center max-w-2xl mx-auto">
           <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="w-10 h-10" />
           </div>
           <h2 className="text-3xl font-black mb-2">Assessment Completed</h2>
           <p className="text-gray-500 mb-8">AI has provided an initial grade of <span className="text-blue-600 font-bold">{currentUser.profile?.aiGrade}</span>. Your interview is now queued for human verification by an Admin.</p>
           <button onClick={() => context.setView('dashboard')} className="w-full py-4 bg-gray-900 text-white font-bold rounded-2xl">Return to Portal</button>
        </div>
      )}
    </div>
  );
};

// --- Admin Dashboard ---

const AdminDashboard: React.FC = () => {
  const context = React.useContext(AppContext);
  const [reviewingUser, setReviewingUser] = useState<User | null>(null);

  if (!context) return null;
  const { users, setUsers } = context;

  const pendingUsers = users.filter(u => u.role === 'student' && u.profile?.status === 'pending_verification');

  const handleVerify = (status: 'verified' | 'rejected') => {
    if (!reviewingUser) return;
    const updatedUser = {
      ...reviewingUser,
      isVerified: status === 'verified',
      profile: { ...reviewingUser.profile!, status }
    };
    setUsers(prev => prev.map(u => u.uid === reviewingUser.uid ? updatedUser : u));
    setReviewingUser(null);
  };

  return (
    <div className="max-w-6xl mx-auto py-12 px-4">
      <div className="flex items-center gap-4 mb-10">
         <div className="bg-slate-900 p-3 rounded-2xl">
            <Shield className="text-white w-8 h-8" />
         </div>
         <div>
            <h1 className="text-3xl font-black text-gray-900">Admin Command Center</h1>
            <p className="text-gray-500 font-medium">Review and verify the Rwanda talent pipeline</p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
             <h2 className="text-lg font-black mb-4 flex items-center justify-between">
                Pending Reviews
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{pendingUsers.length}</span>
             </h2>
             <div className="space-y-3">
                {pendingUsers.length === 0 ? (
                  <p className="text-gray-400 text-sm italic">Queue clear.</p>
                ) : (
                  pendingUsers.map(u => (
                    <button 
                      key={u.uid}
                      onClick={() => setReviewingUser(u)}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl transition border-2 ${reviewingUser?.uid === u.uid ? 'border-blue-600 bg-blue-50' : 'border-transparent bg-gray-50 hover:bg-white hover:border-gray-200'}`}
                    >
                       <div className="text-left">
                          <p className="font-bold text-sm">{u.name}</p>
                          <p className="text-[10px] text-gray-500 uppercase">{u.profile?.major}</p>
                       </div>
                       <Badge label={u.profile?.aiGrade || ''} variant="blue" />
                    </button>
                  ))
                )}
             </div>
          </div>
        </div>

        <div className="lg:col-span-2">
           {reviewingUser ? (
             <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 animate-in fade-in slide-in-from-right-4">
                <div className="flex justify-between items-start mb-8">
                   <div>
                      <h2 className="text-2xl font-black">{reviewingUser.name}</h2>
                      <p className="text-gray-500">{reviewingUser.profile?.university} • {reviewingUser.profile?.major}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-xs font-bold text-gray-400 uppercase">AI Grade</p>
                      <p className="text-3xl font-black text-blue-600">{reviewingUser.profile?.aiGrade}</p>
                   </div>
                </div>

                <div className="bg-black aspect-video rounded-3xl mb-8 flex items-center justify-center text-white/40 flex-col gap-4 group cursor-pointer relative overflow-hidden">
                   <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-6">
                      <p className="text-white font-bold text-sm">Verification Tape #1: Academic Core</p>
                   </div>
                   <Play className="w-16 h-16 group-hover:scale-110 transition" />
                   <span className="font-bold uppercase tracking-widest text-xs">Simulated Playback</span>
                </div>

                <div className="space-y-6 mb-10">
                   <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
                      <p className="text-xs font-bold text-blue-600 uppercase mb-2">AI Diagnostic Summary</p>
                      <p className="text-blue-900 text-sm leading-relaxed italic">"{reviewingUser.profile?.interviewFeedback}"</p>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-gray-50 rounded-xl">
                         <p className="text-[10px] font-bold text-gray-400 uppercase">Fluency Score</p>
                         <p className="text-lg font-black">{reviewingUser.profile?.interviewScore}%</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-xl">
                         <p className="text-[10px] font-bold text-gray-400 uppercase">Recorded On</p>
                         <p className="text-lg font-black">Today</p>
                      </div>
                   </div>
                </div>

                <div className="flex gap-4">
                   <button onClick={() => handleVerify('rejected')} className="flex-1 py-4 bg-red-50 text-red-600 font-bold rounded-2xl hover:bg-red-100 transition">Decline Profile</button>
                   <button onClick={() => handleVerify('verified')} className="flex-1 py-4 bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition">Approve for SME Match</button>
                </div>
             </div>
           ) : (
             <div className="bg-white rounded-3xl border-2 border-dashed border-gray-200 h-full flex flex-col items-center justify-center p-20 text-center">
                <ShieldCheck className="w-16 h-16 text-gray-300 mb-4" />
                <h3 className="text-xl font-bold text-gray-400">Select a Candidate</h3>
                <p className="text-gray-400 text-sm">Pick a profile from the left to start the manual verification audit.</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

// --- Other Components ---

const Navbar: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { currentUser, setView, setCurrentUser } = context;

  const handleLogout = () => {
    setCurrentUser(null);
    setView('landing');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('landing')}>
          <div className="bg-blue-600 p-1.5 rounded-lg text-white">
            <Briefcase className="w-6 h-6" />
          </div>
          <span className="text-xl font-black text-blue-900">JobConnect <span className="text-green-600">Rwanda</span></span>
        </div>
        
        <div className="flex items-center gap-4">
          {currentUser ? (
            <>
              <div className="hidden sm:block text-right">
                <p className="text-xs font-bold text-gray-900">{currentUser.name}</p>
                <p className="text-[10px] text-gray-500 uppercase">{currentUser.role}</p>
              </div>
              <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-red-600"><LogOut className="w-5 h-5" /></button>
            </>
          ) : (
            <>
              <button onClick={() => setView('login')} className="text-sm font-bold text-gray-600">Login</button>
              <button onClick={() => setView('signup')} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold">Join</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

const LandingPage: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  return (
    <div className="bg-white">
      <div className="max-w-4xl mx-auto py-32 text-center px-4">
        <Badge label="National Verified Pipeline" variant="blue" />
        <h1 className="text-6xl font-black tracking-tight text-gray-900 mt-6 mb-8">
          The Future of Rwanda's <span className="text-blue-600">Talent Economy.</span>
        </h1>
        <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">Connecting top university graduates with growing SMEs through AI-assisted verification and rigorous human audit.</p>
        <div className="flex justify-center gap-4">
          <button onClick={() => context.setView('signup')} className="bg-blue-600 text-white px-10 py-5 rounded-2xl font-black shadow-2xl hover:bg-blue-700 transition transform hover:-translate-y-1">Start Verification</button>
          <button onClick={() => context.setView('login')} className="bg-gray-100 text-gray-900 px-10 py-5 rounded-2xl font-black hover:bg-gray-200 transition">SME Portal</button>
        </div>
      </div>
    </div>
  );
};

const AuthPage: React.FC<{ type: 'login' | 'signup' }> = ({ type }) => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { setView, setCurrentUser, users, setUsers } = context;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = fd.get('email') as string;
    const role = fd.get('role') as UserRole || 'student';
    
    let user = users.find(u => u.email === email);
    if (!user) {
      user = {
        uid: Math.random().toString(36).substr(2, 9),
        role,
        name: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
        email,
        isVerified: false,
        profile: role === 'student' ? { university: '', degree: '', major: '', gpa: '', skills: [], bio: '', gradYear: 2024, isOnboarded: false, status: 'pending_verification' } : undefined,
        companyDetails: role === 'sme' ? { companyName: 'New SME', sector: 'Tech', location: 'Kigali', description: '' } : undefined
      };
      setUsers([...users, user]);
    }
    setCurrentUser(user);
    setView('dashboard');
  };

  return (
    <div className="max-w-md mx-auto py-24 px-4">
      <div className="bg-white p-10 rounded-3xl border border-gray-200 shadow-xl">
        <h2 className="text-3xl font-black mb-6">{type === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <input required name="email" type="email" placeholder="Work/Academic Email" className="w-full p-4 bg-gray-50 rounded-xl" />
          {type === 'signup' && (
            <select name="role" className="w-full p-4 bg-gray-50 rounded-xl">
              <option value="student">Graduate</option>
              <option value="sme">Business Employer</option>
              <option value="admin">System Auditor (Admin)</option>
            </select>
          )}
          <button className="w-full py-4 bg-blue-600 text-white font-bold rounded-xl shadow-lg">Continue</button>
        </form>
        <button onClick={() => setView(type === 'login' ? 'signup' : 'login')} className="mt-6 w-full text-blue-600 font-bold text-sm">
          {type === 'login' ? 'New here? Join the pipeline' : 'Already registered? Log in'}
        </button>
      </div>
    </div>
  );
};

// --- Portals ---

const StudentDashboard: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context || !context.currentUser) return null;
  const { currentUser, jobs, applications, setApplications } = context;

  if (!currentUser.profile?.isOnboarded) return <StudentAssessment />;

  return (
    <div className="max-w-6xl mx-auto py-12 px-4">
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
             <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
                <div className="flex flex-col items-center">
                   <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-4 border-4 border-white shadow-lg text-3xl font-black text-blue-600">
                      {currentUser.profile?.aiGrade}
                   </div>
                   <h2 className="text-xl font-black">{currentUser.name}</h2>
                   <div className="mt-2">
                      <Badge 
                        label={currentUser.profile?.status?.replace('_', ' ') || ''} 
                        variant={currentUser.profile?.status === 'verified' ? 'green' : currentUser.profile?.status === 'rejected' ? 'red' : 'amber'} 
                      />
                   </div>
                </div>
                <div className="mt-8 pt-8 border-t border-gray-100 space-y-4">
                   <div className="flex justify-between text-xs font-bold uppercase text-gray-400">
                      <span>Interview Depth</span>
                      <span className="text-gray-900">{currentUser.profile?.interviewScore}%</span>
                   </div>
                   <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 transition-all duration-1000" style={{ width: `${currentUser.profile?.interviewScore}%` }} />
                   </div>
                </div>
             </div>
          </div>
          <div className="lg:col-span-2 space-y-6">
             <h2 className="text-2xl font-black">Verified SME Opportunities</h2>
             {jobs.map(job => (
                <div key={job.id} className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex justify-between items-center group hover:border-blue-300 transition">
                   <div>
                      <h3 className="text-lg font-bold group-hover:text-blue-600 transition">{job.title}</h3>
                      <p className="text-sm text-gray-500">{job.companyName} • {job.location}</p>
                   </div>
                   <button className="bg-gray-900 text-white px-6 py-2 rounded-xl text-sm font-bold">Apply</button>
                </div>
             ))}
          </div>
       </div>
    </div>
  );
};

const SMEPortal: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context || !context.currentUser) return null;
  const { currentUser, users } = context;

  const verifiedStudents = users.filter(u => u.role === 'student' && u.profile?.status === 'verified');

  return (
    <div className="max-w-6xl mx-auto py-12 px-4">
       <div className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-black">Employer Dashboard</h1>
          <button className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold">Post New Role</button>
       </div>
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
             <h2 className="text-xl font-black">Verified Talent Pool ({verifiedStudents.length})</h2>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {verifiedStudents.map(s => (
                   <div key={s.uid} className="bg-white p-6 rounded-3xl border border-gray-200 hover:shadow-lg transition">
                      <div className="flex items-center gap-4 mb-4">
                         <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center font-black text-blue-600">{s.profile?.aiGrade}</div>
                         <div>
                            <p className="font-bold">{s.name}</p>
                            <p className="text-[10px] text-gray-400 uppercase">{s.profile?.major}</p>
                         </div>
                      </div>
                      <button className="w-full py-2 bg-gray-50 text-gray-600 text-xs font-bold rounded-xl hover:bg-blue-600 hover:text-white transition">Full Portfolio</button>
                   </div>
                ))}
             </div>
          </div>
       </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [jobs, setJobs] = useState<Job[]>(MOCK_JOBS);
  const [applications, setApplications] = useState<Application[]>([]);
  const [view, setView] = useState<string>('landing');

  const contextValue = useMemo(() => ({
    currentUser, setCurrentUser, users, setUsers, jobs, setJobs, applications, setApplications, view, setView
  }), [currentUser, users, jobs, applications, view]);

  const renderContent = () => {
    if (view === 'login') return <AuthPage type="login" />;
    if (view === 'signup') return <AuthPage type="signup" />;
    if (view === 'landing') return <LandingPage />;
    if (!currentUser) return <AuthPage type="login" />;
    
    if (currentUser.role === 'admin') return <AdminDashboard />;
    if (currentUser.role === 'student') return <StudentDashboard />;
    if (currentUser.role === 'sme') return <SMEPortal />;
    return <LandingPage />;
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className="min-h-screen bg-gray-50 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
        <Navbar />
        <main className="flex-grow">
          {renderContent()}
        </main>
        <footer className="bg-white border-t border-gray-200 py-12 px-4 text-center">
           <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">JobConnect Rwanda • Verified Pipeline</p>
        </footer>
      </div>
    </AppContext.Provider>
  );
}
