import React, { useState, useEffect } from 'react';
import { Icon } from './Icons.js';
import { CAMPUSES } from '../seedData.js';
import {
  sendAuthOtp,
  registerUser,
  loginUser,
  resetUserPassword
} from '../store.js';

const e = React.createElement;

export const AuthModal = ({ isOpen, initialMode = 'login', onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeName, setCollegeName] = useState(CAMPUSES[0].name);
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpMeta, setOtpMeta] = useState(null); // { token, expiresAt, email }
  const [loading, setLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode || 'login');
      setError('');
      setInfo('');
      setPassword('');
      setOtp('');
      setOtpMeta(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const switchMode = next => {
    setMode(next);
    setError('');
    setInfo('');
    setOtp('');
    setOtpMeta(null);
  };

  const handleSendOtp = async () => {
    setError('');
    setInfo('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address first.');
      return;
    }

    setOtpSending(true);
    try {
      const purpose = mode === 'reset' ? 'reset' : 'register';
      const data = await sendAuthOtp({ email: cleanEmail, purpose });
      setOtpMeta({ token: data.token, expiresAt: data.expiresAt, email: cleanEmail });
      setInfo('Verification code sent! Check your email inbox (valid for 5 minutes).');
    } catch (err) {
      setError(err.message || 'Unable to send verification code.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();

      if (mode === 'login') {
        const res = await loginUser({ email: cleanEmail, password });
        onLoginSuccess(res.user, res.redirectTo);
        return;
      }

      if (mode === 'register') {
        if (!otpMeta || otpMeta.email !== cleanEmail) {
          throw new Error('Please click "Send OTP" and enter the email verification code.');
        }
        const res = await registerUser({
          name: name.trim(),
          email: cleanEmail,
          phone: phone.trim(),
          college_name: collegeName.trim(),
          password,
          otp: otp.trim(),
          token: otpMeta.token,
          expiresAt: otpMeta.expiresAt
        });
        onLoginSuccess(res.user, res.redirectTo);
        return;
      }

      if (mode === 'reset') {
        if (!otpMeta || otpMeta.email !== cleanEmail) {
          throw new Error('Please send a verification code to your email first.');
        }
        await resetUserPassword({
          email: cleanEmail,
          newPassword: password,
          otp: otp.trim(),
          token: otpMeta.token,
          expiresAt: otpMeta.expiresAt
        });
        setPassword('');
        setOtp('');
        setOtpMeta(null);
        setMode('login');
        setInfo('Password updated! Please log in with your new password.');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return e('div', {
    className: 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4',
    onClick: ev => {
      if (ev.target === ev.currentTarget) onClose();
    }
  },
    e('div', { className: 'w-full max-w-md bg-[#0C1220] border border-[#0052FF]/50 glow-cobalt rounded-2xl p-6 shadow-2xl modal-enter max-h-[92vh] overflow-y-auto' },
      e('div', { className: 'flex items-center justify-between mb-5' },
        e('div', null,
          e('h2', { className: 'font-display font-bold text-xl text-white' },
            mode === 'login' ? 'Sign In' : mode === 'register' ? 'Student Registration' : 'Reset Password'
          ),
          e('p', { className: 'text-xs text-slate-400 mt-0.5' },
            mode === 'login'
              ? 'Enter your email and password to continue'
              : mode === 'register'
                ? 'Create a verified student marketplace account'
                : 'Reset your student account password'
          )
        ),
        e('button', {
          type: 'button',
          onClick: onClose,
          className: 'p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A2640]'
        }, e(Icon, { name: 'X', className: 'w-5 h-5' }))
      ),

      // Tabs (Login / Student Registration only — no admin registration tab)
      mode !== 'reset' ? e('div', { className: 'grid grid-cols-2 gap-1.5 bg-[#060911] p-1 rounded-xl border border-[#1A2640] mb-5' },
        e('button', {
          type: 'button',
          onClick: () => switchMode('login'),
          className: `py-2 rounded-lg text-xs font-bold transition-colors ${
            mode === 'login' ? 'bg-[#0052FF] text-white' : 'text-slate-400 hover:text-white'
          }`
        }, 'Login'),
        e('button', {
          type: 'button',
          onClick: () => switchMode('register'),
          className: `py-2 rounded-lg text-xs font-bold transition-colors ${
            mode === 'register' ? 'bg-[#CCFF00] text-[#060911]' : 'text-slate-400 hover:text-white'
          }`
        }, 'Register')
      ) : null,

      error ? e('div', { className: 'mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 font-medium' }, error) : null,
      info ? e('div', { className: 'mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-medium' }, info) : null,

      e('form', { onSubmit: handleSubmit, className: 'space-y-3.5' },
        mode === 'register' ? e(React.Fragment, null,
          e('div', null,
            e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Full Name'),
            e('input', {
              type: 'text',
              required: true,
              value: name,
              onChange: ev => setName(ev.target.value),
              placeholder: 'e.g. Rahul Sharma',
              className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-sm text-white outline-none'
            })
          ),
          e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Phone Number'),
              e('input', {
                type: 'tel',
                required: true,
                value: phone,
                onChange: ev => setPhone(ev.target.value),
                placeholder: '9876543210',
                className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-sm text-white outline-none'
              })
            ),
            e('div', null,
              e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'College Name'),
              e('select', {
                value: collegeName,
                onChange: ev => setCollegeName(ev.target.value),
                className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-sm text-white outline-none'
              },
                CAMPUSES.map(c => e('option', { key: c.id, value: c.name }, c.name)),
                e('option', { value: 'Other College' }, 'Other College')
              )
            )
          )
        ) : null,

        e('div', null,
          e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, 'Email Address'),
          e('div', { className: 'flex gap-2' },
            e('input', {
              type: 'email',
              required: true,
              value: email,
              onChange: ev => setEmail(ev.target.value),
              placeholder: 'name@college.edu',
              className: 'flex-1 bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-sm text-white outline-none'
            }),
            mode !== 'login' ? e('button', {
              type: 'button',
              disabled: otpSending,
              onClick: handleSendOtp,
              className: 'px-3 py-2 rounded-lg bg-[#0052FF] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-bold text-white flex-shrink-0'
            }, otpSending ? 'Sending...' : 'Send OTP') : null
          )
        ),

        mode !== 'login' ? e('div', null,
          e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' }, '6-Digit Email OTP'),
          e('input', {
            type: 'text',
            required: true,
            maxLength: 6,
            value: otp,
            onChange: ev => setOtp(ev.target.value),
            placeholder: 'Enter code sent to email',
            className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-sm text-white outline-none tracking-widest'
          })
        ) : null,

        e('div', null,
          e('label', { className: 'block text-xs font-semibold text-slate-300 mb-1' },
            mode === 'reset' ? 'New Password (min 6 chars)' : 'Password'
          ),
          e('input', {
            type: 'password',
            required: true,
            minLength: 6,
            value: password,
            onChange: ev => setPassword(ev.target.value),
            placeholder: '••••••••',
            className: 'w-full bg-[#060911] border border-[#1A2640] focus:border-[#0052FF] rounded-lg px-3 py-2 text-sm text-white outline-none'
          })
        ),

        e('button', {
          type: 'submit',
          disabled: loading,
          className: 'w-full py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B5E600] disabled:opacity-60 text-[#060911] font-black text-sm transition-all shimmer-btn mt-2'
        }, loading
          ? 'Please wait...'
          : mode === 'login'
            ? 'Login'
            : mode === 'register'
              ? 'Verify & Create Student Account'
              : 'Update Password'
        ),

        mode === 'login' ? e('div', { className: 'text-center pt-1' },
          e('button', {
            type: 'button',
            onClick: () => switchMode('reset'),
            className: 'text-xs text-slate-400 hover:text-[#CCFF00]'
          }, 'Forgot password?')
        ) : mode === 'reset' ? e('div', { className: 'text-center pt-1' },
          e('button', {
            type: 'button',
            onClick: () => switchMode('login'),
            className: 'text-xs text-slate-400 hover:text-white'
          }, 'Back to Login')
        ) : null
      )
    )
  );
};
