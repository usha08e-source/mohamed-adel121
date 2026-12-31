import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { isServerAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LoginPage() {
  const authed = await isServerAdminAuthenticated();
  if (authed) {
    redirect("/edit");
  }

  return (
    <main className="min-h-dvh w-full bg-[#14100F] flex items-center justify-center p-6">
      <LoginForm />
    </main>
  );
}
