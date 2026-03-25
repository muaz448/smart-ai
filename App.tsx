import React, { useState, useEffect } from 'react';
import { View, UserStats, UserProfile } from '@/types';
import { Dashboard } from '@/components/Dashboard';
import { TutorChat } from '@/components/TutorChat';
import { QuizModule } from '@/components/QuizModule';
import { ARConceptExplorer } from '@/components/ARConceptExplorer';
import { LearningPathExplorer } from '@/components/LearningPathExplorer';
import { UserProfilePage } from '@/components/UserProfilePage';
import { Login } from '@/components/Login';
import { auth, db, doc, getDoc, setDoc, onSnapshot, signOut } from '@/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { LayoutDashboard, MessageSquare, GraduationCap, Box, BrainCircuit, Route, UserCircle, AlertCircle } from 'lucide-react';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  state = { hasError: false, error: null };

  constructor(props: any) {
    super(props);
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-100 text-center space-y-6">
            <div className="flex justify-center">
              <div className="p-4 bg-rose-100 text-rose-600 rounded-2xl">
                <AlertCircle size={48} />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Something went wrong</h2>
            <p className="text-slate-500 text-sm">
              We encountered an error. Please try refreshing the page.
            </p>
            <div className="p-4 bg-slate-50 rounded-xl text-left overflow-auto max-h-40">
              <code className="text-xs text-rose-500">{JSON.stringify(this.state.error)}</code>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  const [userStats, setUserStats] = useState<UserStats>({
    quizzesTaken: 0,
    averageScore: 0,
    learningStreak: 0,
    recentActivity: []
  });

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        
        // Sync Profile
        const profileRef = doc(db, 'users', firebaseUser.uid);
        const profileSnap = await getDoc(profileRef);
        
        if (profileSnap.exists()) {
          setUserProfile(profileSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'New Student',
            email: firebaseUser.email || '',
            photoURL: firebaseUser.photoURL || undefined,
            preferences: {
              learningStyle: 'Visual (Diagrams & Videos)',
              grade: '10',
              interests: [],
              notificationsEnabled: true
            },
            createdAt: Date.now()
          };
          await setDoc(profileRef, newProfile);
          setUserProfile(newProfile);
        }

        // Sync Stats
        const statsRef = doc(db, 'users', firebaseUser.uid, 'stats', 'current');
        const statsUnsubscribe = onSnapshot(statsRef, (doc) => {
          if (doc.exists()) {
            setUserStats(doc.data() as UserStats);
          } else {
            setDoc(statsRef, {
              quizzesTaken: 0,
              averageScore: 0,
              learningStreak: 0,
              recentActivity: []
            });
          }
        });

        setLoading(false);
        return () => statsUnsubscribe();
      } else {
        setUser(null);
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const updateStats = async (result: any) => {
    if (!user) return;
    
    const statsRef = doc(db, 'users', user.uid, 'stats', 'current');
    const newTotal = userStats.quizzesTaken + 1;
    const currentAvg = userStats.averageScore;
    const newScorePercent = (result.score / result.total) * 100;
    const newAvg = Math.round(((currentAvg * userStats.quizzesTaken) + newScorePercent) / newTotal);
    
    const newActivity = [...userStats.recentActivity, {
      score: result.score,
      total: result.total,
      subject: result.subject,
      date: new Date().toLocaleDateString()
    }].slice(-10);

    await setDoc(statsRef, {
      quizzesTaken: newTotal,
      averageScore: newAvg,
      learningStreak: userStats.learningStreak + 1,
      recentActivity: newActivity
    });
  };

  const handleUpdateProfile = async (updatedProfile: UserProfile) => {
    if (!user) return;
    const profileRef = doc(db, 'users', user.uid);
    await setDoc(profileRef, updatedProfile);
    setUserProfile(updatedProfile);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentView(View.DASHBOARD);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user || !userProfile) {
    return <Login />;
  }

  const NavItem = ({ view, icon: Icon, label }: { view: View; icon: any; label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex items-center gap-3 w-full p-3 rounded-lg transition-all ${
        currentView === view 
          ? 'bg-indigo-600 text-white shadow-md' 
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 text-indigo-700">
            <BrainCircuit size={32} />
            <span className="text-xl font-bold tracking-tight">LearnSmart</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <NavItem view={View.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
          <NavItem view={View.TUTOR} icon={MessageSquare} label="AI Tutor" />
          <NavItem view={View.QUIZ} icon={GraduationCap} label="Practice Center" />
          <NavItem view={View.LEARNING_PATH} icon={Route} label="Learning Path" />
          <NavItem view={View.AR_EXPLORE} icon={Box} label="Visual Explore" />
          <NavItem view={View.PROFILE} icon={UserCircle} label="My Profile" />
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              {userProfile.displayName.charAt(0)}
            </div>
            <div className="text-sm">
              <p className="font-medium text-slate-900">{userProfile.displayName}</p>
              <p className="text-xs text-slate-500">Grade {userProfile.preferences.grade}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Navbar (Bottom) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-1 z-50 pb-safe">
         <button onClick={() => setCurrentView(View.DASHBOARD)} className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === View.DASHBOARD ? 'text-indigo-600' : 'text-slate-400'}`}>
           <LayoutDashboard size={20} />
           <span className="text-[10px] mt-1 font-medium">Home</span>
         </button>
         <button onClick={() => setCurrentView(View.TUTOR)} className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === View.TUTOR ? 'text-indigo-600' : 'text-slate-400'}`}>
           <MessageSquare size={20} />
           <span className="text-[10px] mt-1 font-medium">Tutor</span>
         </button>
         <button onClick={() => setCurrentView(View.QUIZ)} className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === View.QUIZ ? 'text-indigo-600' : 'text-slate-400'}`}>
           <GraduationCap size={20} />
           <span className="text-[10px] mt-1 font-medium">Quiz</span>
         </button>
         <button onClick={() => setCurrentView(View.LEARNING_PATH)} className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === View.LEARNING_PATH ? 'text-indigo-600' : 'text-slate-400'}`}>
           <Route size={20} />
           <span className="text-[10px] mt-1 font-medium">Path</span>
         </button>
         <button onClick={() => setCurrentView(View.AR_EXPLORE)} className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === View.AR_EXPLORE ? 'text-indigo-600' : 'text-slate-400'}`}>
           <Box size={20} />
           <span className="text-[10px] mt-1 font-medium">Visual</span>
         </button>
         <button onClick={() => setCurrentView(View.PROFILE)} className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === View.PROFILE ? 'text-indigo-600' : 'text-slate-400'}`}>
           <UserCircle size={20} />
           <span className="text-[10px] mt-1 font-medium">Profile</span>
         </button>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8">
        <header className="mb-6 md:mb-8 flex items-center justify-between">
           <div className="flex items-center gap-3">
             <div className="md:hidden p-2 bg-indigo-100 text-indigo-600 rounded-lg">
               <BrainCircuit size={20} />
             </div>
             <h1 className="text-xl md:text-2xl font-bold text-slate-800">
               {currentView === View.DASHBOARD && 'My Progress'}
               {currentView === View.TUTOR && 'Personal Tutor'}
               {currentView === View.QUIZ && 'Practice Center'}
               {currentView === View.LEARNING_PATH && 'My Learning Path'}
               {currentView === View.PROFILE && 'User Profile'}
               {currentView === View.AR_EXPLORE && 'Concept Explorer'}
             </h1>
           </div>
           {/* Date Display */}
           <div className="text-sm text-slate-500 font-medium hidden sm:block">
             {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
           </div>
        </header>

        <div className="max-w-6xl mx-auto">
          {currentView === View.DASHBOARD && <Dashboard stats={userStats} />}
          {currentView === View.TUTOR && <TutorChat />}
          {currentView === View.QUIZ && <QuizModule onComplete={updateStats} />}
          {currentView === View.LEARNING_PATH && <LearningPathExplorer userStats={userStats} userId={user.uid} />}
          {currentView === View.PROFILE && <UserProfilePage profile={userProfile} stats={userStats} onUpdateProfile={handleUpdateProfile} onLogout={handleLogout} />}
          {currentView === View.AR_EXPLORE && <ARConceptExplorer />}
        </div>
      </main>
    </div>
    </ErrorBoundary>
  );
};

export default App;