"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Lock } from "lucide-react";
import { loginAction } from "@/actions/auth";

export function LoginForm() {
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const result = await loginAction(password);
      if (!result.ok) {
        setErrorMsg("بيانات الدخول غير صحيحة");
        setIsSubmitting(false);
        return;
      }

      window.location.assign("/edit");
    } catch {
      setErrorMsg("بيانات الدخول غير صحيحة");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[380px] rounded-[16px] bg-[#F3EDE3] text-[#1E1B19] p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] border border-[#C8A46A]/45">
      <div className="flex flex-col items-center text-center mb-7">
        <div className="w-12 h-12 rounded-full bg-[#4A1220] text-[#F3EDE3] flex items-center justify-center mb-4 shadow-md border border-[#C8A46A]/50">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-[#4A1220]">تعديل الرسالة</h1>
        <p className="text-sm text-[#1E1B19]/65 mt-1">
          أدخل كلمة المرور للمتابعة
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-[#1E1B19] mb-1.5"
          >
            كلمة المرور
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••"
            className="focus-gold w-full min-h-[46px] rounded-[10px] border border-[#1E1B19]/20 bg-white px-4 text-center text-sm text-[#1E1B19] placeholder:text-[#1E1B19]/35"
          />
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-[10px] border border-[#4A1220]/25 bg-[#4A1220]/10 px-4 py-3 text-sm font-semibold text-[#4A1220] text-center"
          >
            {errorMsg}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="focus-gold w-full min-h-[48px] rounded-[10px] bg-[#4A1220] text-[#F3EDE3] text-sm font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-70 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري الدخول...</span>
            </>
          ) : (
            <span>دخول</span>
          )}
        </button>
      </form>
    </div>
  );
}
