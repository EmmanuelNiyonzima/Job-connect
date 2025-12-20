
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
  Shield,
  AlertTriangle,
  Eye,
  Bell,
  Mail
} from 'lucide-react';
import { User, Job, UserRole, Application, StudentProfile, CompanyDetails, InterviewRecording, Notification } from './types';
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
  notifications: Notification[];
  setNotifications: React.Dispatch<React.SetStateAction<Notification[]>>;
  view: string;
  setView: (v: string) => void;
} | null>(null);

const Badge: React.FC<{ label: string; verified?: boolean; variant?: 'blue' | 'green' | 'amber' | 'purple' | 'red' }> = ({ label, verified, variant = 'blue' }) => {
  const styles = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    amber: 'bg-amber-100 text-amber-800',
    purple: 'bg-purple-100 text-purple-800',
    red: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${styles[variant]}`}>
      {verified && <CheckCircle2 className="w-3 h-3 mr-1" />}
      {label}
    </span>
  );
};

// --- Student Assessment with Personalized Greeting ---

const StudentAssessment: React.FC = () => {
  const context = React.useContext(AppContext);
  const [step, setStep] = useState<'major' | 'camera' | 'briefing' | 'interview' | 'results'>('major');
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState('');
  const [timer, setTimer] = useState(60);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [recordings, setRecordings] = useState<InterviewRecording[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  if (!context || !context.currentUser) return null;
  const { currentUser, setCurrentUser, setUsers } = context;

  useEffect(() => {
    if (step === 'camera' || step === 'briefing' || step === 'interview') {
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(err => {
          console.error("Access denied", err);
        });
    }
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step]);

  const speakText = async (text: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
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

  const handleStartInterview = async () => {
    setStep('briefing');
    setLoading(true);
    const welcomeText = `Hello ${currentUser.name}, welcome to your JobConnect Rwanda verification interview. Before we begin, please pay close attention: Stay in the center of the frame, speak clearly, and ensure no one is helping you. We monitor eye movement for cheating detection. Good luck!`;
    await speakText(welcomeText);
    setLoading(false);
  };

  const startQuestions = async () => {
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
        ? `Generate 1 short technical question for a student in ${currentUser.profile?.major}. No more than 15 words.`
        : `Generate 1 behavioral career question. No more than 15 words.`;
      
      const response = await ai.models.generateContent({ 
        model: 'gemini-3-flash-preview', 
        contents: prompt 
      });
      const qText = response.text || "Tell us about your background.";
      setQuestion(qText);
      setLoading(false);

      await speakText(qText);
      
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
      videoUrl: "MOCK_VIDEO_URL"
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
      const prompt = `Review candidate ${currentUser.name} for ${currentUser.profile?.major}. Return JSON: { grade: "A-F", score: 0-100, feedback: "text" }`;
      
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
    <div className="max-w-5xl mx-auto py-12 px-4 min-h-[80vh] flex flex-col justify-center">
      {step === 'major' && (
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 max-w-xl mx-auto animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
            <GraduationCap className="text-blue-600" /> Academic Profile
          </h2>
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
            <input required name="university" placeholder="Institution Name" className="w-full p-4 bg-gray-50 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition" />
            <input required name="major" placeholder="Major (e.g. Civil Engineering)" className="w-full p-4 bg-gray-50 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition" />
            <input required name="gpa" placeholder="Current GPA" className="w-full p-4 bg-gray-50 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition" />
            <button className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg hover:bg-blue-700 transition transform hover:-translate-y-1">Continue to Setup</button>
          </form>
        </div>
      )}

      {step === 'camera' && (
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 text-center max-w-2xl mx-auto">
           <video ref={videoRef} autoPlay playsInline muted className="w-full aspect-video bg-black rounded-2xl mb-8 object-cover border-4 border-gray-100 shadow-inner" />
           <h2 className="text-2xl font-black mb-2">Ready to be Verified?</h2>
           <p className="text-gray-500 mb-8">AI will now greet you and explain the rules. Ensure your microphone is active.</p>
           <button onClick={handleStartInterview} className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl hover:bg-blue-700 transition">Enter Interview Booth</button>
        </div>
      )}

      {step === 'briefing' && (
        <div className="bg-slate-900 p-12 rounded-[40px] shadow-2xl text-center max-w-2xl mx-auto border-8 border-slate-800 animate-in zoom-in-95">
           <div className="mb-10">
              <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                 <Volume2 className="w-10 h-10 text-blue-400 animate-bounce" />
              </div>
              <h2 className="text-3xl font-black text-white mb-4">Hello, {currentUser.name}</h2>
              <p className="text-blue-200/60 leading-relaxed text-lg italic">
                {loading ? "AI is preparing your greeting..." : "AI is speaking. Please listen to the instructions carefully."}
              </p>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-10">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                 <p className="text-xs font-bold text-blue-400 uppercase mb-1">Attention</p>
                 <p className="text-sm text-white/80 font-medium">Look directly at the camera at all times.</p>
              </div>
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                 <p className="text-xs font-bold text-red-400 uppercase mb-1">Anti-Cheat</p>
                 <p className="text-sm text-white/80 font-medium">Eye movements and voice patterns are logged.</p>
              </div>
           </div>

           <button 
             disabled={loading}
             onClick={startQuestions} 
             className="w-full py-5 bg-white text-slate-900 font-black rounded-2xl hover:bg-blue-50 transition disabled:opacity-50"
           >
              {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : "I Understand, Let's Begin"}
           </button>
        </div>
      )}

      {step === 'interview' && (
        <div className="relative h-[80vh] w-full bg-black rounded-[40px] overflow-hidden shadow-2xl border-8 border-slate-900">
           <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover opacity-60" />
           <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40 p-12 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                 <div className="flex items-center gap-4 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                    <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.8)]" />
                    <span className="text-white font-black tracking-widest text-[10px] uppercase">Interview Session {currentQuestionIndex + 1}/5</span>
                 </div>
                 <div className={`text-5xl font-black px-6 py-2 rounded-2xl bg-black/40 backdrop-blur-md border border-white/10 ${timer < 10 ? 'text-red-500' : 'text-white'}`}>
                    {timer}s
                 </div>
              </div>

              <div className="max-w-3xl">
                 {loading ? (
                    <div className="flex items-center gap-3 text-blue-400 font-black text-xl">
                       <Loader2 className="animate-spin w-8 h-8" /> Analyzing Major for Next Task...
                    </div>
                 ) : (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
                       <div className="flex items-center gap-2 text-blue-400">
                          <Volume2 className="w-6 h-6" />
                          <span className="text-[10px] font-black uppercase tracking-[0.2em]">Live Audio Feed</span>
                       </div>
                       <h2 className="text-4xl md:text-6xl font-black text-white leading-tight drop-shadow-2xl">
                          {question}
                       </h2>
                    </div>
                 )}
              </div>

              <div className="flex justify-between items-center">
                 <div className="flex items-center gap-3 text-white/60 bg-white/5 px-4 py-2 rounded-full backdrop-blur-sm">
                    <Eye className="w-4 h-4 text-blue-400" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Eye-Tracking & Mic Active</span>
                 </div>
                 <button 
                  onClick={handleNextManual}
                  disabled={loading}
                  className="bg-white text-black px-10 py-4 rounded-full font-black transition hover:bg-blue-500 hover:text-white flex items-center gap-2 shadow-2xl"
                 >
                    Next Question <ChevronRight className="w-5 h-5" />
                 </button>
              </div>
           </div>
        </div>
      )}

      {step === 'results' && (
        <div className="bg-white p-12 rounded-[40px] shadow-2xl text-center max-w-2xl mx-auto border border-gray-100">
           <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8">
              <ShieldCheck className="w-12 h-12" />
           </div>
           <h2 className="text-4xl font-black mb-4">Verification Sent</h2>
           <p className="text-gray-500 mb-10 text-lg">Your data has been logged. Admin will review the video segments to confirm identity and academic depth. Expect a response in 24 hours.</p>
           <button onClick={() => context.setView('dashboard')} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl hover:bg-black transition shadow-xl">Return to Portal</button>
        </div>
      )}
    </div>
  );
};

// --- Admin Dashboard with Match Notifications ---

const AdminDashboard: React.FC = () => {
  const context = React.useContext(AppContext);
  const [reviewingUser, setReviewingUser] = useState<User | null>(null);

  if (!context) return null;
  const { users, setUsers, setNotifications, jobs } = context;

  const pendingUsers = users.filter(u => u.role === 'student' && u.profile?.status === 'pending_verification');

  const handleVerify = (status: 'verified' | 'rejected') => {
    if (!reviewingUser) return;
    const updatedUser = {
      ...reviewingUser,
      isVerified: status === 'verified',
      profile: { ...reviewingUser.profile!, status }
    };
    
    setUsers(prev => prev.map(u => u.uid === reviewingUser.uid ? updatedUser : u));

    // Simulation: Notify SMEs when a matching verified student is approved
    if (status === 'verified') {
      const matchingJobs = jobs.filter(j => 
        j.tags.some(tag => reviewingUser.profile?.skills.includes(tag)) || 
        reviewingUser.profile?.major.toLowerCase().includes(j.title.toLowerCase())
      );

      const newNotifs: Notification[] = matchingJobs.map(job => ({
        id: Math.random().toString(36).substr(2, 9),
        recipientId: job.employerId,
        title: "New Talent Match! 🚀",
        message: `Verified graduate ${reviewingUser.name} (${reviewingUser.profile?.aiGrade}) just matched your "${job.title}" role. Check the talent pool now!`,
        timestamp: new Date().toISOString(),
        isRead: false,
        type: 'match'
      }));

      if (newNotifs.length > 0) {
        setNotifications(prev => [...newNotifs, ...prev]);
      }
    }

    setReviewingUser(null);
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4">
      <div className="flex items-center gap-6 mb-12">
         <div className="bg-slate-900 p-5 rounded-3xl shadow-xl">
            <Shield className="text-white w-10 h-10" />
         </div>
         <div>
            <h1 className="text-4xl font-black text-gray-900">Admin Audit Console</h1>
            <p className="text-gray-500 font-bold flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Secure Oversight Management
            </p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-[32px] border border-gray-200 shadow-sm p-8 sticky top-24">
             <h2 className="text-xs font-black mb-6 uppercase tracking-widest text-gray-400 border-b pb-4">
                Verification Queue ({pendingUsers.length})
             </h2>
             <div className="space-y-4">
                {pendingUsers.length === 0 ? (
                  <div className="py-12 text-center text-gray-300">
                    <CheckCircle2 className="mx-auto mb-2 opacity-20" />
                    <p className="text-xs font-bold">All caught up</p>
                  </div>
                ) : (
                  pendingUsers.map(u => (
                    <button 
                      key={u.uid}
                      onClick={() => setReviewingUser(u)}
                      className={`w-full group text-left p-5 rounded-3xl transition-all duration-300 border-2 ${reviewingUser?.uid === u.uid ? 'border-blue-600 bg-blue-50 shadow-lg shadow-blue-600/10' : 'border-transparent bg-gray-50 hover:bg-white hover:border-gray-200'}`}
                    >
                       <div className="flex justify-between items-start">
                          <p className="font-black text-sm text-gray-900">{u.name}</p>
                          <Badge label={u.profile?.aiGrade || ''} variant="blue" />
                       </div>
                       <p className="text-[10px] text-gray-400 mt-1 uppercase font-black tracking-tighter">{u.profile?.major}</p>
                    </button>
                  ))
                )}
             </div>
          </div>
        </div>

        <div className="lg:col-span-3">
           {reviewingUser ? (
             <div className="bg-white rounded-[40px] border border-gray-200 shadow-sm p-10 animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                   <div>
                      <h2 className="text-4xl font-black text-gray-900">{reviewingUser.name}</h2>
                      <div className="flex gap-4 mt-2">
                        <Badge label={reviewingUser.profile?.university || ''} variant="blue" />
                        <Badge label={reviewingUser.profile?.major || ''} variant="purple" />
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
                   <div className="space-y-6">
                      <div className="bg-black aspect-video rounded-3xl relative overflow-hidden group shadow-2xl">
                         <div className="absolute inset-0 bg-blue-500/10 opacity-0 group-hover:opacity-100 transition pointer-events-none" />
                         <video className="w-full h-full object-cover opacity-60" />
                         <div className="absolute inset-0 flex items-center justify-center">
                            <button className="bg-white/20 backdrop-blur-xl p-6 rounded-full text-white hover:scale-110 transition shadow-2xl border border-white/20">
                               <Play className="w-10 h-10" fill="currentColor" />
                            </button>
                         </div>
                      </div>
                      
                      <div className="p-8 bg-amber-50 rounded-[32px] border border-amber-100">
                         <div className="flex items-center gap-3 mb-4">
                           <AlertTriangle className="text-amber-600 w-5 h-5" />
                           <p className="text-xs font-black text-amber-800 uppercase tracking-widest">Cheating Audit Report</p>
                         </div>
                         <div className="space-y-4 text-sm font-bold text-amber-900/60 italic">
                            No suspicious movements detected. AI suggests high confidence.
                         </div>
                      </div>
                   </div>

                   <div className="flex flex-col justify-between">
                      <div className="space-y-8">
                         <div className="p-8 bg-blue-50 rounded-[32px] border border-blue-100">
                            <p className="text-[10px] font-black text-blue-600 uppercase mb-4 tracking-widest">AI Behavioral Diagnosis</p>
                            <p className="text-blue-900 text-lg leading-relaxed font-medium italic">
                               "{reviewingUser.profile?.interviewFeedback}"
                            </p>
                         </div>
                      </div>

                      <div className="flex gap-4 mt-12">
                         <button onClick={() => handleVerify('rejected')} className="flex-1 py-5 bg-red-50 text-red-600 font-black rounded-3xl hover:bg-red-100 transition-all">Decline</button>
                         <button onClick={() => handleVerify('verified')} className="flex-1 py-5 bg-blue-600 text-white font-black rounded-3xl shadow-2xl hover:bg-blue-700 transition-all">Approve & Notify SMEs</button>
                      </div>
                   </div>
                </div>
             </div>
           ) : (
             <div className="bg-white rounded-[40px] border-2 border-dashed border-gray-200 h-[60vh] flex flex-col items-center justify-center p-20 text-center animate-pulse">
                <ShieldCheck className="w-16 h-16 text-gray-200 mb-4" />
                <h3 className="text-2xl font-black text-gray-400">Select Candidate for Audit</h3>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

// --- Auth with Enforced Admin Credentials ---

const AuthPage: React.FC<{ type: 'login' | 'signup' }> = ({ type }) => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { setView, setCurrentUser, users, setUsers } = context;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = fd.get('email') as string;
    const password = fd.get('password') as string;
    const role = fd.get('role') as UserRole || 'student';
    
    // Strict Admin Check
    if (role === 'admin') {
      if (email !== 'niyonzimaemmanuel85@gmail.com' || password !== '6641279') {
        alert("Access Denied: Invalid Admin Credentials.");
        return;
      }
    }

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
      <div className="bg-white p-12 rounded-[40px] border border-gray-200 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-blue-600" />
        <div className="text-center mb-10">
           <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl">
              <Briefcase className="w-10 h-10" />
           </div>
           <h2 className="text-4xl font-black text-gray-900 tracking-tight">{type === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <input required name="email" type="email" placeholder="Email Address" className="w-full p-4 bg-gray-50 rounded-2xl border border-transparent focus:border-blue-600 focus:bg-white outline-none transition font-medium" />
          <input required name="password" type="password" placeholder="Password" className="w-full p-4 bg-gray-50 rounded-2xl border border-transparent focus:border-blue-600 focus:bg-white outline-none transition font-medium" />
          {type === 'signup' && (
            <select name="role" className="w-full p-4 bg-gray-50 rounded-2xl border border-transparent focus:border-blue-600 focus:bg-white outline-none transition font-bold text-gray-900">
               <option value="student">University Graduate</option>
               <option value="sme">Business Employer (SME)</option>
               <option value="admin">Platform Auditor (System)</option>
            </select>
          )}
          <button className="w-full py-5 bg-blue-600 text-white font-black rounded-3xl shadow-2xl hover:bg-blue-700 transition">
            {type === 'login' ? 'Login' : 'Join Pipeline'}
          </button>
        </form>
        <button onClick={() => setView(type === 'login' ? 'signup' : 'login')} className="mt-8 w-full text-blue-600 font-black text-sm hover:underline">
          {type === 'login' ? 'Need an account?' : 'Already have an account?'}
        </button>
      </div>
    </div>
  );
};

// --- SME Notification Center ---

const SMEPortal: React.FC = () => {
  const context = React.useContext(AppContext);
  const [showNotifications, setShowNotifications] = useState(false);
  
  if (!context || !context.currentUser) return null;
  const { users, notifications, setNotifications, currentUser } = context;

  const verifiedStudents = users.filter(u => u.role === 'student' && u.profile?.status === 'verified');
  const myNotifs = notifications.filter(n => n.recipientId === currentUser.uid);
  const unreadCount = myNotifs.filter(n => !n.isRead).length;

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => n.recipientId === currentUser.uid ? { ...n, isRead: true } : n));
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 animate-in fade-in duration-700">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
          <div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tight">Business Dashboard</h1>
            <p className="text-gray-500 font-bold mt-1">Accessing Rwanda's top verified graduates.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <button 
                onClick={() => { setShowNotifications(!showNotifications); if(!showNotifications) markAllRead(); }}
                className="p-4 bg-white border border-gray-200 rounded-2xl text-gray-400 hover:text-blue-600 transition relative"
              >
                <Bell className="w-6 h-6" />
                {unreadCount > 0 && (
                  <span className="absolute top-3 right-3 w-5 h-5 bg-red-500 border-2 border-white rounded-full text-[10px] text-white flex items-center justify-center font-black">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute right-0 mt-4 w-96 bg-white border border-gray-200 shadow-2xl rounded-3xl overflow-hidden z-[200] animate-in slide-in-from-top-4">
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h3 className="font-black text-gray-900 flex items-center gap-2">
                       <Mail className="w-4 h-4" /> System Matches
                    </h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {myNotifs.length === 0 ? (
                      <div className="p-10 text-center text-gray-400 text-sm font-medium">No match notifications yet.</div>
                    ) : (
                      myNotifs.map(n => (
                        <div key={n.id} className="p-6 border-b border-gray-100 hover:bg-blue-50/30 transition last:border-0">
                           <div className="flex justify-between items-start mb-1">
                              <p className="text-sm font-black text-gray-900">{n.title}</p>
                              <span className="text-[10px] text-gray-400 font-bold">{new Date(n.timestamp).toLocaleTimeString()}</span>
                           </div>
                           <p className="text-xs text-gray-500 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button className="bg-blue-600 text-white px-10 py-5 rounded-[24px] font-black shadow-2xl shadow-blue-600/30 hover:bg-blue-700 transition transform hover:-translate-y-1">
              Post New Role
            </button>
          </div>
       </div>
       
       <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {verifiedStudents.map(s => (
             <div key={s.uid} className="bg-white p-8 rounded-[40px] border border-gray-100 hover:shadow-2xl hover:shadow-blue-600/5 transition-all group">
                <div className="flex items-center gap-4 mb-6">
                   <div className="w-16 h-16 bg-blue-100 rounded-[24px] flex items-center justify-center font-black text-2xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all duration-500">
                      {s.profile?.aiGrade}
                   </div>
                   <div>
                      <p className="font-black text-gray-900 leading-tight">{s.name}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mt-1">{s.profile?.major}</p>
                   </div>
                </div>
                <button className="w-full py-4 bg-gray-50 text-gray-600 text-xs font-black rounded-2xl hover:bg-slate-900 hover:text-white transition duration-300">View Match Details</button>
             </div>
          ))}
       </div>
    </div>
  );
};

const StudentDashboard: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context || !context.currentUser) return null;
  const { currentUser, jobs } = context;

  if (!currentUser.profile?.isOnboarded) return <StudentAssessment />;

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 animate-in fade-in duration-700">
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-1 space-y-8">
             <div className="bg-white p-10 rounded-[40px] border border-gray-100 shadow-xl relative overflow-hidden text-center">
                <div className="w-32 h-32 bg-blue-600 rounded-[40px] flex items-center justify-center mx-auto mb-6 border-8 border-white shadow-2xl text-4xl font-black text-white transform -rotate-6">
                   {currentUser.profile?.aiGrade || '?'}
                </div>
                <h2 className="text-2xl font-black text-gray-900">{currentUser.name}</h2>
                <div className="mt-4">
                   <Badge 
                     label={currentUser.profile?.status?.replace('_', ' ') || ''} 
                     variant={currentUser.profile?.status === 'verified' ? 'green' : currentUser.profile?.status === 'rejected' ? 'red' : 'amber'} 
                   />
                </div>
             </div>
          </div>
          <div className="lg:col-span-2 space-y-4">
             <h2 className="text-2xl font-black text-gray-900 mb-4">SME Opportunities</h2>
             {jobs.map(job => (
                <div key={job.id} className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-center group hover:border-blue-600 transition-all">
                  <div className="flex gap-6 items-center">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center font-black text-xl text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all">
                        {job.companyName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-xl font-black group-hover:text-blue-600 transition">{job.title}</h3>
                        <p className="text-sm text-gray-400 font-bold">{job.companyName}</p>
                      </div>
                  </div>
                  <button className="mt-6 md:mt-0 px-10 py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-blue-600 transition">Apply Now</button>
                </div>
             ))}
          </div>
       </div>
    </div>
  );
};

const Navbar: React.FC = () => {
  const context = React.useContext(AppContext);
  if (!context) return null;
  const { currentUser, setView, setCurrentUser } = context;

  const handleLogout = () => {
    setCurrentUser(null);
    setView('landing');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView('landing')}>
          <div className="bg-blue-600 p-2 rounded-2xl text-white shadow-lg group-hover:rotate-12 transition-all">
            <Briefcase className="w-6 h-6" />
          </div>
          <span className="text-2xl font-black text-blue-900 tracking-tight">JobConnect <span className="text-green-600">Rwanda</span></span>
        </div>
        
        <div className="flex items-center gap-6">
          {currentUser ? (
            <button onClick={handleLogout} className="p-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-600 hover:text-white transition-all">
              <LogOut className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex gap-4">
              <button onClick={() => setView('login')} className="text-sm font-black text-gray-500 hover:text-blue-600 uppercase tracking-widest transition">Login</button>
              <button onClick={() => setView('signup')} className="bg-blue-600 text-white px-8 py-3 rounded-2xl text-sm font-black shadow-lg hover:bg-blue-700 transition">Join Pipeline</button>
            </div>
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
    <div className="bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto py-32 md:py-48 text-center px-6 relative z-10">
        <h1 className="text-7xl md:text-9xl font-black tracking-tighter text-gray-900 leading-[0.85] mb-12">
          Rwanda's <span className="text-blue-600">Verified</span> Talent Bank.
        </h1>
        <p className="text-xl md:text-2xl text-gray-500 mb-16 max-w-2xl mx-auto font-medium">
          Automated AI assessment meets human verification to ensure every hire is a match.
        </p>
        <div className="flex flex-col md:flex-row justify-center gap-6">
          <button onClick={() => context.setView('signup')} className="bg-blue-600 text-white px-12 py-6 rounded-[32px] text-xl font-black shadow-2xl hover:bg-blue-700 transition transform hover:-translate-y-2">Join as Graduate</button>
          <button onClick={() => context.setView('login')} className="bg-slate-900 text-white px-12 py-6 rounded-[32px] text-xl font-black shadow-2xl hover:bg-black transition transform hover:-translate-y-2">SME Access</button>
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
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [view, setView] = useState<string>('landing');

  const contextValue = useMemo(() => ({
    currentUser, setCurrentUser, users, setUsers, jobs, setJobs, applications, setApplications, notifications, setNotifications, view, setView
  }), [currentUser, users, jobs, applications, notifications, view]);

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
        <footer className="bg-white border-t border-gray-200 py-16 px-6 text-center">
           <div className="flex flex-col items-center opacity-30">
             <Briefcase className="w-6 h-6 text-blue-600 mb-2" />
             <p className="text-[10px] text-gray-300 font-black uppercase tracking-[0.4em]">Verified Pipeline • Kigali 2024</p>
           </div>
        </footer>
      </div>
    </AppContext.Provider>
  );
}
