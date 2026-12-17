import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import React, { useState } from "react";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  Clock,
  Loader2,
  LogIn,
  ArrowRight,
  Sparkles,
  HelpCircle,
  UserPlus,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { useLogin, useVerifyOTP, useMagicLink } from "@/lib/api-hooks";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [twoFactorData, setTwoFactorData] = useState<any>(null);
  const [isMagicLinkMode, setIsMagicLinkMode] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const navigate = useNavigate();
  const loginMutation = useLogin();
  const verifyMutation = useVerifyOTP();
  const magicLinkMutation = useMagicLink();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isMagicLinkMode) {
      magicLinkMutation.mutate(username, {
        onSuccess: () => {
          toast.success("Magic link sent! Check your email inbox.");
        },
        onError: () => {
          toast.error("Failed to send magic link.");
        },
      });
      return;
    }

    if (show2FA) {
      verifyMutation.mutate(
        {
          user_id: twoFactorData?.user_id,
          otp_code: otp,
        },
        {
          onSuccess: () => {
            toast.success("Login successful!");
            navigate({ to: "/" });
          },
        }
      );
    } else {
      loginMutation.mutate(
        { username, password },
        {
          onSuccess: (data) => {
            if (data?.two_factor_required) {
              setTwoFactorData(data);
              setShow2FA(true);
              toast.info("Verification code sent to your email");
            } else {
              toast.success("Welcome back!");
              navigate({ to: "/" });
            }
          },
        }
      );
    }
  };

  const toggleMagicLink = () => {
    setIsMagicLinkMode(!isMagicLinkMode);
    setShow2FA(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#edf1f9] flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-10 font-sans">
      <div className="w-full max-w-4xl lg:max-w-5xl bg-white rounded-3xl md:rounded-[32px] shadow-[0_25px_70px_-15px_rgba(26,38,102,0.22)] border border-slate-200/80 overflow-hidden grid grid-cols-1 md:grid-cols-2 min-h-[580px]">
        {/* Left Column: Ambient Enterprise Identity & Fahari Platform Branding */}
        <div
          className="relative overflow-hidden flex flex-col justify-between p-8 sm:p-10 lg:p-12 text-white min-h-[380px] md:min-h-full"
          style={{
            backgroundImage: `url('/assets/images/nexus-bg.jpg'), url('/assets/images/classroom-bg.jpg')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {/* Luminous Deep Navy & Indigo Gradient Overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(145deg, rgba(16, 26, 86, 0.94) 0%, rgba(26, 38, 115, 0.90) 50%, rgba(10, 16, 54, 0.96) 100%)",
            }}
          />

          {/* Top Section: Fahari Nexus Brand Identity */}
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              {!logoFailed ? (
                <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-white p-2 shadow-md border border-white/40 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src="/assets/images/fahari-logo.png"
                    alt="Fahari Nexus"
                    className="w-full h-full object-contain"
                    onError={() => setLogoFailed(true)}
                  />
                </div>
              ) : (
                <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 shadow-lg flex items-center justify-center shrink-0 text-white">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
              )}

              <div className="min-w-0 flex-1 overflow-hidden">
                <h2
                  className="font-bold uppercase !text-white leading-normal drop-shadow-sm whitespace-nowrap truncate"
                  style={{
                    color: "#ffffff",
                    fontSize: "clamp(0.85rem, 1.25vw, 1.1rem)",
                    letterSpacing: "0.04em",
                  }}
                >
                  FAHARI NEXUS
                </h2>
                <p
                  className="text-xs font-medium tracking-normal whitespace-nowrap truncate mt-0.5"
                  style={{ color: "rgba(255, 255, 255, 0.85)" }}
                >
                  Your Business Operating System
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Section: Enterprise Suite Glassmorphic Card */}
          <div className="relative z-10 mt-10">
            <div
              className="rounded-2xl p-5 sm:p-6 shadow-xl transition-all"
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                border: "1px solid rgba(255, 255, 255, 0.22)",
                boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.25)",
              }}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                </div>
                <h3
                  className="text-lg sm:text-xl font-bold !text-white tracking-tight"
                  style={{ color: "#ffffff" }}
                >
                  Unified Enterprise ERP
                </h3>
              </div>
              <p
                className="text-xs sm:text-sm leading-relaxed font-normal"
                style={{ color: "rgba(255, 255, 255, 0.88)" }}
              >
                An all-in-one business operations platform empowering enterprises to manage commerce, inventory, finances, payroll, and branches through one connected ecosystem.
              </p>

              <div className="mt-4 pt-3 border-t border-white/15 flex items-center gap-4 text-[11px] font-medium text-white/80">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Bank-grade security
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 24/7 High availability
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Clean White Sign-In Form */}
        <div className="bg-white p-6 sm:p-8 md:p-10 lg:p-12 flex flex-col justify-between h-full">
          <div className="space-y-6">
            {/* Header */}
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-navy-deep tracking-tight">
                {show2FA ? "Security Check" : isMagicLinkMode ? "Magic Login" : "Sign In"}
              </h1>
              <p className="text-sm text-slate-500">
                {show2FA
                  ? "Enter the 6-digit verification code sent to your email"
                  : isMagicLinkMode
                  ? "Enter your email to receive an instant access link"
                  : "Welcome back to the portal"}
              </p>
            </div>

            {/* Error Feedback */}
            {(loginMutation.isError || verifyMutation.isError || magicLinkMutation.isError) && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs sm:text-sm flex items-center gap-2.5 animate-shake">
                <div className="size-2 rounded-full bg-red-500 shrink-0 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                <span>
                  {show2FA
                    ? "Invalid verification code. Please check and retry."
                    : isMagicLinkMode
                    ? "Could not send magic link. Please check your email."
                    : "Invalid credentials. Please verify your user ID and password."}
                </span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {!show2FA ? (
                <>
                  {/* Username / Email */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {isMagicLinkMode ? "Email Address" : "Email / Username"}
                    </label>
                    <div className="relative group">
                      <input
                        type={isMagicLinkMode ? "email" : "text"}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={isMagicLinkMode ? "name@company.com" : "admin or name@company.com"}
                        required
                        className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-navy-deep focus:ring-2 focus:ring-navy-deep/10 transition-all font-medium"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  {!isMagicLinkMode && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        Password
                      </label>
                      <div className="relative group">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-navy-deep focus:ring-2 focus:ring-navy-deep/10 transition-all font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors p-0.5"
                          tabIndex={-1}
                          title={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Options: Remember Me & Forgot Password */}
                  {!isMagicLinkMode && (
                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-navy-deep focus:ring-navy-deep/20 cursor-pointer"
                        />
                        <span>Remember me</span>
                      </label>

                      <button
                        type="button"
                        onClick={toggleMagicLink}
                        className="text-navy-deep font-semibold hover:text-navy hover:underline transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </>
              ) : (
                /* 2FA OTP Code Input */
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    6-Digit Security Code
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full h-14 text-center text-2xl tracking-[0.6em] bg-slate-50 border border-slate-200 rounded-xl font-bold text-navy-deep outline-none focus:bg-white focus:border-navy-deep focus:ring-2 focus:ring-navy-deep/10 transition-all placeholder:text-slate-300"
                      placeholder="000000"
                      required
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-center text-slate-500">
                    Code sent to:{" "}
                    <span className="font-semibold text-slate-700">
                      {twoFactorData?.email_mask || "your registered email"}
                    </span>
                  </p>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={
                  loginMutation.isPending ||
                  verifyMutation.isPending ||
                  magicLinkMutation.isPending
                }
                className="w-full h-11 bg-navy-deep hover:bg-navy text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none"
              >
                {loginMutation.isPending ||
                verifyMutation.isPending ||
                magicLinkMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {show2FA
                        ? "Verify Code"
                        : isMagicLinkMode
                        ? "Send Magic Link"
                        : "Sign In"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Auxiliary actions */}
              <div className="flex flex-col items-center gap-2.5 pt-1 text-xs">
                {isMagicLinkMode && (
                  <button
                    type="button"
                    onClick={() => setIsMagicLinkMode(false)}
                    className="text-slate-600 hover:text-navy-deep transition-colors flex items-center gap-1.5 font-medium"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to password login
                  </button>
                )}

                <div className="text-slate-500 flex items-center gap-1.5">
                  <span>Don't have an account?</span>
                  <Link
                    to="/register"
                    className="text-navy-deep font-bold hover:underline transition-colors"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            </form>
          </div>

          {/* Footer Attribution */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <p>
              Powered by <span className="font-semibold text-slate-600">Royal Software Solutions</span>
            </p>
            <span className="text-[11px] text-slate-400">v2.5 Enterprise</span>
          </div>
        </div>
      </div>
    </div>
  );
}
