/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { Key, Mail, ArrowRight, ArrowLeft, CheckCircle2, AlertTriangle, Facebook, Monitor } from 'lucide-react';
import { Level, Topic } from '../../shared/types';
import BrandLogo from './BrandLogo';
import { isNativePlatform } from '../services/apiBase';
import LandingPage from './landing/LandingPage';
import PlacementExperience from './PlacementExperience';
import { duration, ease, spring, travel } from '../lib/motion';
import {
  IRTItem,
  ResponseRecord,
  Domain,
  estimateAbility,
  estimateDomainAbility,
  selectNextItem,
  evaluatePlacement,
  reliability,
  tierForTheta,
  thetaToMastery,
  thetaToPercentile,
  probCorrect,
  itemInformation,
} from '../domain/irt';
import { ITEM_BANK } from '../domain/itemBank';
import { useAuth } from '../context/AuthContext';
import { initialConfirmationElsewhere, initialEmailConfirmation, initialPasswordRecovery, initialSocialCallback } from '../services/socialAuth';
// The paper-and-ink ground the sign-in, sign-up and placement screens stand on.
import '../styles/auth-ground.css';

interface WelcomeScreenProps {
  onLoginSuccess: (name: string, level: Level) => void;
  /** The form to open on, when the visitor asked for one from the landing page. */
  initialMode?: 'login' | 'register';
}

const DOMAINS: Domain[] = ['Algebra', 'Geometry', 'Combinatorics', 'Number Theory'];

export default function WelcomeScreen({ onLoginSuccess, initialMode }: WelcomeScreenProps) {
  const { signIn, signUp, resendConfirmation, signInWithSocial, authError, requestPasswordReset, updatePassword, recoveringPassword, completeOnboarding, status: authStatus, hasOnboarded, confirmedElsewhere, dismissConfirmedElsewhere } = useAuth();

  const [authMode, setAuthMode] = useState<'landing' | 'login' | 'register' | 'verify' | 'confirmed' | 'reset' | 'placement'>(() => {
    if (initialPasswordRecovery) return 'reset';
    if (initialConfirmationElsewhere) return 'confirmed';
    if (initialEmailConfirmation) return 'login';
    if (initialMode) return initialMode;
    return new URLSearchParams(window.location.search).get('auth') === 'signup' ? 'register' : 'landing';
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  // Disables the submit button for the duration of the request, so a double
  // click cannot fire two sign-ups for the same address.
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState(initialEmailConfirmation && !initialSocialCallback.error ? 'Your email has been confirmed. Sign in to continue.' : '');
  const [socialProvider, setSocialProvider] = useState<'google' | 'facebook' | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);
  /*
   * Kept in memory only while "Check your inbox" is showing, so this tab can
   * finish signing in by itself once the link is opened on another device.
   * It never touches storage and is dropped as soon as the screen changes.
   */
  const pendingCredentials = useRef<{ email: string; password: string } | null>(null);
  const [checkingConfirmation, setCheckingConfirmation] = useState(false);
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = window.setTimeout(() => setResendCountdown(seconds => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCountdown]);
  useEffect(() => {
    if (recoveringPassword && initialPasswordRecovery) { setAuthMode('reset'); setErrorMessage(''); }
    else if (authError) { setAuthMode('login'); setErrorMessage(authError); }
    else if (authStatus === 'authenticated' && !hasOnboarded && !recoveringPassword && !initialPasswordRecovery && new URLSearchParams(window.location.search).get('auth') !== 'signup') setAuthMode('placement');
  }, [authError, authStatus, hasOnboarded, recoveringPassword]);
  const handleSocialSignIn = async (provider: 'google' | 'facebook') => {
    if (submitting) return;
    setSubmitting(true); setSocialProvider(provider); setErrorMessage(''); setSuccessMessage('');
    const result = await signInWithSocial(provider);
    if (!result.ok) setErrorMessage(result.error ?? 'Could not start sign-in.');
    setSubmitting(false); setSocialProvider(null);
  };

  // Accounts live in Postgres. The browser holds only a signed session token,
  // which the server verifies on every request -- nothing here is a user store.
  //
  // One-time cleanup of the previous localStorage "user database", which held
  // plaintext passwords. Left behind it would be a standing exposure on every
  // shared device that ever ran the old build.
  useEffect(() => {
    localStorage.removeItem('calculix_registered_users');
  }, []);

  // --- Computerized Adaptive Test (CAT) state, driven by the 3PL IRT engine ---
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [currentItem, setCurrentItem] = useState<IRTItem>(() => {
    // Open at the item with maximum information at the population mean (theta = 0).
    return selectNextItem(ITEM_BANK, [], 0) || ITEM_BANK[0];
  });
  const [selectedAnswerIdx, setSelectedAnswerIdx] = useState<number | null>(null);
  const [theta, setTheta] = useState<number>(0.0);
  const [sem, setSem] = useState<number>(1.0);
  const [irtLog, setIrtLog] = useState<string[]>([
    '[IRT] 3PL engine initialized. Prior N(0,1), EAP estimation over 81 quadrature nodes.',
  ]);
  const [testCompleted, setTestCompleted] = useState<boolean>(false);
  const [calculatedLevel, setCalculatedLevel] = useState<Level>('Foundation');
  const [itemStartedAt, setItemStartedAt] = useState<number>(() => Date.now());

  // Per-domain ability profile, computed once the test finishes.
  const [domainProfile, setDomainProfile] = useState<Record<Topic, number>>({
    Algebra: 0,
    Geometry: 0,
    Combinatorics: 0,
    'Number Theory': 0,
  });

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please provide both an email and a password.');
      return;
    }

    setSubmitting(true);
    // Verified by Supabase against an Argon2id digest it never exposes. The
    // previous implementation compared a plaintext password held in
    // localStorage, and accepted any password at all when the stored one was
    // missing.
    const result = await signIn({ email, password });
    setSubmitting(false);

    if (!result.ok) {
      if (result.needsEmailConfirmation) {
        setConfirmationEmail(email.trim());
        pendingCredentials.current = { email: email.trim(), password };
        setPassword('');
        setAuthMode('verify');
        return;
      }
      setErrorMessage(result.error ?? 'Could not sign you in.');
      return;
    }

    const destination = new URL(window.location.href);
    if (destination.searchParams.get('auth') === 'signup') {
      destination.searchParams.delete('auth');
      window.history.replaceState(window.history.state, '', destination.pathname + destination.search + destination.hash);
    }
    setSuccessMessage('Welcome back! Resuming your placement test...');
    
    setTimeout(() => {
      setAuthMode('placement');
      setResponses([]);
      setSelectedAnswerIdx(null);
      setTheta(0.0);
      setSem(1.0);
      setTestCompleted(false);
      setIrtLog([
        '[IRT] Resuming placement assessment for authenticated user.',
        '[IRT] 3PL engine initialized. Prior N(0,1), EAP estimation over 81 quadrature nodes.',
        `[IRT] Bank loaded: ${ITEM_BANK.length} provisional items across AMC 8 / AMC 10 / AIME / USAMO / IMO.`,
      ]);
      const first = selectNextItem(ITEM_BANK, [], 0) || ITEM_BANK[0];
      setCurrentItem(first);
      setItemStartedAt(Date.now());
      setSuccessMessage('');
    }, 1500);
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrorMessage('Enter your email address first, then choose "Forgot password".');
      return;
    }

    setErrorMessage('');
    setSubmitting(true);
    const result = await requestPasswordReset(email);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Could not request a password reset. Try again.');
      return;
    }

    // Reported the same way whether or not the address exists, so this form
    // cannot be used to discover which emails are registered.
    setSuccessMessage('If that address has an account, a reset link is on its way.');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (authStatus !== 'authenticated' || !recoveringPassword) {
      setErrorMessage('This recovery link has expired. Request a new one from sign in.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Choose a password of at least 8 characters.');
      return;
    }
    setSubmitting(true);
    const result = await updatePassword(password);
    setSubmitting(false);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Could not update your password. Try again.');
      return;
    }
    setPassword('');
    const destination = new URL(window.location.href);
    destination.searchParams.delete('recovery');
    window.location.replace(destination.pathname + destination.search + destination.hash);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim() || !password || !fullName.trim()) {
      setErrorMessage('Please fill in every required field.');
      return;
    }

    setSubmitting(true);
    const result = await signUp({ email, password, displayName: fullName });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Could not create your account.');
      return;
    }

    if (result.needsEmailConfirmation) {
      setConfirmationEmail(email.trim());
      pendingCredentials.current = { email: email.trim(), password };
      setPassword('');
      setResendCountdown(60);
      setAuthMode('verify');
      return;
    }

    setSuccessMessage('Profile activated! Launching the adaptive IRT placement assessment...');

    setTimeout(() => {
      setAuthMode('placement');
      setResponses([]);
      setSelectedAnswerIdx(null);
      setTheta(0.0);
      setSem(1.0);
      setTestCompleted(false);
      setIrtLog([
        `[IRT] Registered new student: ${fullName.trim()}`,
        `[IRT] 3PL engine initialized. Prior N(0,1), EAP estimation over 81 quadrature nodes.`,
        `[IRT] Bank loaded: ${ITEM_BANK.length} provisional items across AMC 8 / AMC 10 / AIME / USAMO / IMO.`,
      ]);
      const first = selectNextItem(ITEM_BANK, [], 0) || ITEM_BANK[0];
      setCurrentItem(first);
      setItemStartedAt(Date.now());
      setSuccessMessage('');
    }, 1500);
  };

  /**
   * Signs in with the credentials just entered, once the email is confirmed.
   *
   * Confirmation usually happens on a phone, which this tab cannot observe, so
   * it checks when the learner comes back to it, every 20 seconds while it is
   * open (well inside the sign-in rate limit), and on request. Background checks
   * stay silent; only the button reports "not yet".
   */
  const continueAfterConfirmation = async (manual: boolean) => {
    const credentials = pendingCredentials.current;
    if (!credentials) {
      if (manual) { setEmail(confirmationEmail); setAuthMode('login'); setErrorMessage(''); setSuccessMessage('Sign in to continue.'); }
      return;
    }
    if (manual) { setCheckingConfirmation(true); setErrorMessage(''); setSuccessMessage(''); }
    const result = await signIn(credentials);
    if (manual) setCheckingConfirmation(false);
    if (pendingCredentials.current !== credentials) return;

    if (result.ok) {
      pendingCredentials.current = null;
      const destination = new URL(window.location.href);
      if (destination.searchParams.get('auth') === 'signup') {
        destination.searchParams.delete('auth');
        window.history.replaceState(window.history.state, '', destination.pathname + destination.search + destination.hash);
      }
      setErrorMessage('');
      setSuccessMessage('Email confirmed. Signing you in…');
      return;
    }
    if (result.needsEmailConfirmation) {
      if (manual) setErrorMessage("We haven't seen the confirmation yet. Open the link in the email (any device works), then try again.");
      return;
    }
    // The password no longer matches, e.g. the address already had an account.
    pendingCredentials.current = null;
    if (manual) { setEmail(credentials.email); setAuthMode('login'); setSuccessMessage(''); setErrorMessage(result.error ?? 'Sign in to continue.'); }
  };

  useEffect(() => {
    if (authMode !== 'verify') { pendingCredentials.current = null; return; }
    if (!pendingCredentials.current) return;
    let lastCheck = Date.now();
    const startedAt = lastCheck;
    const check = () => {
      if (Date.now() - lastCheck < 5000 || Date.now() - startedAt > 30 * 60 * 1000) return;
      lastCheck = Date.now();
      void continueAfterConfirmation(false);
    };
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') check(); }, 20000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authMode]);

  const handleResendConfirmation = async () => {
    if (!confirmationEmail || submitting || resendCountdown > 0) return;
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    const result = await resendConfirmation(confirmationEmail);
    setSubmitting(false);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Could not send another confirmation email.');
      return;
    }
    setResendCountdown(60);
    setSuccessMessage('If this address is still waiting for confirmation, a new link is on its way. Already registered? Sign in or reset your password.');
  };

  /**
   * Scores the current item, re-estimates ability with the 3PL EAP estimator,
   * then either administers the next maximum-information item or ends the test
   * once the SEM stopping rule is satisfied.
   */
  const handleNextIrtQuestion = (skip = false) => {
    if (authStatus !== 'authenticated') { setAuthMode('register'); return; }
    if (selectedAnswerIdx === null && !skip) {
      setErrorMessage('Select one answer choice before continuing.');
      return;
    }
    setErrorMessage('');

    const isCorrect = !skip && selectedAnswerIdx === currentItem.correctIdx;
    const latencySec = Math.max(1, Math.round((Date.now() - itemStartedAt) / 1000));

    // Probability the model assigned before seeing this response — useful for
    // showing how surprising the answer was.
    const predicted = probCorrect(theta, currentItem);
    const info = itemInformation(theta, currentItem);

    const nextResponses: ResponseRecord[] = [...responses, { item: currentItem, correct: isCorrect, latencySec }];
    const { theta: newTheta, sem: newSem } = estimateAbility(nextResponses);

    const logLines = [
      `[${currentItem.source} - ${currentItem.domain}] ${isCorrect ? 'CORRECT' : 'INCORRECT'} in ${latencySec}s (a=${currentItem.a.toFixed(1)}, b=${currentItem.b.toFixed(1)}, c=${currentItem.c.toFixed(2)}).`,
      `[EAP] Predicted P(correct)=${(predicted * 100).toFixed(1)}%, item info=${info.toFixed(2)}. theta: ${theta.toFixed(2)} -> ${newTheta.toFixed(2)}.`,
      `[Precision] SEM ${sem.toFixed(2)} -> ${newSem.toFixed(2)} (reliability ${(reliability(newSem) * 100).toFixed(0)}%).`,
    ];

    setResponses(nextResponses);
    setTheta(newTheta);
    setSem(newSem);
    setSelectedAnswerIdx(null);

    if (evaluatePlacement(nextResponses, ITEM_BANK).stop) {
      const tier = tierForTheta(newTheta) as Level;

      // Build the per-domain profile that seeds the learner's skill radar.
      const profile: Record<Topic, number> = {
        Algebra: 0,
        Geometry: 0,
        Combinatorics: 0,
        'Number Theory': 0,
      };
      for (const domain of DOMAINS) {
        const est = estimateDomainAbility(nextResponses, domain);
        // Fall back to the global estimate for any domain not reached.
        profile[domain as Topic] = thetaToMastery(est ? est.theta : newTheta);
      }
      setDomainProfile(profile);

      setIrtLog((prev) => [
        ...prev,
        ...logLines,
        `[Stop] Termination rule met after ${nextResponses.length} items (SEM ${newSem.toFixed(2)} adaptive evidence threshold met).`,
        `[Result] theta = ${newTheta.toFixed(2)} -> tier ${tier}, percentile ${thetaToPercentile(newTheta)}.`,
      ]);

      setCalculatedLevel(tier);
      setTestCompleted(true);

      // The measured tier is written to the learner's profile by
      // `handleFinishPlacement`, which also stamps `onboarded_at` so placement
      // is never shown twice -- server-side, so clearing storage cannot replay it.
      return;
    }

    const next = selectNextItem(ITEM_BANK, nextResponses, newTheta);
    if (!next) {
      // Bank exhausted — finish with whatever precision we have.
      setCalculatedLevel(tierForTheta(newTheta) as Level);
      setTestCompleted(true);
      return;
    }

    setIrtLog((prev) => [
      ...prev,
      ...logLines,
      `[Select] Next item ${next.source} / ${next.domain} (b=${next.b.toFixed(1)}), expected posterior variance reduction at theta=${newTheta.toFixed(2)}.`,
    ]);
    setCurrentItem(next);
    setItemStartedAt(Date.now());
  };

  const handleFinishPlacement = async () => {
    // Persist to Supabase if the user has an active signed-in session
    try {
      const saved = await completeOnboarding({ level: calculatedLevel });
      if (!saved.ok && saved.error !== 'You need to be signed in.' && saved.error !== 'Accounts are unavailable in this build.') {
        console.warn('[CalculixHub] Onboarding save notice:', saved.error);
      }
    } catch (err) {
      console.warn('[CalculixHub] Skipped database save for guest placement:', err);
    }

    // Placement estimates stay inside the assessment flow. The workspace
    // starts with a clean dashboard and only learns from practice activity.
    onLoginSuccess(fullName || 'Calculix Student', calculatedLevel);
  };


  /*
   * The landing page is its own component and reads none of this screen's
   * state. It is drawn from here only on the way back from a form ("Back to the
   * landing page"); a first visit gets it from Welcome.tsx, without this file.
   */
  if (authMode === 'landing') {
    return (
      <LandingPage
        onSignIn={() => { setAuthMode('login'); setErrorMessage(''); }}
        onRegister={() => { setAuthMode('register'); setErrorMessage(''); }}
      />
    );
  }

  if (authMode === 'verify') {
    return <div className="quiet-calculix cq-auth">
      <div className="cq-auth-story">
        <div className="cq-auth-wash" aria-hidden="true" />
        <div className="cq-auth-brand relative flex items-center gap-3">
          <span className="cq-symbol" aria-hidden="true"><BrandLogo /></span>
          <span className="font-serif text-[19px] text-stone-50">CalculixHub</span>
        </div>
        <div className="cq-auth-story-copy relative max-w-[40ch]">
          <h2 className="type-hero text-[clamp(2rem,3.4vw,2.75rem)] text-stone-50">Confirm your email first.</h2>
          <p className="type-lead mt-4.5 text-stone-400">Confirm that this email belongs to you before your first sign in.</p>
        </div>
      </div>
      <div className="cq-auth-form-wrap">
        <div className="cq-auth-form w-full" aria-live="polite">
          <div className="mb-7 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-line text-accent-text"><Mail size={27} aria-hidden="true" /></div>
          <h1 className="type-title text-[clamp(1.75rem,3vw,2.375rem)] font-normal">Check your inbox</h1>
          <p className="type-body mt-3 text-content-subtle">If this address needs confirmation, look for a link at <strong className="text-content break-all">{confirmationEmail}</strong>. You can open it on any device, including your phone. This page continues by itself once you've confirmed.</p>
          <div className="mt-7 border-y border-line py-5 text-[13.5px] leading-[1.7] text-content-subtle">
            <p>It may take a minute to arrive. Check your spam folder. If you've used this address before, your account may already be verified. Sign in instead, or use “Forgot?” on the sign-in screen to reset your password.</p>
          </div>
          {errorMessage && <p role="alert" className="mt-5 flex items-start gap-2 text-[13.5px] text-accent-text"><AlertTriangle size={16} className="shrink-0 mt-1" />{errorMessage}</p>}
          {successMessage && <p role="status" className="mt-5 flex items-start gap-2 text-[13.5px] text-proof"><CheckCircle2 size={16} className="shrink-0 mt-1" />{successMessage}</p>}
          <button type="button" className="cx-btn cx-btn-fill cx-btn-block mt-7 py-3.5" onClick={() => void continueAfterConfirmation(true)} disabled={checkingConfirmation}>
            {checkingConfirmation ? 'Checking…' : "I've confirmed my email"}
          </button>
          <button type="button" className="cx-btn cx-btn-secondary cx-btn-block mt-3 py-3.5" onClick={() => void handleResendConfirmation()} disabled={submitting || resendCountdown > 0}>
            {submitting ? 'Sending…' : resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend confirmation email'}
          </button>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px]">
            <button type="button" className="text-accent-text hover:underline underline-offset-3" onClick={() => { setEmail(confirmationEmail); setAuthMode('login'); setErrorMessage(''); setSuccessMessage(''); }}>Sign in instead</button>
            <button type="button" className="text-content-subtle hover:text-content hover:underline underline-offset-3" onClick={() => { setAuthMode('register'); setErrorMessage(''); setSuccessMessage(''); }}>Use a different email</button>
          </div>
        </div>
      </div>
    </div>;
  }

  if (authMode === 'confirmed') {
    const verifiedEmail = confirmedElsewhere?.email;
    return <div className="quiet-calculix cq-auth">
      <div className="cq-auth-story">
        <div className="cq-auth-wash" aria-hidden="true" />
        <div className="cq-auth-brand relative flex items-center gap-3">
          <span className="cq-symbol" aria-hidden="true"><BrandLogo /></span>
          <span className="font-serif text-[19px] text-stone-50">CalculixHub</span>
        </div>
        <div className="cq-auth-story-copy relative max-w-[40ch]">
          <h2 className="type-hero text-[clamp(2rem,3.4vw,2.75rem)] text-stone-50">Confirmed. Carry on where you signed up.</h2>
          <p className="type-lead mt-4.5 text-stone-400">Your account is ready wherever you sign in.</p>
        </div>
      </div>
      <div className="cq-auth-form-wrap">
        <div className="cq-auth-form w-full" aria-live="polite">
          <div className="mb-7 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-line text-proof"><CheckCircle2 size={27} aria-hidden="true" /></div>
          <h1 className="type-title text-[clamp(1.75rem,3vw,2.375rem)] font-normal">Email confirmed</h1>
          <p className="type-body mt-3 text-content-subtle">
            {verifiedEmail ? <><strong className="text-content break-all">{verifiedEmail}</strong> is confirmed.</> : 'Your email is confirmed.'} Go back to the device where you created your account to continue.
          </p>
          <ol className="mt-7 border-y border-line py-5 space-y-3 text-[13.5px] leading-[1.6] text-content-subtle">
            <li className="flex gap-3"><Monitor size={16} className="shrink-0 mt-0.5 text-accent-text" aria-hidden="true" /><span>Return to the CalculixHub tab on your computer. It signs you in by itself as soon as you switch back to it.</span></li>
            <li className="flex gap-3"><Key size={16} className="shrink-0 mt-0.5 text-accent-text" aria-hidden="true" /><span>Closed that tab? Just sign in there with your email and password.</span></li>
            <li className="flex gap-3"><ArrowRight size={16} className="shrink-0 mt-0.5 text-accent-text" aria-hidden="true" /><span>Your placement test starts right after.</span></li>
          </ol>
          <p className="mt-5 text-[13px] text-content-subtle">You can close this page.</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px]">
            <button type="button" className="text-accent-text hover:underline underline-offset-3" onClick={() => { dismissConfirmedElsewhere(); setEmail(verifiedEmail ?? ''); setErrorMessage(''); setSuccessMessage(''); setAuthMode('login'); }}>Continue on this device instead</button>
          </div>
        </div>
      </div>
    </div>;
  }

  /*
   * Sign in and sign up.
   *
   * These return before the shell below, which now only carries the placement
   * test.
   *
   * The split is the design's: a standing slate panel that states what an
   * account is *for*, beside a form on paper. It is the same pairing the
   * landing page closes on, so pressing "Sign in" there lands somewhere that
   * looks like where it came from. The paper follows the theme the visitor
   * arrived with (styles/auth-refresh.css), and so does the placement test
   * that comes next (styles/placement.css): the way in is one surface, from
   * the landing page to the workspace.
   */
  // Placement requires a verified Supabase session, including after session expiry.
  const requiresRegistration = authMode === 'placement' && authStatus !== 'authenticated';
  if (authMode === 'login' || authMode === 'register' || authMode === 'reset' || requiresRegistration) {
    const isLogin = authMode === 'login';
    const isReset = authMode === 'reset';
    const canSubmit = isReset
      ? password.length >= 8 && authStatus === 'authenticated' && recoveringPassword
      : email.trim().length > 0 && password.length > 0 && (isLogin || fullName.trim().length > 0);

    return (
      /*
       * A two-column split that collapses on its own.
       *
       * `auto-fit` with a 26rem minimum rather than a `md:` breakpoint: the
       * left column is a standing panel of prose and the right is a form, and
       * the point at which they stop fitting side by side is a function of how
       * much room *they* need, not of which device class the viewport falls
       * into. Below ~52rem the track count drops to one and the panel stacks
       * above the form, which is the correct order to read them in.
       */
      <div className="quiet-calculix cq-auth">

        {/* The standing panel. Absolute dark, hence `ramp-static`. */}
        <div className="cq-auth-story">
          <div className="cq-auth-wash" aria-hidden="true" />

          <div className="cq-auth-brand relative flex items-center gap-3">
            <span className="cq-symbol" aria-hidden="true"><BrandLogo /></span>
            <span className="font-serif text-[19px] text-stone-50">CalculixHub</span>
          </div>

          <div className="cq-auth-story-copy relative max-w-[40ch]">
            <h2 className="type-hero text-[clamp(2rem,3.4vw,2.75rem)] text-stone-50">
              {isReset ? 'A new password, then back to work.' : isLogin ? 'Pick up where you left off.' : 'Keep what you solve.'}
            </h2>
            <p className="type-lead mt-4.5 text-stone-400">
              Your skill map, streak and every graded answer are tied to the account, not the browser.
            </p>
          </div>

        </div>

        {/* The form. */}
        <div className="cq-auth-form-wrap">
          <AnimatePresence mode="wait" initial={false}>
            <m.form
              key={isReset ? 'auth-reset' : isLogin ? 'auth-login' : 'auth-register'}
              onSubmit={isReset ? handleResetPassword : isLogin ? handleLoginSubmit : handleRegisterSubmit}
              initial={{ opacity: 0, y: travel.sm }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -travel.xs, transition: { duration: duration.instant, ease: ease.exit } }}
              transition={spring.smooth}
              className="cq-auth-form w-full"
            >
              <h1 className="type-title text-[clamp(1.75rem,3vw,2.375rem)] font-normal">
                {isReset ? 'Choose a new password' : isLogin ? 'Sign in' : 'Create your account'}
              </h1>
              <p className="type-body mt-2.5 text-content-subtle">
                {isReset ? 'At least 8 characters. It replaces the old one straight away.' : isLogin
                  ? 'Your streak, skill map and contest history are where you left them.'
                  : 'It is free. Practice, past papers and the Arena stay free.'}
              </p>

              {/* Google and Facebook refuse to sign people in from inside an app's web view, so the iOS app offers email only. */}
              {!isReset && !isNativePlatform() && <>
              <div className="mt-7.5 grid gap-3" aria-label="Social sign-in">
                <button type="button" className="cx-btn cx-btn-secondary cx-btn-block py-3" disabled={submitting || authStatus === 'unavailable'} onClick={() => void handleSocialSignIn('google')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.99-4.3 2.99-7.36Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.23-2.51c-.9.6-2.05.97-3.38.97-2.6 0-4.81-1.76-5.6-4.13H3.06v2.59A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.92a6 6 0 0 1 0-3.84V7.49H3.06a10 10 0 0 0 0 9.02l3.34-2.59Z"/><path fill="#EA4335" d="M12 5.95c1.47 0 2.79.51 3.83 1.5l2.87-2.87A9.64 9.64 0 0 0 12 2a10 10 0 0 0-8.94 5.49l3.34 2.59C7.19 7.71 9.4 5.95 12 5.95Z"/></svg>
                  {socialProvider === 'google' ? 'Opening Google…' : 'Continue with Google'}
                </button>
                <button type="button" className="cx-btn cx-btn-secondary cx-btn-block py-3" disabled={submitting || authStatus === 'unavailable'} onClick={() => void handleSocialSignIn('facebook')}>
                  <Facebook size={20} aria-hidden="true" className="text-[#1877F2]" />
                  {socialProvider === 'facebook' ? 'Opening Facebook…' : 'Continue with Facebook'}
                </button>
              </div>
              <div className="my-5 flex items-center gap-3 text-xs text-content-subtle"><span className="h-px flex-1 bg-line"/>or use your email<span className="h-px flex-1 bg-line"/></div>
              </>}
              <div className={`space-y-4.5${isReset || isNativePlatform() ? ' mt-7.5' : ''}`}>
                {!isLogin && !isReset && (
                  <div>
                    <label className="cx-label" htmlFor="auth-name">Display name</label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Mai Nguyen"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="cx-input"
                    />
                  </div>
                )}

                {!isReset && <div>
                  <label className="cx-label" htmlFor="auth-email">Email</label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@school.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="cx-input"
                  />
                </div>}

                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <label className="cx-label mb-0" htmlFor="auth-password">{isReset ? 'New password' : 'Password'}</label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-[12px] text-accent-text hover:underline underline-offset-3 cursor-pointer"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={isLogin ? undefined : 8}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="cx-input mt-2.25"
                  />
                </div>
              </div>

              {/*
                Status lines are a rule and a sentence, not a filled alert box.
                Colour is carried by the icon and the text; a tinted panel here
                would be the loudest thing on a page whose whole argument is
                that structure comes from hairlines.
              */}
              <AnimatePresence mode="popLayout" initial={false}>
                {errorMessage && (
                  <m.div
                    key="error"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ height: spring.snappy, opacity: { duration: duration.fast, ease: ease.standard } }}
                    className="overflow-hidden"
                  >
                    <p role="alert" className="mt-4.5 flex items-start gap-2 text-[13.5px] leading-[1.6] text-accent-text">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-1" /> {errorMessage}
                    </p>
                  </m.div>
                )}
                {successMessage && (
                  <m.div
                    key="success"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ height: spring.snappy, opacity: { duration: duration.fast, ease: ease.standard } }}
                    className="overflow-hidden"
                  >
                    <p role="status" className="mt-4.5 flex items-start gap-2 text-[13.5px] leading-[1.6] text-proof">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-1" /> {successMessage}
                    </p>
                  </m.div>
                )}
              </AnimatePresence>

              {/*
                The submit button is the only filled control on the page, and it
                only fills once the form could actually be sent. Before that it
                is an outline: the shape is there, the invitation is not.
              */}
              <button
                type="submit"
                disabled={submitting}
                className={`cx-btn cx-btn-block mt-6 py-3.5 text-[17px] ${canSubmit ? 'cx-btn-fill' : 'cx-btn-inert'}`}
              >
                {submitting ? 'Working…' : isReset ? 'Update password' : isLogin ? 'Sign in' : 'Create account'}
              </button>

              {!isReset && <p className="type-body mt-6.5 text-content-subtle">
                {isLogin ? 'No account yet?' : 'Already registered?'}
                <button
                  type="button"
                  onClick={() => { setAuthMode(isLogin ? 'register' : 'login'); setErrorMessage(''); setSuccessMessage(''); }}
                  className="font-serif text-[16px] text-accent pl-1 hover:underline underline-offset-3 cursor-pointer"
                >
                  {isLogin ? 'Create one' : 'Sign in'}
                </button>
              </p>}

              <button
                type="button"
                onClick={() => { setAuthMode('landing'); setErrorMessage(''); setSuccessMessage(''); }}
                className="mt-3.5 inline-flex items-center gap-1.5 text-[13px] text-content-subtle hover:text-content transition-colors duration-160 ease-standard cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to the landing page
              </button>
            </m.form>
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return <PlacementExperience
    theta={theta} sem={sem} responses={responses} log={irtLog}
    item={currentItem} selected={selectedAnswerIdx}
    onSelect={(index) => { setSelectedAnswerIdx(index); setErrorMessage(''); }}
    onNext={() => handleNextIrtQuestion()} onUnsure={() => handleNextIrtQuestion(true)}
    onHome={() => setAuthMode('landing')} error={errorMessage}
    completed={testCompleted} level={calculatedLevel}
    provisional={evaluatePlacement(responses, ITEM_BANK).reason === 'bank-exhausted' || evaluatePlacement(responses, ITEM_BANK).reason === 'limited-information'}
    onFinish={handleFinishPlacement}
  />;
}

/*
 * A labelled input with a leading glyph.
 *
 * The three fields on the auth screens differ only in label, icon and the
 * control itself, and they had been three copies of the same twelve-line block.
 * Copies drift: the sign-up email field and the sign-in email field had already
 * picked up different focus borders before this was pulled out.
 */
function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-white/55">{label}</span>
      <span className="relative mt-1.5 block">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35 pointer-events-none" />
        {children}
      </span>
    </label>
  );
}
