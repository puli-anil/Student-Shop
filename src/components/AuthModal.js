import React from 'react';
import { Icon } from './Icons.js';
import { store } from '../store.js';

const e = React.createElement;

export const AuthModal = ({ onClose, onSuccess, initialMode = 'login' }) => {
  const [mode, setMode] = React.useState(initialMode); // 'login', 'signup', 'forgot'
  const [step, setStep] = React.useState(initialMode === 'signup' ? 'signup_details' : 'login_form');

  // Input states
  const [email, setEmail] = React.useState('');
  const [collegeName, setCollegeName] = React.useState('R.V.R. & J.C. College of Engineering');
  const [rollNo, setRollNo] = React.useState('');
  
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  
  const [otpInput, setOtpInput] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  // Google Account Selector State
  const [showGooglePicker, setShowGooglePicker] = React.useState(false);
  const [showCustomInput, setShowCustomInput] = React.useState(false);
  const [customEmail, setCustomEmail] = React.useState('');

  // Switch modes cleanly
  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
    setOtpInput('');
    setPassword('');
    setConfirmPassword('');
    setShowGooglePicker(false);
    setShowCustomInput(false);
    if (newMode === 'login') setStep('login_form');
    else if (newMode === 'signup') setStep('signup_details');
    else if (newMode === 'forgot') setStep('forgot_email');
  };

  // Back Arrow handler
  const handleBackClick = () => {
    setError('');
    if (showGooglePicker) {
      setShowGooglePicker(false);
      setShowCustomInput(false);
      return;
    }
    if (step === 'signup_otp') setStep('signup_details');
    else if (step === 'signup_password') setStep('signup_otp');
    else if (step === 'signup_details') switchMode('login');
    else if (step === 'forgot_otp') setStep('forgot_email');
    else if (step === 'forgot_password') setStep('forgot_otp');
    else if (step === 'forgot_email') switchMode('login');
    else switchMode('login');
  };

  // --- SIGNUP STEP 1: Request OTP ---
  const handleSignupSendOtp = async (evt) => {
    evt.preventDefault();
    setError('');

    if (!email || !email.includes('@') || !email.includes('.')) return setError('Please enter a valid email address.');
    if (!collegeName.trim()) return setError('Please enter your college name.');
    if (!rollNo.trim()) return setError('Please enter your Roll No / Reg No.');

    setLoading(true);
    const res = await store.sendEmailOtp(email);
    setLoading(false);

    if (res && res.success) {
      setStep('signup_otp');
    } else {
      setError(res?.error || 'Failed to send OTP. Please check your email.');
    }
  };

  // --- SIGNUP STEP 2: Verify OTP ---
  const handleSignupVerifyOtp = async (evt) => {
    evt.preventDefault();
    setError('');

    if (!otpInput || otpInput.trim().length < 6) return setError('Please enter the 6-digit OTP code sent to your email.');

    setLoading(true);
    const res = await store.verifyEmailOtp(email, otpInput);
    setLoading(false);

    if (res && res.success) {
      setStep('signup_password');
    } else {
      setError(res?.error || 'Invalid 6-digit OTP code. Please check your email inbox.');
    }
  };

  // --- SIGNUP STEP 3: Complete Password Setup ---
  const handleSignupComplete = async (evt) => {
    evt.preventDefault();
    setError('');

    if (password.length < 4) return setError('Password must be at least 4 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match. Please re-enter.');

    setLoading(true);
    const profileName = email.toLowerCase().trim();
    const res = await store.signup(profileName, email, password, collegeName, rollNo);
    setLoading(false);

    if (res && res.success) {
      if (onSuccess) onSuccess(res.user);
      onClose();
    } else {
      setError(res?.error || 'Registration failed.');
    }
  };

  // --- LOGIN: Direct Email + Password ---
  const handleLogin = async (evt) => {
    evt.preventDefault();
    setError('');

    if (!email || !email.includes('@')) return setError('Please enter a valid email address.');
    if (!password) return setError('Please enter your password.');

    setLoading(true);
    const res = await store.login(email, password);
    setLoading(false);

    if (res && res.success) {
      if (onSuccess) onSuccess(res.user);
      onClose();
    } else {
      setError(res?.error || 'Invalid email or password.');
    }
  };

  // --- FORGOT PASSWORD STEP 1: Request Reset OTP ---
  const handleForgotSendOtp = async (evt) => {
    evt.preventDefault();
    setError('');

    if (!email || !email.includes('@')) return setError('Please enter your registered email address.');

    setLoading(true);
    const res = await store.sendEmailOtp(email);
    setLoading(false);

    if (res && res.success) {
      setStep('forgot_otp');
    } else {
      setError(res?.error || 'Failed to send OTP.');
    }
  };

  // --- FORGOT PASSWORD STEP 2: Verify Reset OTP ---
  const handleForgotVerifyOtp = async (evt) => {
    evt.preventDefault();
    setError('');

    if (!otpInput || otpInput.trim().length < 6) return setError('Please enter the 6-digit OTP code.');

    setLoading(true);
    const res = await store.verifyEmailOtp(email, otpInput);
    setLoading(false);

    if (res && res.success) {
      setStep('forgot_password');
    } else {
      setError(res?.error || 'Invalid 6-digit OTP code.');
    }
  };

  // --- FORGOT PASSWORD STEP 3: Complete Password Reset ---
  const handleForgotComplete = async (evt) => {
    evt.preventDefault();
    setError('');

    if (password.length < 4) return setError('Password must be at least 4 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    const res = await store.resetPassword(email, password);
    if (res && res.success) {
      const loginRes = await store.login(email, password);
      setLoading(false);
      if (loginRes && loginRes.success) {
        if (onSuccess) onSuccess(loginRes.user);
        onClose();
      }
    } else {
      setLoading(false);
      setError(res?.error || 'Failed to update password.');
    }
  };

  const handleOpenGooglePicker = () => {
    setError('');
    setShowGooglePicker(true);
  };

  const handleSelectGoogleAccount = async (selectedEmail, selectedName) => {
    setLoading(true);
    setError('');
    const res = await store.loginWithGoogle(selectedEmail, selectedName);
    setLoading(false);
    if (res && res.success) {
      if (res.user && onSuccess) onSuccess(res.user);
      onClose();
    } else {
      setError(res?.error || 'Google Sign-In failed. Please try again.');
    }
  };

  const inputClass = "w-full bg-[#060911] border border-[#1A2640] text-white placeholder:text-stone-500 rounded-xl px-3.5 py-2.5 text-xs focus:border-[#3874FF] focus:ring-2 focus:ring-[#0052FF]/30 focus:outline-none transition-all";

  return e('div', { className: "fixed inset-0 bg-[#060911]/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in" },
    e('div', { className: "bg-[#0C1220] border border-[#1A2640] rounded-3xl max-w-md w-full p-6 shadow-2xl glow-cobalt relative overflow-y-auto max-h-[92vh] modal-enter text-white" },
      
      /* Top Cobalt-Acid Neon Gradient Bar */
      e('div', { className: "absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0052FF] via-[#3874FF] to-[#CCFF00]" }),
      
      /* Ambient Background Orb */
      e('div', { className: "absolute -top-20 -right-20 w-44 h-44 bg-[#0052FF]/20 rounded-full blur-3xl pointer-events-none animate-float" }),

      /* Back Arrow Button (Top Left) */
      (mode !== 'login' || step !== 'login_form' || showGooglePicker) && e('button', {
        onClick: handleBackClick,
        className: "absolute top-4 left-4 p-1.5 rounded-full text-stone-400 hover:text-[#CCFF00] hover:bg-[#111A2E] border border-transparent hover:border-[#1A2640] transition-all flex items-center justify-center z-10 cursor-pointer",
        title: "Go back"
      }, e(Icon, { name: "ChevronLeft", className: "w-5 h-5" })),

      e('button', {
        onClick: onClose,
        className: "absolute top-4 right-4 p-1.5 rounded-full text-stone-400 hover:text-white hover:bg-[#111A2E] border border-transparent hover:border-[#1A2640] transition-all z-10 cursor-pointer"
      }, e(Icon, { name: "X", className: "w-5 h-5" })),

      /* ------------------------------------------------------------- */
      /* GOOGLE ACCOUNT SELECTOR SCREEN                                */
      /* ------------------------------------------------------------- */
      showGooglePicker ? e('div', { className: "space-y-4 pt-2 animate-in relative z-10" },
        e('div', { className: "text-center pb-3 border-b border-[#1A2640]" },
          e('svg', { className: "w-8 h-8 mx-auto mb-2", viewBox: "0 0 24 24" },
            e('path', { fill: "#4285F4", d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" }),
            e('path', { fill: "#34A853", d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" }),
            e('path', { fill: "#FBBC05", d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" }),
            e('path', { fill: "#EA4335", d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" })
          ),
          e('h4', { className: "font-display font-extrabold text-xl text-white" }, 'Choose a Google Account'),
          e('p', { className: "text-xs text-stone-400 mt-0.5" }, 'to sign in & continue to Student Shop')
        ),

        error && e('div', { className: "bg-rose-950/60 border border-rose-500/50 text-rose-300 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 mb-2" },
          e(Icon, { name: "AlertCircle", className: "w-4 h-4 shrink-0 text-rose-400" }),
          e('span', null, error)
        ),

        loading ? e('div', { className: "py-8 text-center space-y-3" },
          e('div', { className: "w-8 h-8 border-3 border-[#CCFF00] border-t-transparent rounded-full animate-spin mx-auto" }),
          e('p', { className: "text-xs font-semibold text-[#CCFF00]" }, 'Connecting to Google Account...')
        ) : e('div', { className: "space-y-2.5" },
          
          /* Saved Account 1 */
          e('button', {
            type: "button",
            onClick: () => handleSelectGoogleAccount('pulianil72@gmail.com', 'pulianil72@gmail.com'),
            className: "w-full text-left p-3 rounded-xl border border-[#1A2640] bg-[#060911] hover:border-[#3874FF] hover:bg-[#111A2E] transition-all flex items-center gap-3 group shadow-sm hover:-translate-y-0.5 cursor-pointer"
          },
            e('div', { className: "w-9 h-9 rounded-full bg-[#0052FF] border border-[#CCFF00] text-white font-bold flex items-center justify-center text-xs shadow-xs" }, 'PA'),
            e('div', { className: "flex-1 min-w-0" },
              e('div', { className: "font-bold text-xs text-white group-hover:text-[#CCFF00] truncate transition-colors" }, 'pulianil72@gmail.com'),
              e('div', { className: "text-[11px] text-stone-400 truncate" }, 'Verified Student Account')
            ),
            e(Icon, { name: "ChevronRight", className: "w-4 h-4 text-stone-500 group-hover:text-[#CCFF00] group-hover:translate-x-0.5 transition-all" })
          ),

          /* Saved Account 2 */
          e('button', {
            type: "button",
            onClick: () => handleSelectGoogleAccount('anil.rvrjc@gmail.com', 'anil.rvrjc@gmail.com'),
            className: "w-full text-left p-3 rounded-xl border border-[#1A2640] bg-[#060911] hover:border-[#3874FF] hover:bg-[#111A2E] transition-all flex items-center gap-3 group shadow-sm hover:-translate-y-0.5 cursor-pointer"
          },
            e('div', { className: "w-9 h-9 rounded-full bg-[#CCFF00] text-[#060911] font-black flex items-center justify-center text-xs shadow-xs" }, 'AR'),
            e('div', { className: "flex-1 min-w-0" },
              e('div', { className: "font-bold text-xs text-white group-hover:text-[#CCFF00] truncate transition-colors" }, 'anil.rvrjc@gmail.com'),
              e('div', { className: "text-[11px] text-stone-400 truncate" }, 'RVR & JC College Account')
            ),
            e(Icon, { name: "ChevronRight", className: "w-4 h-4 text-stone-500 group-hover:text-[#CCFF00] group-hover:translate-x-0.5 transition-all" })
          ),

          /* Option 3: Custom Google Account */
          !showCustomInput ? e('button', {
            type: "button",
            onClick: () => setShowCustomInput(true),
            className: "w-full text-left p-3 rounded-xl border border-dashed border-[#24355A] hover:border-[#CCFF00] hover:bg-[#111A2E] transition-all flex items-center gap-3 text-stone-300 hover:text-white font-semibold text-xs bg-[#060911]/60 cursor-pointer"
          },
            e(Icon, { name: "Plus", className: "w-4 h-4 text-[#CCFF00]" }),
            e('span', null, 'Use another Google account')
          ) : e('form', {
            onSubmit: (evt) => {
              evt.preventDefault();
              if (customEmail && customEmail.includes('@')) {
                handleSelectGoogleAccount(customEmail, customEmail);
              }
            },
            className: "p-3.5 rounded-xl border border-[#0052FF] bg-[#0052FF]/10 space-y-2.5 animate-in"
          },
            e('label', { className: "block text-xs font-semibold text-blue-300" }, 'Enter your Google Email Address'),
            e('input', {
              type: "email",
              required: true,
              autoFocus: true,
              value: customEmail,
              onChange: (evt) => setCustomEmail(evt.target.value),
              placeholder: "e.g. yourname@gmail.com",
              className: inputClass
            }),
            e('button', {
              type: "submit",
              className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-2.5 rounded-xl text-xs shadow-md transition-all shimmer-btn cursor-pointer"
            }, 'Sign In with Selected Google Account')
          )
        ),

        e('p', { className: "text-[10px] text-stone-500 text-center leading-relaxed pt-2" },
          'To continue, Google will share your name, email address, language preference, and profile picture with Student Shop.'
        )
      ) : e(React.Fragment, null,

        /* Title Header */
        e('div', { className: "text-center mt-2 mb-6 relative z-10" },
          e('div', { className: "w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0052FF] to-[#060911] border border-[#3874FF] text-[#CCFF00] font-display font-black text-2xl flex items-center justify-center mx-auto mb-3 shadow-lg glow-cobalt" }, 'SS'),
          e('h3', { className: "font-display font-black text-2xl text-white tracking-tight" },
            mode === 'login' && 'Welcome Back',
            mode === 'signup' && (step === 'signup_password' ? 'Set Up Your Password' : 'Create Student Account'),
            mode === 'forgot' && 'Reset Password'
          ),
          e('p', { className: "text-xs text-stone-400 mt-1" },
            mode === 'login' && 'Enter your email & password to log in',
            mode === 'signup' && (
              step === 'signup_details' ? 'Enter student details to receive email OTP' :
              step === 'signup_otp' ? `Enter 6-digit OTP code sent to ${email}` :
              'Create a password for returning logins'
            ),
            mode === 'forgot' && (
              step === 'forgot_email' ? 'Enter email to receive reset OTP' :
              step === 'forgot_otp' ? `Enter 6-digit OTP code sent to ${email}` :
              'Enter your new password'
            )
          )
        ),

        error && e('div', { className: "bg-rose-950/60 border border-rose-500/50 text-rose-300 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 mb-4 animate-in relative z-10" },
          e(Icon, { name: "AlertCircle", className: "w-4 h-4 shrink-0 text-rose-400" }),
          e('span', null, error)
        ),

        /* MODE 1: LOG IN */
        mode === 'login' && e('div', { className: "relative z-10" },
          e('button', {
            type: "button",
            onClick: handleOpenGooglePicker,
            className: "w-full bg-[#060911] hover:bg-[#111A2E] text-white border border-[#1A2640] hover:border-[#3874FF] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all mb-4 cursor-pointer"
          },
            e('svg', { className: "w-4 h-4", viewBox: "0 0 24 24" },
              e('path', { fill: "#4285F4", d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" }),
              e('path', { fill: "#34A853", d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" }),
              e('path', { fill: "#FBBC05", d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" }),
              e('path', { fill: "#EA4335", d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" })
            ),
            e('span', null, 'Continue with Google')
          ),

          e('div', { className: "relative my-4 text-center" },
            e('div', { className: "absolute inset-0 flex items-center" }, e('div', { className: "w-full border-t border-[#1A2640]" })),
            e('span', { className: "relative bg-[#0C1220] px-3 text-[11px] font-semibold text-stone-400 uppercase tracking-wider" }, 'or email & password')
          ),

          e('form', { onSubmit: handleLogin, className: "space-y-3.5" },
            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1.5" }, 'Email Address'),
              e('input', {
                type: "email",
                required: true,
                value: email,
                onChange: (evt) => setEmail(evt.target.value),
                placeholder: "e.g. rahul@gmail.com or student@college.edu.in",
                className: inputClass
              })
            ),

            e('div', null,
              e('div', { className: "flex items-center justify-between mb-1.5" },
                e('label', { className: "block text-xs font-semibold text-stone-300" }, 'Password'),
                e('button', {
                  type: "button",
                  onClick: () => switchMode('forgot'),
                  className: "text-[11px] font-bold text-[#CCFF00] hover:underline cursor-pointer"
                }, 'Forgot Password?')
              ),
              e('input', {
                type: "password",
                required: true,
                value: password,
                onChange: (evt) => setPassword(evt.target.value),
                placeholder: "••••••••",
                className: inputClass
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading,
              className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#CCFF00]/20 hover:shadow-[#CCFF00]/40 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shimmer-btn cursor-pointer uppercase tracking-wider"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#060911] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Signing in...'))
                : e('span', null, 'Log In to Student Shop')
            )
          ),

          e('div', { className: "text-center mt-5 text-xs text-stone-400" },
            "Don't have an account? ",
            e('button', {
              onClick: () => switchMode('signup'),
              className: "font-bold text-[#CCFF00] hover:underline cursor-pointer"
            }, 'Sign up')
          )
        ),

        /* MODE 2: SIGN UP */
        mode === 'signup' && e('div', { className: "relative z-10" },
          step === 'signup_details' && e('form', { onSubmit: handleSignupSendOtp, className: "space-y-3" },
            e('div', { className: "bg-[#0052FF]/15 border border-[#0052FF]/40 rounded-xl px-3 py-2 text-[11px] text-blue-200 flex items-center gap-2" },
              e(Icon, { name: "User", className: "w-3.5 h-3.5 text-[#CCFF00] shrink-0" }),
              e('span', null, 'Your verified email address will be used as your Student Shop profile name.')
            ),

            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Email Address'),
              e('input', {
                type: "email",
                required: true,
                value: email,
                onChange: (evt) => setEmail(evt.target.value),
                placeholder: "e.g. rahul@gmail.com or student@college.edu.in",
                className: inputClass
              })
            ),

            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Your College Name'),
              e('input', {
                type: "text",
                required: true,
                value: collegeName,
                onChange: (evt) => setCollegeName(evt.target.value),
                placeholder: "e.g. R.V.R. & J.C. College of Engineering",
                className: inputClass
              })
            ),

            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Enter Roll No / Reg No.'),
              e('input', {
                type: "text",
                required: true,
                value: rollNo,
                onChange: (evt) => setRollNo(evt.target.value),
                placeholder: "e.g. 211421104085 / Y21CS042",
                className: inputClass
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading,
              className: "w-full bg-[#0052FF] hover:bg-[#2563EB] text-white font-bold py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#0052FF]/30 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shimmer-btn cursor-pointer"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Sending Email OTP...'))
                : e('span', null, 'Send 6-Digit Verification OTP')
            ),

            e('div', { className: "text-center mt-4 text-xs text-stone-400" },
              "Already have an account? ",
              e('button', {
                onClick: () => switchMode('login'),
                className: "font-bold text-[#CCFF00] hover:underline cursor-pointer"
              }, 'Log in')
            )
          ),

          step === 'signup_otp' && e('form', { onSubmit: handleSignupVerifyOtp, className: "space-y-4 animate-in" },
            e('div', { className: "bg-[#0052FF]/15 border border-[#0052FF]/50 p-3.5 rounded-xl text-center space-y-1" },
              e('div', { className: "text-xs font-bold text-blue-300 flex items-center justify-center gap-1.5" },
                e(Icon, { name: "Mail", className: "w-4 h-4 text-[#CCFF00]" }),
                '6-Digit OTP Sent to Email Inbox'
              ),
              e('div', { className: "text-[11px] text-stone-300" },
                `Please check your inbox or spam folder for `, e('strong', { className: "text-white" }, email)
              ),
              e('div', { className: "text-[10px] text-stone-400" }, 'OTP valid for 5 minutes. Enter the 6-digit code below.')
            ),

            e('div', { className: "space-y-1.5" },
              e('label', { className: "block text-xs font-semibold text-stone-300 text-center uppercase tracking-wider" }, 'Enter 6-Digit OTP Code'),
              e('input', {
                type: "text",
                maxLength: 6,
                required: true,
                autoFocus: true,
                value: otpInput,
                onChange: (evt) => setOtpInput(evt.target.value),
                placeholder: "123456",
                className: "w-full bg-[#060911] border-2 border-[#0052FF] text-[#CCFF00] rounded-xl px-3 py-3 text-center text-2xl font-mono tracking-widest font-black focus:border-[#CCFF00] focus:ring-2 focus:ring-[#CCFF00]/30 focus:outline-none transition-all"
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading || otpInput.length < 6,
              className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#CCFF00]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shimmer-btn cursor-pointer"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#060911] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Verifying OTP...'))
                : e('span', null, 'Verify OTP & Set Up Password →')
            ),

            e('div', { className: "text-center pt-2 border-t border-[#1A2640] flex items-center justify-between text-xs" },
              e('button', {
                type: "button",
                onClick: () => setStep('signup_details'),
                className: "text-stone-400 hover:text-white font-semibold cursor-pointer"
              }, '← Edit Details'),

              e('button', {
                type: "button",
                onClick: async () => {
                  const res = await store.sendEmailOtp(email);
                  if (res && res.success) setError('');
                },
                className: "text-[#CCFF00] font-bold hover:underline cursor-pointer"
              }, 'Resend OTP Code')
            )
          ),

          step === 'signup_password' && e('form', { onSubmit: handleSignupComplete, className: "space-y-3.5 animate-in" },
            e('div', { className: "bg-[#CCFF00]/15 border border-[#CCFF00]/40 p-3 rounded-xl text-center text-xs text-[#CCFF00] font-bold" },
              '🎉 Email Verified! Now set up a password for returning logins.'
            ),

            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Create Password'),
              e('input', {
                type: "password",
                required: true,
                autoFocus: true,
                value: password,
                onChange: (evt) => setPassword(evt.target.value),
                placeholder: "•••••••• (min 4 characters)",
                className: inputClass
              })
            ),

            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Confirm Password'),
              e('input', {
                type: "password",
                required: true,
                value: confirmPassword,
                onChange: (evt) => setConfirmPassword(evt.target.value),
                placeholder: "Re-enter your password",
                className: inputClass
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading || !password || password !== confirmPassword,
              className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#CCFF00]/25 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shimmer-btn cursor-pointer"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#060911] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Saving Account...'))
                : e('span', null, 'Complete Registration & Sign In')
            )
          )
        ),

        /* MODE 3: FORGOT PASSWORD */
        mode === 'forgot' && e('div', { className: "relative z-10" },
          step === 'forgot_email' && e('form', { onSubmit: handleForgotSendOtp, className: "space-y-3.5" },
            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1.5" }, 'Registered Email Address'),
              e('input', {
                type: "email",
                required: true,
                value: email,
                onChange: (evt) => setEmail(evt.target.value),
                placeholder: "e.g. rahul@gmail.com",
                className: inputClass
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading,
              className: "w-full bg-[#0052FF] hover:bg-[#2563EB] text-white font-bold py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#0052FF]/30 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shimmer-btn cursor-pointer"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Sending Reset OTP...'))
                : e('span', null, 'Send Password Reset OTP')
            ),

            e('div', { className: "text-center mt-4 text-xs" },
              e('button', {
                type: "button",
                onClick: () => switchMode('login'),
                className: "text-stone-400 hover:text-white font-semibold cursor-pointer"
              }, '← Back to Login')
            )
          ),

          step === 'forgot_otp' && e('form', { onSubmit: handleForgotVerifyOtp, className: "space-y-4 animate-in" },
            e('div', { className: "bg-[#0052FF]/15 border border-[#0052FF]/50 p-3.5 rounded-xl text-center space-y-1" },
              e('div', { className: "text-xs font-bold text-blue-300 flex items-center justify-center gap-1.5" },
                e(Icon, { name: "Mail", className: "w-4 h-4 text-[#CCFF00]" }),
                'Password Reset OTP Sent'
              ),
              e('div', { className: "text-[11px] text-stone-300" },
                `Check email inbox for `, e('strong', { className: "text-white" }, email)
              )
            ),

            e('div', { className: "space-y-1.5" },
              e('label', { className: "block text-xs font-semibold text-stone-300 text-center uppercase tracking-wider" }, 'Enter 6-Digit OTP Code'),
              e('input', {
                type: "text",
                maxLength: 6,
                required: true,
                autoFocus: true,
                value: otpInput,
                onChange: (evt) => setOtpInput(evt.target.value),
                placeholder: "123456",
                className: "w-full bg-[#060911] border-2 border-[#0052FF] text-[#CCFF00] rounded-xl px-3 py-3 text-center text-2xl font-mono tracking-widest font-black focus:border-[#CCFF00] focus:ring-2 focus:ring-[#CCFF00]/30 focus:outline-none transition-all"
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading || otpInput.length < 6,
              className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#CCFF00]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shimmer-btn cursor-pointer"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#060911] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Verifying OTP...'))
                : e('span', null, 'Verify OTP & Reset Password')
            )
          ),

          step === 'forgot_password' && e('form', { onSubmit: handleForgotComplete, className: "space-y-3.5 animate-in" },
            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Enter New Password'),
              e('input', {
                type: "password",
                required: true,
                autoFocus: true,
                value: password,
                onChange: (evt) => setPassword(evt.target.value),
                placeholder: "•••••••• (min 4 characters)",
                className: inputClass
              })
            ),

            e('div', null,
              e('label', { className: "block text-xs font-semibold text-stone-300 mb-1" }, 'Confirm New Password'),
              e('input', {
                type: "password",
                required: true,
                value: confirmPassword,
                onChange: (evt) => setConfirmPassword(evt.target.value),
                placeholder: "Re-enter new password",
                className: inputClass
              })
            ),

            e('button', {
              type: "submit",
              disabled: loading || !password || password !== confirmPassword,
              className: "w-full bg-[#CCFF00] hover:bg-[#B5E600] text-[#060911] font-black py-3 px-4 rounded-xl text-xs shadow-lg shadow-[#CCFF00]/25 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 shimmer-btn cursor-pointer"
            },
              loading 
                ? e(React.Fragment, null, e('div', { className: "w-3.5 h-3.5 border-2 border-[#060911] border-t-transparent rounded-full animate-spin" }), e('span', null, 'Updating Password...'))
                : e('span', null, 'Update Password & Sign In')
            )
          )
        )
      )
    )
  );
};
