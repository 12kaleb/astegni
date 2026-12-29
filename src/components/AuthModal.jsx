'use client';

import React, { useState } from 'react';
import { createClient } from '../lib/supabase/client';
import {
  X,
  GraduationCap,
  UserCheck,
  BookOpen,
  Sparkles,
  Check,
  ArrowRight,
  Lock,
  Mail,
  User,
  Shield,
  Briefcase,
  Headphones,
  Info,
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  {
    role: 'student',
    name: 'Alex Tadesse',
    title: 'Grade 11 Student',
    email: 'student@astegni.et',
    icon: BookOpen,
    badge: 'Student Portal',
    badgeColor: 'bg-blue-100 text-blue-700',
  },
  {
    role: 'tutor',
    name: 'Bethlehem Tassew',
    title: 'Senior Math Specialist',
    email: 'tutor@astegni.et',
    icon: UserCheck,
    badge: 'Tutor Workspace',
    badgeColor: 'bg-emerald-100 text-emerald-700',
  },
  {
    role: 'admin',
    name: 'Kaleb Teshome (Admin)',
    title: 'Platform Administrator',
    email: 'admin@astegni.et',
    icon: Shield,
    badge: 'Admin Console',
    badgeColor: 'bg-red-100 text-red-700',
  },
  {
    role: 'manager',
    name: 'Dr. Hanna Wolde',
    title: 'Academic Operations Manager',
    email: 'manager@astegni.et',
    icon: Briefcase,
    badge: 'Manager Suite',
    badgeColor: 'bg-amber-100 text-amber-700',
  },
  {
    role: 'team',
    name: 'Dawit Mengistu',
    title: 'Support Desk Specialist',
    email: 'support@astegni.et',
    icon: Headphones,
    badge: 'Support Desk',
    badgeColor: 'bg-purple-100 text-purple-700',
  },
];

export default function AuthModal({ initialMode = 'signin', onClose, onLoginSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'signin' or 'register'
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('student'); // 'student' or 'tutor'
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('Grade 11 Prep');
  const [submitted, setSubmitted] = useState(false);

  // Close modal when Escape key is pressed
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Quick 1-click login helper
  const handleQuickDemoLogin = (account) => {
    onLoginSuccess({
      name: account.name,
      role: account.role,
      email: account.email,
      isDemo: true,
    });
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (mode === 'register' && step < 3) {
      setStep(step + 1);
      return;
    }

    setIsSubmitting(true);

    const hasRealSupabase =
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder') &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) &&
      !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.includes('placeholder');

    try {
      if (mode === 'signin') {
        if (hasRealSupabase) {
          const supabase = createClient();
          const { data, error } = await supabase.auth.signInWithPassword({
            email: emailOrPhone.trim(),
            password,
          });

          if (error) {
            setAuthError(error.message);
            return;
          }

          if (data?.user) {
            onLoginSuccess({
              name: data.user.user_metadata?.full_name || data.user.email,
              role: 'student',
              email: data.user.email,
            });
            onClose();
            return;
          }
        }

        // Seamless fallback when Supabase is not configured or in offline demo mode
        const normalized = emailOrPhone.toLowerCase().trim();
        let targetRole = 'student';
        if (normalized.includes('admin')) targetRole = 'admin';
        else if (normalized.includes('tutor')) targetRole = 'tutor';
        else if (normalized.includes('manager')) targetRole = 'manager';
        else if (normalized.includes('support') || normalized.includes('team')) targetRole = 'team';

        const displayName = emailOrPhone.split('@')[0] || 'Astegni User';
        onLoginSuccess({
          name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
          role: targetRole,
          email: emailOrPhone.trim(),
          isDemo: true,
        });
        onClose();
        return;
      }

      // REGISTER MODE
      if (hasRealSupabase) {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signUp({
          email: emailOrPhone.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/confirm`,
            data: {
              full_name: fullName.trim(),
              requested_role: role,
              grade_level: selectedGrade,
            },
          },
        });

        if (error) {
          setAuthError(error.message);
          return;
        }

        if (data?.session) {
          onLoginSuccess({ name: fullName.trim(), role, email: emailOrPhone.trim() });
          onClose();
          return;
        }

        if (!data?.session) {
          setConfirmationPending(true);
          setSubmitted(true);
          return;
        }
      }

      // Seamless fallback registration when Supabase is not configured
      onLoginSuccess({
        name: fullName.trim() || 'New Astegni Member',
        role,
        email: emailOrPhone.trim(),
        isDemo: true,
      });
      onClose();
    } catch {
      // In case of unexpected network failure, log in as student demo
      onLoginSuccess({
        name: fullName.trim() || emailOrPhone.trim() || 'Astegni User',
        role,
        email: emailOrPhone.trim(),
        isDemo: true,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn"
    >
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E8E2D8] grid grid-cols-1 md:grid-cols-12 relative">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#0A1428] flex items-center justify-center transition-colors shadow-md border border-[#E8E2D8]"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Branded Dark Side */}
        <div className="md:col-span-5 bg-[#0A1428] p-8 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-20 -left-20 w-60 h-60 bg-[#E05A47]/20 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-6 relative z-10">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#E05A47] flex items-center justify-center text-white shadow-md">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-xl tracking-tight">Astegni</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E05A47]/30 text-[#E05A47]">አስተኚ</span>
            </div>

            <div className="space-y-2 pt-2">
              <span className="badge badge-coral text-[10px]">
                {mode === 'signin' ? 'Welcome Back' : 'Join Astegni Community'}
              </span>
              <h2 className="text-2xl font-extrabold leading-tight text-white">
                {mode === 'signin'
                  ? 'Pick up where your learning left off.'
                  : 'The right support starts right here.'}
              </h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Connect with verified tutors in Addis Ababa & across Ethiopia. Guaranteed 1-on-1 progress and Grade 8 & 12 exam mastery.
              </p>
            </div>

            {/* Checklist */}
            <div className="space-y-2.5 pt-2 text-xs text-[#CBD5E1]">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#E05A47]/20 text-[#E05A47] flex items-center justify-center text-[10px] font-bold">✓</div>
                <span>Top 1% Vetted & Background Checked Tutors</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#E05A47]/20 text-[#E05A47] flex items-center justify-center text-[10px] font-bold">✓</div>
                <span>Ethiopian National Curriculum Aligned</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#E05A47]/20 text-[#E05A47] flex items-center justify-center text-[10px] font-bold">✓</div>
                <span>Free 30-Minute Trial Session</span>
              </div>
            </div>
          </div>

          <div className="pt-6 text-[11px] text-[#64748B] border-t border-[#1E3352] relative z-10">
            Trusted by 15,000+ Ethiopian families
          </div>
        </div>

        {/* Right Form Side */}
        <div className="md:col-span-7 p-6 md:p-8 bg-[#FAF7F2] flex flex-col justify-between">
          <div>
            {/* Mode Switcher */}
            <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-4 mb-4">
              <div>
                <h3 className="font-extrabold text-xl text-[#0A1428]">
                  {mode === 'signin' ? 'Sign In to Account' : 'Create Your Account'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {mode === 'signin'
                    ? 'Access your dashboard & lessons'
                    : `Step ${step} of 3 - ${step === 1 ? 'Select Role' : step === 2 ? 'Basic Info' : 'Preferences'}`}
                </p>
              </div>

              <div className="flex gap-1 bg-[#F3ECE0] p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setStep(1); setAuthError(''); }}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    mode === 'signin' ? 'bg-[#0A1428] text-white shadow-xs' : 'text-[#64748B]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setStep(1); setAuthError(''); }}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    mode === 'register' ? 'bg-[#0A1428] text-white shadow-xs' : 'text-[#64748B]'
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            {/* QUICK ONE-CLICK DEMO LOGIN SELECTOR */}
            {mode === 'signin' && (
              <div className="mb-5 bg-white p-3.5 rounded-2xl border border-[#E8E2D8] shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A1428]">
                    <Sparkles className="w-3.5 h-3.5 text-[#E05A47]" />
                    <span>Instant Demo Sign In:</span>
                  </div>
                  <span className="text-[10px] text-gray-500 font-medium">1-Click Test Any Role</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const Icon = acc.icon;
                    return (
                      <button
                        key={acc.role}
                        type="button"
                        onClick={() => handleQuickDemoLogin(acc)}
                        className="text-left p-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE0] border border-[#E8E2D8] hover:border-[#CBD5E1] transition-all group"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Icon className="w-3.5 h-3.5 text-[#E05A47]" />
                          <span className="text-[11px] font-bold text-[#0A1428] group-hover:text-[#E05A47] truncate">
                            {acc.name.split(' ')[0]}
                          </span>
                        </div>
                        <span className={`inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${acc.badgeColor}`}>
                          {acc.badge.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {authError}
              </div>
            )}

            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
                  <Check className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-extrabold text-[#0A1428]">
                  {confirmationPending ? 'Check your email' : 'Success! Logging you in...'}
                </h4>
                <p className="text-xs text-gray-500">
                  {confirmationPending
                    ? `We sent a confirmation link to ${emailOrPhone}. Open it to confirm your account.`
                    : 'Redirecting to your Astegni Dashboard.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* SIGN IN FORM */}
                {mode === 'signin' && (
                  <>
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-[#E8E2D8]" />
                      </div>
                      <div className="relative flex justify-center text-xs">
                        <span className="bg-[#FAF7F2] px-2 text-[#94A3B8] font-medium">Or enter credentials</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#64748B] mb-1">Email Or Username</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3.5 top-3 text-[#94A3B8]" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. student@astegni.et or your email"
                          value={emailOrPhone}
                          onChange={(e) => setEmailOrPhone(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0A1428] focus:outline-none focus:border-[#E05A47]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs font-bold text-[#64748B]">Password</label>
                        <span className="text-[11px] text-[#94A3B8]">(any password in demo mode)</span>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-3 text-[#94A3B8]" />
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0A1428] focus:outline-none focus:border-[#E05A47]"
                        />
                      </div>
                    </div>

                    <button
                      disabled={isSubmitting}
                      type="submit"
                      className="w-full btn btn-primary py-3 rounded-xl font-bold shadow-md text-sm mt-2"
                    >
                      {isSubmitting ? 'Signing in…' : 'Sign In Now'}
                    </button>
                  </>
                )}

                {/* REGISTER MULTI-STEP FORM */}
                {mode === 'register' && step === 1 && (
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-[#64748B]">Select Your Role:</label>
                    <div
                      onClick={() => setRole('student')}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                        role === 'student'
                          ? 'border-[#E05A47] bg-white shadow-md'
                          : 'border-[#CBD5E1] bg-[#FAF7F2] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E05A47]/10 text-[#E05A47] flex items-center justify-center font-bold">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-[#0A1428]">I am a Student / Parent</h4>
                          <p className="text-[11px] text-[#64748B]">Looking for top private tutors for school subjects or matric prep.</p>
                        </div>
                      </div>
                      {role === 'student' && <div className="w-5 h-5 rounded-full bg-[#E05A47] text-white flex items-center justify-center text-xs">✓</div>}
                    </div>

                    <div
                      onClick={() => setRole('tutor')}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                        role === 'tutor'
                          ? 'border-[#E05A47] bg-white shadow-md'
                          : 'border-[#CBD5E1] bg-[#FAF7F2] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#0A1428]/10 text-[#0A1428] flex items-center justify-center font-bold">
                          <UserCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-[#0A1428]">I Want to Teach (Tutor)</h4>
                          <p className="text-[11px] text-[#64748B]">Apply as a verified tutor, set your schedule & earn great income.</p>
                        </div>
                      </div>
                      {role === 'tutor' && <div className="w-5 h-5 rounded-full bg-[#E05A47] text-white flex items-center justify-center text-xs">✓</div>}
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="w-full btn btn-primary py-3 rounded-xl font-bold shadow-md text-sm mt-4 flex items-center justify-center gap-2"
                    >
                      <span>Continue to Details</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {mode === 'register' && step === 2 && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-[#64748B] mb-1">Full Name</label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-3 text-[#94A3B8]" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Alex Tadesse"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0A1428] focus:outline-none focus:border-[#E05A47]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#64748B] mb-1">Email</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3.5 top-3 text-[#94A3B8]" />
                        <input
                          type="email"
                          required
                          placeholder="you@example.com"
                          value={emailOrPhone}
                          onChange={(e) => setEmailOrPhone(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0A1428] focus:outline-none focus:border-[#E05A47]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#64748B] mb-1">Password</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-3 text-[#94A3B8]" />
                        <input
                          type="password"
                          required
                          placeholder="At least 6 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0A1428] focus:outline-none focus:border-[#E05A47]"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="w-1/3 btn btn-outline py-2.5 rounded-xl font-bold text-xs"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="w-2/3 btn btn-primary py-2.5 rounded-xl font-bold text-xs"
                      >
                        Next: Preferences
                      </button>
                    </div>
                  </>
                )}

                {mode === 'register' && step === 3 && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-[#64748B] mb-1">Grade Level / Status</label>
                      <select
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0A1428] focus:outline-none focus:border-[#E05A47]"
                      >
                        <option value="Grade 8 Exam Prep">Grade 8 Ministry Exam</option>
                        <option value="Grade 9-10 Secondary">Grade 9 - 10 High School</option>
                        <option value="Grade 11 Prep">Grade 11 Preparatory</option>
                        <option value="Grade 12 National Exam">Grade 12 Ethiopian Matric Exam</option>
                        <option value="University / Adult">University / Adult Language</option>
                      </select>
                    </div>

                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs text-amber-800 space-y-1">
                      <span className="font-bold block">✨ Free Gift Included:</span>
                      <p className="text-[11px]">Registering gets you 1 free 30-minute diagnostic session with top Astegni tutors.</p>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="w-1/3 btn btn-outline py-2.5 rounded-xl font-bold text-xs"
                      >
                        Back
                      </button>
                      <button
                        disabled={isSubmitting}
                        type="submit"
                        className="w-2/3 btn btn-primary py-2.5 rounded-xl font-bold text-xs shadow-md"
                      >
                        {isSubmitting ? 'Creating account…' : 'Complete Registration'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Bottom footnote */}
          <div className="pt-4 text-center border-t border-[#E8E2D8] mt-6">
            <p className="text-[11px] text-[#64748B]">
              By continuing, you agree to Astegni&apos;s <a href="#" className="underline font-semibold">Terms</a> and <a href="#" className="underline font-semibold">Privacy Policy</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}