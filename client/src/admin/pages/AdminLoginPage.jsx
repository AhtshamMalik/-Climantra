import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function AdminLoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/admin';

  const [mode, setMode] = useState('login'); // login | reset-request | reset-confirm
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (user) {
    return <Navigate to={from} replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await api.post('/auth/reset-password/request', { email });
      setInfo(res.message + (res.devResetToken ? ` Dev Token: ${res.devResetToken}` : ''));
      if (res.devResetToken) setResetToken(res.devResetToken);
      setMode('reset-confirm');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await api.post('/auth/reset-password/confirm', { email, token: resetToken, newPassword });
      setInfo(res.message);
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#294145] via-[#203539] to-[#101010] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-7 sm:p-9">
        <div className="text-center mb-7">
          <img
            src="/uploads/original/climantra-removebg-preview-150x150.png"
            alt="Climantra"
            className="h-16 w-auto mx-auto mb-3 object-contain"
          />
          <h1 className="font-heading text-3xl font-semibold text-[#294145]">Climantra CMS</h1>
          <p className="text-xs text-[#666666] mt-1">
            {mode === 'login' ? 'Sign in to manage website content and pages' : 'Secure Admin Password Reset'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}
        {info && (
          <div className="mb-4 p-3 rounded-xl bg-[#F4F9F0] border border-[#6EA343]/40 text-xs text-[#286E2D] break-all">
            {info}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#294145] mb-1">Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@climantra.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#294145] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="climantra-btn w-full !rounded-xl py-3">
              {loading ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('reset-request');
                  setError('');
                }}
                className="text-[#6EA343] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
              <Link to="/" className="text-gray-500 hover:text-[#294145] inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to site
              </Link>
            </div>
          </form>
        )}

        {mode === 'reset-request' && (
          <form onSubmit={handleResetRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#294145] mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
              />
            </div>
            <button type="submit" disabled={loading} className="climantra-btn w-full !rounded-xl">
              {loading ? 'Generating Token...' : 'Request Reset Token'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-xs text-gray-500 hover:text-[#294145] cursor-pointer"
            >
              Return to Sign In
            </button>
          </form>
        )}

        {mode === 'reset-confirm' && (
          <form onSubmit={handleResetConfirm} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#294145] mb-1">Reset Token</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#294145] mb-1">New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <button type="submit" disabled={loading} className="climantra-btn w-full !rounded-xl">
              {loading ? 'Resetting...' : 'Confirm Password Reset'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-xs text-gray-500 hover:text-[#294145] cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
