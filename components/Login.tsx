import React from 'react';
import { auth, googleProvider, signInWithPopup } from '@/firebase';
import { BrainCircuit, LogIn } from 'lucide-react';

export const Login: React.FC = () => {
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);

  const handleLogin = async () => {
    if (isLoggingIn) return;
    
    setIsLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      // Ignore cancelled popup request as it's usually user-initiated or a duplicate click
      if (error.code !== 'auth/cancelled-popup-request') {
        console.error("Login Error:", error);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-slate-100 text-center space-y-8">
        <div className="flex justify-center">
          <div className="p-4 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
            <BrainCircuit className="text-white w-12 h-12" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">LearnSmart AI</h1>
          <p className="text-slate-500">Your personal AI-powered educator. Sign in to start your personalized learning journey.</p>
        </div>

        <button
          onClick={handleLogin}
          disabled={isLoggingIn}
          className={`w-full py-4 px-6 bg-white border-2 border-slate-100 rounded-2xl flex items-center justify-center gap-3 transition-all group ${isLoggingIn ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-50'}`}
        >
          {isLoggingIn ? (
            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-indigo-600"></div>
          ) : (
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/action/google.svg" alt="Google" className="w-6 h-6" />
          )}
          <span className="font-bold text-slate-700 group-hover:text-indigo-600">
            {isLoggingIn ? 'Signing in...' : 'Continue with Google'}
          </span>
        </button>

        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-400">By continuing, you agree to our Terms of Service and Privacy Policy.</p>
        </div>
      </div>
    </div>
  );
};
