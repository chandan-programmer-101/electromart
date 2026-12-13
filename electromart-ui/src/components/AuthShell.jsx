import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Zap,
  User,
  ArrowLeft,
  ArrowRight,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Sparkles,
  Loader2,
  CheckCircle2,
  Clock,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import api from "../api/axios";
import { saveSession } from "../utils/auth";
import { OTP_EXPIRY_SECONDS, formatCountdown, useOtpTimer } from "../utils/useOtpTimer";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#041E42] focus:bg-white focus:ring-4 focus:ring-amber-500/15";

const perks = [
  { Icon: ShieldCheck, title: "100% Genuine Electronics", text: "Official 1-year brand warranty on every order" },
  { Icon: Truck, title: "Fast & Free Delivery", text: "Complimentary shipping on orders ₹999+" },
  { Icon: Sparkles, title: "Smart Order Protection", text: "Live order tracking, easy 12h cancel & 7-day replacement" },
];

let gsiScriptPromise = null;
const loadGoogleGsiScript = () => {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser unavailable"));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => {
        gsiScriptPromise = null;
        reject(new Error("Failed to load Google Sign-In"));
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScriptPromise = null;
      reject(new Error("Failed to load Google Sign-In"));
    };
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
};

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GoogleContinueSection({ onClick, disabled, loading }) {
  return (
    <div className="space-y-3 pt-1">
      <div className="relative flex items-center">
        <div className="grow border-t border-slate-200" />
        <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          or
        </span>
        <div className="grow border-t border-slate-200" />
      </div>

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? <Loader2 size={16} className="animate-spin text-slate-500" /> : <GoogleIcon />}
        <span>{loading ? "Connecting to Google..." : "Continue with Google"}</span>
      </button>
    </div>
  );
}

export default function AuthShell({ mode = "login" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const isSignup = mode === "signup";
  const [signupStep, setSignupStep] = useState("details"); // details | otp
  const [email, setEmail] = useState(() => location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(
    () => String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim()
  );
  const [resendLeft, setResendLeft] = useState(0);
  const {
    secondsLeft: otpSecondsLeft,
    isExpired: otpExpired,
    startTimer: startOtpTimer,
    forceExpire: forceOtpExpire,
    resetTimer: resetOtpTimer,
  } = useOtpTimer(OTP_EXPIRY_SECONDS);

  const cleanEmail = email.trim().toLowerCase();

  useEffect(() => {
    if (resendLeft <= 0) return undefined;
    const t = setTimeout(() => setResendLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendLeft]);

  useEffect(() => {
    if (googleClientId) return undefined;
    let active = true;
    api
      .get("/api/auth/google-config")
      .then(({ data }) => {
        if (active && data?.clientId) {
          setGoogleClientId(String(data.clientId).trim());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [googleClientId]);

  const request = async (action) => {
    setLoading(true);
    setError("");
    try {
      await action();
    } catch (err) {
      if (err.response?.data?.expired) {
        forceOtpExpire();
        setInfo("");
      }
      setError(err.response?.data?.message || "Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  };

  const resetToSignupStart = () => {
    setError("");
    setInfo("");
    setOtp("");
    setResendLeft(0);
    resetOtpTimer();
    setSignupStep("details");
  };

  const switchMode = (targetMode) => {
    if (targetMode === mode) return;
    setError("");
    setInfo("");
    setPassword("");
    setConfirmPassword("");
    setOtp("");
    setResendLeft(0);
    resetOtpTimer();
    setSignupStep("details");
    navigate(targetMode === "signup" ? "/signup" : "/login", {
      replace: true,
      state: { ...location.state, email: cleanEmail },
    });
  };

  // Existing user login (no email OTP required)
  const handleLogin = (e) => {
    e.preventDefault();
    request(async () => {
      const { data } = await api.post("/api/auth/login", { email: cleanEmail, password });
      saveSession(data);
      navigate(redirectTo, { replace: true });
    });
  };

  const handleGoogleContinue = async () => {
    setError("");
    setInfo("");

    let clientId = googleClientId;
    if (!clientId) {
      try {
        const { data } = await api.get("/api/auth/google-config");
        clientId = String(data?.clientId || "").trim();
        if (clientId) setGoogleClientId(clientId);
      } catch {
        // Handled below if clientId remains empty
      }
    }

    if (!clientId) {
      setError(
        "Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID in backend/.env or Vercel Environment Variables."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      await loadGoogleGsiScript();
      const tokenClient = window.google?.accounts?.oauth2?.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (tokenResponse) => {
          if (!tokenResponse?.access_token) {
            setGoogleLoading(false);
            setError("Google sign-in was not completed.");
            return;
          }
          try {
            const { data } = await api.post("/api/auth/google", {
              accessToken: tokenResponse.access_token,
            });
            saveSession(data);
            navigate(redirectTo, { replace: true });
          } catch (err) {
            setError(err.response?.data?.message || "Google sign-in failed");
          } finally {
            setGoogleLoading(false);
          }
        },
        error_callback: (err) => {
          setGoogleLoading(false);
          if (err?.type && err.type !== "popup_closed") {
            setError("Unable to open Google Sign-In popup. Please allow popups and try again.");
          }
        },
      });

      if (!tokenClient) {
        setGoogleLoading(false);
        setError("Google Sign-In could not be initialized.");
        return;
      }
      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch {
      setGoogleLoading(false);
      setError("Failed to load Google Sign-In. Check your internet connection and try again.");
    }
  };

  // First-time signup step 1: validate fields & send Brevo email verification code
  const handleSendSignupOtp = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Full name is required");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    request(async () => {
      const { data } = await api.post("/api/auth/send-otp", { email: cleanEmail });
      setOtp("");
      setInfo(`Verification code sent to ${cleanEmail}`);
      setResendLeft(30);
      startOtpTimer(data?.expiresInSeconds || OTP_EXPIRY_SECONDS);
      setSignupStep("otp");
    });
  };

  // First-time signup step 2: verify email code & create account
  const handleCompleteSignup = (e) => {
    e.preventDefault();
    if (otpExpired) {
      setError("This verification code has expired. Please resend a new code or try again from the start.");
      return;
    }
    request(async () => {
      const { data } = await api.post("/api/auth/register", {
        email: cleanEmail,
        otp,
        name: name.trim(),
        password,
      });
      saveSession(data);
      navigate(redirectTo, { replace: true });
    });
  };

  const resendOtp = () => {
    if (resendLeft > 0 && !otpExpired) return;
    request(async () => {
      const { data } = await api.post("/api/auth/send-otp", { email: cleanEmail });
      setOtp("");
      setInfo(`A new 6-digit verification code was sent to ${cleanEmail}`);
      setResendLeft(30);
      startOtpTimer(data?.expiresInSeconds || OTP_EXPIRY_SECONDS);
    });
  };

  const heading = isSignup
    ? signupStep === "otp"
      ? "Verify your email"
      : "Create your account"
    : "Welcome back";

  const subheading = isSignup
    ? signupStep === "otp"
      ? "Enter the 6-digit verification code sent to your inbox"
      : "Sign up for first-time shoppers — we’ll verify your email once"
    : "Log in with your registered email and password";

  const stepBadge = isSignup
    ? signupStep === "otp"
      ? "Step 2 of 2 · Email OTP"
      : "Step 1 of 2 · Sign Up"
    : "Member Login";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 via-amber-50/40 to-slate-200/70 px-4 py-8">
      {/* Subtle Ambient Glows */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#041E42]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#FF9F0A]/20 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_24px_70px_-15px_rgba(4,30,66,0.22)] md:grid-cols-12">
        {/* LEFT COLUMN: BRANDED PANEL */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-[#041E42] p-7 text-white md:col-span-5 md:p-9">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#FF9F0A]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 h-56 w-56 rounded-full bg-[#0A2E5C]/50 blur-3xl" />

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF9F0A] to-[#EA580C] text-[#041E42] shadow-lg shadow-amber-500/30">
                <ShoppingCart size={20} strokeWidth={1.8} />
                <Zap
                  size={10}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white"
                  fill="currentColor"
                  stroke="none"
                />
              </div>
              <div>
                <p className="text-xl font-black tracking-tight">
                  Electro<span className="text-[#FF9F0A]">Mart</span>
                </p>
                <p className="text-[10px] tracking-wide text-slate-300">
                  Everything Electronics, All in One Place.
                </p>
              </div>
            </Link>

            <h2 className="mt-7 text-xl font-black leading-snug tracking-tight sm:text-2xl">
              Smart tech shopping,{" "}
              <span className="text-[#FF9F0A]">simplified.</span>
            </h2>

            <div className="mt-6 hidden space-y-4 md:block">
              {perks.map((perk) => {
                const Icon = perk.Icon;
                return (
                  <div key={perk.title} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#FF9F0A]">
                      <Icon size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{perk.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                        {perk.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 mt-6 hidden items-center justify-center md:flex">
            <img
              src="/product3.png"
              alt="ElectroMart Electronics"
              className="h-32 w-full object-contain drop-shadow-[0_14px_24px_rgba(255,159,10,0.22)]"
            />
          </div>
        </div>

        {/* RIGHT COLUMN: INTEGRATED LOGIN / SIGN UP FORM */}
        <div className="flex flex-col justify-center p-6 sm:p-9 md:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#041E42]"
            >
              <ArrowLeft size={14} /> Back to store
            </Link>

            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-[#D97706]">
              {stepBadge}
            </span>
          </div>

          {/* Integrated Mode Switcher (Login <-> Sign Up on the same page) */}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
                !isSignup
                  ? "bg-[#041E42] text-[#FF9F0A] shadow-sm"
                  : "text-slate-600 hover:text-[#041E42]"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
                isSignup
                  ? "bg-[#041E42] text-[#FF9F0A] shadow-sm"
                  : "text-slate-600 hover:text-[#041E42]"
              }`}
            >
              Sign Up
            </button>
          </div>

          <div className="mb-5">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">{heading}</h1>
            <p className="mt-1 text-sm text-slate-500">{subheading}</p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-[#041E42]">
              <CheckCircle2 size={16} className="shrink-0 text-[#D97706]" />
              <span>{info}</span>
            </div>
          )}

          {/* LOGIN VIEW (Existing users — password login, no OTP needed) */}
          {!isSignup && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="loginEmail" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    id="loginEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoFocus
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="loginPassword" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    id="loginPassword"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#041E42] to-[#0A2E5C] py-3 text-sm font-bold text-white shadow-md shadow-[#041E42]/20 transition-all hover:-translate-y-0.5 hover:from-[#FF9F0A] hover:to-[#EA580C] hover:text-[#041E42] hover:shadow-lg hover:shadow-amber-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                <span>{loading ? "Signing in..." : "Login to Account"}</span>
              </button>

              <GoogleContinueSection
                onClick={handleGoogleContinue}
                disabled={loading || googleLoading}
                loading={googleLoading}
              />

              <p className="pt-1 text-center text-xs text-slate-500">
                New to ElectroMart?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="cursor-pointer font-bold text-[#D97706] hover:underline"
                >
                  Create an account
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP STEP 1 (New user details -> triggers Brevo email verification OTP) */}
          {isSignup && signupStep === "details" && (
            <form onSubmit={handleSendSignupOtp} className="space-y-3.5">
              <div>
                <label htmlFor="signupName" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    id="signupName"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    required
                    autoFocus
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signupEmail" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    id="signupEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signupPassword" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Create Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    id="signupPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    minLength={6}
                    required
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signupConfirmPassword" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    id="signupConfirmPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    minLength={6}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] py-3 text-sm font-bold text-white shadow-md shadow-amber-500/25 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/35 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                <span>{loading ? "Sending verification code..." : "Continue & Verify Email"}</span>
                {!loading && <ArrowRight size={16} />}
              </button>

              <GoogleContinueSection
                onClick={handleGoogleContinue}
                disabled={loading || googleLoading}
                loading={googleLoading}
              />

              <p className="pt-1 text-center text-xs text-slate-500">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="cursor-pointer font-bold text-[#D97706] hover:underline"
                >
                  Login here
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP STEP 2 (Verify 6-digit email code & finish first-time registration) */}
          {isSignup && signupStep === "otp" && (
            <form onSubmit={handleCompleteSignup} className="space-y-4">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm">
                <span className="truncate font-medium text-slate-700">{cleanEmail}</span>
                <button
                  type="button"
                  onClick={resetToSignupStart}
                  className="shrink-0 cursor-pointer text-xs font-bold text-[#D97706] hover:underline"
                >
                  Edit details
                </button>
              </div>

              {otpExpired ? (
                <div className="space-y-4 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-red-700">Verification Code Expired</p>
                    <p className="mt-1 text-xs leading-relaxed text-red-600">
                      Your 2-minute window for <span className="font-semibold">{cleanEmail}</span> has
                      ended. Please resend a new code or try again from the start.
                    </p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={resendOtp}
                      disabled={loading}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] py-2.5 text-xs font-bold text-white shadow-md shadow-amber-500/25 transition hover:-translate-y-0.5 disabled:opacity-60 sm:text-sm"
                    >
                      {loading ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                      <span>Resend New Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetToSignupStart}
                      disabled={loading}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#041E42] bg-white py-2.5 text-xs font-bold text-[#041E42] transition hover:bg-[#041E42] hover:text-white disabled:opacity-60 sm:text-sm"
                    >
                      <ArrowLeft size={15} />
                      <span>Try Again from Start</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs font-semibold text-[#041E42]">
                    <span className="flex items-center gap-1.5">
                      <Clock size={14} className="text-[#D97706]" />
                      Code valid for 2 minutes
                    </span>
                    <span className="rounded-md bg-[#041E42] px-2 py-0.5 font-mono text-xs font-bold text-[#FF9F0A]">
                      {formatCountdown(otpSecondsLeft)}
                    </span>
                  </div>

                  <div>
                    <label htmlFor="otp" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      6-Digit Verification Code
                    </label>
                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••••"
                      required
                      autoFocus
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-center text-xl font-bold tracking-[0.55em] text-slate-900 outline-none transition focus:border-[#041E42] focus:bg-white focus:ring-4 focus:ring-amber-500/15"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] py-3 text-sm font-bold text-white shadow-md shadow-amber-500/25 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/35 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {loading && <Loader2 size={16} className="animate-spin" />}
                    <span>{loading ? "Verifying & creating account..." : "Verify & Create Account"}</span>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={resendOtp}
                      disabled={loading || resendLeft > 0}
                      className="cursor-pointer font-bold text-[#D97706] hover:underline disabled:cursor-default disabled:text-slate-400 disabled:no-underline"
                    >
                      {resendLeft > 0 ? `Resend code in ${resendLeft}s` : "Resend verification code"}
                    </button>
                    <button
                      type="button"
                      onClick={resetToSignupStart}
                      disabled={loading}
                      className="cursor-pointer font-semibold text-slate-500 hover:text-[#041E42] hover:underline"
                    >
                      Try again from start
                    </button>
                  </div>
                </>
              )}

              <p className="text-center text-xs text-slate-500">
                Already verified?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="cursor-pointer font-bold text-[#D97706] hover:underline"
                >
                  Switch to Login
                </button>
              </p>
            </form>
          )}

          <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
            Secure encrypted authentication · ElectroMart
          </p>
        </div>
      </div>
    </div>
  );
}
