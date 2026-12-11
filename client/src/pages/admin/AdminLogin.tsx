import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";

type AdminField = "username" | "email" | "password";

export interface AdminLoginFormProps {
  idPrefix?: string;
  onSuccess?: () => void;
}

export function AdminLoginForm({
  idPrefix = "admin-login",
  onSuccess,
}: AdminLoginFormProps) {
  const utils = trpc.useUtils();
  const [, setLocation] = useLocation();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const [errors, setErrors] = useState<Partial<Record<AdminField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<AdminField, boolean>>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const loginMutation = trpc.adminAuth.login.useMutation();

  const validateField = (field: AdminField, val: string): string => {
    if (field === "username") {
      const normalized = val.trim().toLowerCase();
      if (!normalized) return "Enter your admin username.";
      if (normalized.length < 3 || normalized.length > 40) {
        return "Username must be between 3 and 40 characters.";
      }
      return "";
    }

    if (field === "email") {
      const normalized = val.trim();
      if (!normalized) return "Enter your email address.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        return "Enter a valid email address.";
      }
      return "";
    }

    if (!val) return "Enter your password.";
    if (val.length > 128) return "Password must be 128 characters or fewer.";
    return "";
  };

  const handleBlur = (field: AdminField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value =
      field === "username" ? username : field === "email" ? email : password;
    setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const handleChange = (field: AdminField, value: string) => {
    setServerError("");
    if (field === "username") setUsername(value);
    if (field === "email") setEmail(value);
    if (field === "password") setPassword(value);

    if (touched[field] || isSubmitted) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
  };

  const shouldShowError = (field: AdminField) =>
    Boolean((touched[field] || isSubmitted) && errors[field]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitted(true);
    setServerError("");

    const nextErrors: Partial<Record<AdminField, string>> = {};
    const usernameErr = validateField("username", username);
    if (usernameErr) nextErrors.username = usernameErr;
    const emailErr = validateField("email", email);
    if (emailErr) nextErrors.email = emailErr;
    const passwordErr = validateField("password", password);
    if (passwordErr) nextErrors.password = passwordErr;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.username) {
        document.getElementById(`${idPrefix}-username`)?.focus();
      } else if (nextErrors.email) {
        document.getElementById(`${idPrefix}-email`)?.focus();
      } else if (nextErrors.password) {
        document.getElementById(`${idPrefix}-password`)?.focus();
      }
      return;
    }

    try {
      await loginMutation.mutateAsync({
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
      });

      await utils.adminAuth.me.invalidate();

      onSuccess?.();
      setLocation("/admin");
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string" &&
        (err as { message: string }).message.trim()
          ? (err as { message: string }).message.trim()
          : "Incorrect username, email, or password.";
      setServerError(message);
    }
  };

  const usernameId = `${idPrefix}-username`;
  const emailId = `${idPrefix}-email`;
  const passwordId = `${idPrefix}-password`;

  return (
    <form onSubmit={handleSubmit} className="auth-form" noValidate>
      {serverError && (
        <p className="form-alert error mb-4" role="alert">
          {serverError}
        </p>
      )}

      <div className="form-field">
        <label htmlFor={usernameId} className="field-label">
          <span>Username</span>
          <span className="text-[#1e6bff]" aria-label="Required">
            *
          </span>
        </label>
        <input
          id={usernameId}
          name="username"
          type="text"
          value={username}
          onChange={(e) => handleChange("username", e.target.value)}
          onBlur={() => handleBlur("username")}
          placeholder="admin_username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-required="true"
          aria-invalid={shouldShowError("username")}
          aria-describedby={
            shouldShowError("username") ? `${usernameId}-error` : undefined
          }
          className={`field-input ${
            shouldShowError("username") ? "field-error" : ""
          }`}
        />
        {shouldShowError("username") && (
          <p id={`${usernameId}-error`} role="alert" className="error-text">
            {errors.username}
          </p>
        )}
      </div>

      <div className="form-field">
        <label htmlFor={emailId} className="field-label">
          <span>Email address</span>
          <span className="text-[#1e6bff]" aria-label="Required">
            *
          </span>
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          value={email}
          onChange={(e) => handleChange("email", e.target.value)}
          onBlur={() => handleBlur("email")}
          placeholder="admin@example.com"
          autoComplete="email"
          aria-required="true"
          aria-invalid={shouldShowError("email")}
          aria-describedby={
            shouldShowError("email") ? `${emailId}-error` : undefined
          }
          className={`field-input ${
            shouldShowError("email") ? "field-error" : ""
          }`}
        />
        {shouldShowError("email") && (
          <p id={`${emailId}-error`} role="alert" className="error-text">
            {errors.email}
          </p>
        )}
      </div>

      <div className="form-field">
        <label htmlFor={passwordId} className="field-label">
          <span>Password</span>
          <span className="text-[#1e6bff]" aria-label="Required">
            *
          </span>
        </label>
        <div className="password-input-wrap">
          <input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => handleChange("password", e.target.value)}
            onBlur={() => handleBlur("password")}
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-required="true"
            aria-invalid={shouldShowError("password")}
            aria-describedby={
              shouldShowError("password") ? `${passwordId}-error` : undefined
            }
            className={`field-input pr-11 ${
              shouldShowError("password") ? "field-error" : ""
            }`}
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((value) => !value)}
            className="password-toggle-btn"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {shouldShowError("password") && (
          <p id={`${passwordId}-error`} role="alert" className="error-text">
            {errors.password}
          </p>
        )}
      </div>

      <div className="submit-row">
        <button
          className="button-primary auth-submit"
          type="submit"
          disabled={loginMutation.isPending}
        >
          {loginMutation.isPending ? (
            <>
              <span className="spinner" /> Signing in...
            </>
          ) : (
            <>
              <span>Admin sign in</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default function AdminLogin() {
  useMeta({
    title: "Admin | main character cultr — Sign in",
    robots: "noindex, nofollow",
  });

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-background text-foreground">
      <div className="glass-card w-full max-w-md px-6 sm:px-8 py-8 sm:py-10">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="flex flex-col items-center justify-center gap-1.5 mb-5">
            <span className="brand-wordmark brand-ja text-lg" lang="ja">
              主人公 文化
            </span>
            <span className="shop-name-en block text-[10px] leading-none tracking-[0.04em] text-muted-foreground whitespace-nowrap">
              main character cultr
            </span>
          </div>

          <div
            className="w-12 h-12 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center mb-3"
            aria-hidden="true"
          >
            <ShieldCheck size={22} />
          </div>

          <span className="eyebrow">ADMIN PORTAL</span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 mb-1">
            Admin sign in
          </h1>
          <p className="text-sm text-muted-foreground m-0">
            Authorized studio administrators only.
          </p>
        </div>

        <AdminLoginForm idPrefix="admin-login" />

        <div className="mt-6 pt-5 border-t border-[var(--line)] text-center">
          <Link
            href="/account"
            className="text-link inline-flex items-center gap-1.5 text-sm"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to customer sign in</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
