import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, ArrowRight, Globe } from 'lucide-react';
import type { AppMode, LanguageCode } from '../types';
import { getTranslations, localizeFirebaseAuthError } from '../lib/i18n';
import {
  loginWithEmail,
  registerWithEmail,
  requestPasswordReset,
  signInWithGoogleAccount,
} from '../lib/firebase';

interface AuthViewProps {
  appMode: AppMode;
  language: LanguageCode;
  initialAuthError?: string;
  onLanguageChange: (lang: LanguageCode) => void;
  onEnterDemo: () => void;
  onGoogleAuthenticated: (accessToken: string | null) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  appMode,
  language,
  initialAuthError = '',
  onLanguageChange,
  onEnterDemo,
  onGoogleAuthenticated,
}) => {
  const t = getTranslations(language);
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [gdprConsent, setGdprConsent] = useState(false);
  const [errorCode, setErrorCode] = useState<string>('');
  const [infoKey, setInfoKey] = useState<'reset' | 'register' | ''>('');
  const [loading, setLoading] = useState(false);

  // Recompute displayed error/info dynamically on language switch if using coded keys
  const resolvedError =
    errorCode === 'missingEmail'
      ? t.errMissingEmail
      : errorCode === 'invalidCredentialsInput'
        ? t.errInvalidCredentialsInput
        : errorCode === 'gdprRequired'
          ? t.gdprRequiredError
          : errorCode || initialAuthError;

  const resolvedInfo =
    infoKey === 'reset'
      ? t.resetSentMsg
      : infoKey === 'register'
        ? t.registerVerificationSentMsg
        : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode('');
    setInfoKey('');

    if (mode === 'forgot') {
      if (!email.trim()) {
        setErrorCode('missingEmail');
        return;
      }
      setLoading(true);
      try {
        await requestPasswordReset(email.trim(), language);
        setInfoKey('reset');
      } catch (err) {
        setErrorCode(localizeFirebaseAuthError(err, t, t.errResetFailed));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim() || password.length < 6) {
      setErrorCode('invalidCredentialsInput');
      return;
    }

    if (mode === 'register' && !gdprConsent) {
      setErrorCode('gdprRequired');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(
          email.trim(),
          password,
          name.trim() || email.split('@')[0],
          language,
        );
        setInfoKey('register');
      } else {
        await loginWithEmail(email.trim(), password);
      }
    } catch (err) {
      setErrorCode(localizeFirebaseAuthError(err, t, t.errAuthFailed));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrorCode('');
    setInfoKey('');
    setLoading(true);
    try {
      const res = await signInWithGoogleAccount();
      if (res.status === 'authenticated') {
        onGoogleAuthenticated(res.accessToken);
      }
    } catch (err) {
      setErrorCode(localizeFirebaseAuthError(err, t, t.errGoogleAuthFailed));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {appMode === 'demo' && (
        <div className="bg-slate-900 text-slate-200 text-xs py-2 px-4 text-center border-b border-slate-800">
          <span>{t.demoBanner}</span>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Editorial Summary */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-slate-900 text-slate-100 rounded-2xl p-8 lg:p-10 border border-slate-800">
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <span className="font-display text-xl font-bold tracking-tight text-white">
                  EuroLedger
                </span>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <select
                    aria-label={t.languageSelectLabel}
                    value={language}
                    onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                    className="bg-slate-800 text-slate-200 text-xs rounded-md px-2 py-1 border border-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-400"
                  >
                    <option value="pt">Português</option>
                    <option value="fr">Français</option>
                    <option value="en">English</option>
                    <option value="es">Español</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-4">
                <p className="text-xs font-medium text-indigo-300">
                  {t.heroGdprBadge}
                </p>
                <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
                  {t.heroHeadline}
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                  {t.appTagline}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-xs text-slate-300">
                <div>
                  <p className="font-semibold text-white">{t.featureNativeTitle}</p>
                  <p className="text-slate-400 mt-1">{t.featureNativeDesc}</p>
                </div>
                <div>
                  <p className="font-semibold text-white">{t.featureEmailTitle}</p>
                  <p className="text-slate-400 mt-1">{t.featureEmailDesc}</p>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/src/assets/images/avatar_executive_user_1794925551074.jpg"
                  alt={t.demoAvatarAlt}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
                />
                <div className="text-xs min-w-0">
                  <p className="font-medium text-white truncate">{t.demoPersonaName}</p>
                  <p className="text-slate-400 break-words">{t.demoPersonaMeta}</p>
                </div>
              </div>
              {appMode === 'demo' && (
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.demoEnterBtn}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Right Auth Form */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-8 lg:p-10 border border-slate-200 dark:border-slate-800 flex flex-col justify-center">
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {mode === 'login' ? t.loginTitle : mode === 'register' ? t.registerTitle : t.forgotTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t.authSubtitle}
                </p>
              </div>

              {mode !== 'forgot' && (
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setErrorCode(''); setInfoKey(''); }}
                    className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      mode === 'login'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.signInBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode('register'); setErrorCode(''); setInfoKey(''); }}
                    className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      mode === 'register'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.signUpBtn}
                  </button>
                </div>
              )}

              {resolvedError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {resolvedError}
                </div>
              )}

              {resolvedInfo && (
                <div role="status" className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
                  {resolvedInfo}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {t.nameLabel}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.namePlaceholder}
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t.passwordLabel}
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => { setMode('forgot'); setErrorCode(''); setInfoKey(''); }}
                          className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
                        >
                          {t.forgotLink}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
                      />
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gdprConsent}
                      onChange={(e) => setGdprConsent(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t.gdprConsentLabel}
                    </span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-500 disabled:opacity-60 transition-colors"
                >
                  {loading
                    ? t.processingBtn
                    : mode === 'login'
                      ? t.signInBtn
                      : mode === 'register'
                        ? t.signUpBtn
                        : t.sendResetBtn}
                </button>
              </form>

              {mode === 'forgot' ? (
                <button
                  type="button"
                  onClick={() => { setMode('login'); setErrorCode(''); setInfoKey(''); }}
                  className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:underline"
                >
                  {t.backToLogin}
                </button>
              ) : (
                <>
                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    <span className="flex-shrink mx-3 text-xs text-slate-400">{t.orDivider}</span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  </div>

                  {/* Official Google Sign-In button styling */}
                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                    <span>{t.googleBtn}</span>
                  </button>
                </>
              )}

              <div className="pt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t.gdprStorageFooter}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
