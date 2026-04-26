"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export default function SignupPage() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string[]>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") || ""),
      email: String(fd.get("email") || ""),
      password: String(fd.get("password") || ""),
    };

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.issues) setErrors(data.issues);
      toast.push("error", data.error || "Signup failed");
      setLoading(false);
      return;
    }

    // Auto sign in
    const signInRes = await signIn("credentials", {
      email: payload.email,
      password: payload.password,
      redirect: false,
    });
    setLoading(false);

    if (!signInRes || signInRes.error) {
      toast.push("info", "Account created. Please sign in.");
      router.push("/login");
      return;
    }
    toast.push("success", "Welcome to LearnLoop");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Create your account</h1>
      <p className="mb-5 text-sm text-[var(--color-muted)]">
        Free forever. No credit card.
      </p>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field name="name" label="Full name" type="text" autoComplete="name" errors={errors.name} />
        <Field name="email" label="Email" type="email" autoComplete="email" errors={errors.email} />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          errors={errors.password}
          hint="At least 8 characters"
        />
        <Button type="submit" loading={loading}>
          Create account
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-[var(--color-muted)]">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[var(--color-brand)] hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}

function Field({
  name,
  label,
  type,
  autoComplete,
  hint,
  errors,
}: {
  name: string;
  label: string;
  type: string;
  autoComplete?: string;
  hint?: string;
  errors?: string[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} autoComplete={autoComplete} required />
      {hint && !errors?.length && (
        <p className="text-xs text-[var(--color-muted)]">{hint}</p>
      )}
      {errors?.length ? (
        <p className="text-xs text-[var(--color-danger)]">{errors[0]}</p>
      ) : null}
    </div>
  );
}
