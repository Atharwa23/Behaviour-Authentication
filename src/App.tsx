import { useState, useRef, useCallback } from 'react';
import {
  Landmark, Eye, EyeOff, Lock, User, ArrowRight,
  CheckCircle2, XCircle, Loader2, ShieldCheck, Phone, Mail, MapPin
} from 'lucide-react';
import { buildKeystrokeRow, type KeystrokeEvent } from './utils/keystroke';

const TARGET_PASSWORD = '.tie5Roanl';
const API_URL = '';

type AppView = 'login' | 'verifying' | 'success' | 'failed';

export default function App() {
  const [view, setView] = useState<AppView>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const keystrokeEvents = useRef<KeystrokeEvent[]>([]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    keystrokeEvents.current.push({ type: 'keydown', key: e.key, time: performance.now() });
  }, []);

  const handleKeyUp = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    keystrokeEvents.current.push({ type: 'keyup', key: e.key, time: performance.now() });
  }, []);

  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPassword(val);
    setErrorMsg('');
    if (val === '') {
      keystrokeEvents.current = [];
    }
  }, []);

// Inside your App component...

const handleSubmit = useCallback(async (e: React.FormEvent) => {
  e.preventDefault();

  if (!username.trim()) {
    setErrorMsg('Please enter your username.');
    return;
  }

  if(username !== 'Atharwa') {
    setErrorMsg('Invalid username. Please try again.');
    return;
  }

  if (password !== TARGET_PASSWORD) {
    setErrorMsg('Invalid credentials. Please try again.');
    keystrokeEvents.current = [];
    setPassword('');
    return;
  }

  // --- NEW LOGIC: Wait for the 'Enter' keyup to be recorded ---
  // Give the browser a tiny moment (100ms) to fire the keyup event 
  // if the user just pressed Enter to submit.
  await new Promise(resolve => setTimeout(resolve, 100));

  const row = buildKeystrokeRow(keystrokeEvents.current);
  
  if (!row) {
    // If it still fails, it's likely the user clicked the button with a mouse
    // and never pressed 'Enter' at all.
    setErrorMsg('Please press the Enter key to submit for biometric verification.');
    // Don't clear the buffer yet, let them press Enter.
    return;
  }

  setView('verifying');
  // Clear buffer AFTER successful row building
  keystrokeEvents.current = [];
  setPassword('');

  try {
    const res = await fetch(`${API_URL}/api/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: username.trim(), features: row }),
    });
    const data = await res.json();
    if (data.genuine) setView('success');
    else setView('failed');
  } catch {
    setErrorMsg('Connection error.');
    setView('login');
  }
}, [username, password]);

  const handleRetry = useCallback(() => {
    setView('login');
    setErrorMsg('');
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-700 flex items-center justify-center">
                <Landmark className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-lg font-semibold text-slate-900 tracking-tight">VaultTrust</span>
                <span className="text-lg font-light text-slate-400 ml-1">Bank</span>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-6 text-sm text-slate-500">
              <a href="#" className="hover:text-slate-700 transition-colors">Personal</a>
              <a href="#" className="hover:text-slate-700 transition-colors">Business</a>
              <a href="#" className="hover:text-slate-700 transition-colors">About</a>
              <a href="#" className="hover:text-slate-700 transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">

          {/* LOGIN VIEW */}
          {view === 'login' && (
            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-8 py-7">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center backdrop-blur">
                    <Lock className="w-5 h-5 text-white" />
                  </div>
                  <h1 className="text-xl font-semibold text-white">Secure Sign-In</h1>
                </div>
                <p className="text-blue-100 text-sm leading-relaxed">
                  Access your accounts with enhanced biometric security.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => { setUsername(e.target.value); setErrorMsg(''); }}
                      placeholder="Enter your username"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all text-sm"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={handlePasswordChange}
                      onKeyDown={handleKeyDown}
                      onKeyUp={handleKeyUp}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all text-sm font-mono tracking-wider"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                    <XCircle className="w-4 h-4 flex-shrink-0" />
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-blue-700 hover:bg-blue-600 active:bg-blue-800 text-white font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-lg shadow-blue-700/20"
                >
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-center text-xs text-slate-400 mt-4">
                  Protected by keystroke biometric authentication
                </p>
              </form>
            </div>
          )}

          {/* VERIFYING VIEW */}
          {view === 'verifying' && (
            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 p-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 border-2 border-blue-200 mb-6 animate-pulse">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">Verifying Identity</h2>
              <p className="text-slate-500 text-sm leading-relaxed">
                Analyzing your typing pattern for biometric verification. Please wait...
              </p>
            </div>
          )}

          {/* SUCCESS VIEW */}
          {view === 'success' && (
            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 p-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 mb-6">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">Login Successful</h2>
              <p className="text-slate-500 text-sm leading-relaxed mb-6">
                Your identity has been verified. Welcome back to VaultTrust Bank.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium">
                <ShieldCheck className="w-4 h-4" />
                Biometric verification passed
              </div>
            </div>
          )}

          {/* FAILED VIEW */}
          {view === 'failed' && (
            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 p-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 border-2 border-red-200 mb-6">
                <XCircle className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">Verification Failed</h2>
              <p className="text-slate-500 text-sm leading-relaxed mb-6">
                Your typing pattern does not match the registered profile. Please try again.
              </p>
              <button
                onClick={handleRetry}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-medium text-sm transition-all shadow-lg shadow-blue-700/20"
              >
                Try Again
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Landmark className="w-4 h-4" />
              VaultTrust Bank. All rights reserved.
            </div>
            <div className="flex items-center gap-5 text-slate-400">
              <a href="#" className="hover:text-slate-600 transition-colors"><Phone className="w-4 h-4" /></a>
              <a href="#" className="hover:text-slate-600 transition-colors"><Mail className="w-4 h-4" /></a>
              <a href="#" className="hover:text-slate-600 transition-colors"><MapPin className="w-4 h-4" /></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
