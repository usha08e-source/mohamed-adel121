"use server";

import { redirect } from "next/navigation";
import {
  clearServerAdminSession,
  setServerAdminSession,
} from "@/lib/admin-auth";
import { checkAdminPassword } from "@/lib/session";
import type { ActionResult } from "@/types/letter";

export async function loginAction(password: string): Promise<ActionResult> {
  if (!password || !checkAdminPassword(password)) {
    return { ok: false, error: "بيانات الدخول غير صحيحة" };
  }

  await setServerAdminSession();
  return { ok: true };
}

export async function logoutAction(): Promise<never> {
  await clearServerAdminSession();
  redirect("/login");
}
