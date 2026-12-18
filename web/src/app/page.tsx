"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import { z } from "zod";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { FormProvider, useForm } from "@/context/FormContext";
import FormField from "@/components/forms/FormField";
type Mode = "login" | "register";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});
const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const errors = error.response?.data?.errors as Record<string, string[] | string> | undefined;
    if (errors) {
      const firstError = Object.values(errors)[0];
      if (firstError) return Array.isArray(firstError) ? firstError[0] : firstError;
    }
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response) return "The API returned an error. Please try again.";
  }
  return "Could not reach the API. Check that the API server is running.";
}

export default function Home() {
  return (
    <AuthProvider>
      <AuthScreen />
    </AuthProvider>
  );
}

function AuthScreen() {
  const { user, loading, error: sessionError, logout: signOut } = useAuth();
  const [mode, setMode] = useState<Mode>("register");
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await signOut();
    } catch (requestError) {
      setLogoutError(errorMessage(requestError));
    }
  }

  if (loading) {
    return <main className="mx-auto max-w-md p-8 text-gray-600">Checking your session...</main>;
  }

  if (user) {
    return (
      <main className="mx-auto mt-24 max-w-md rounded-lg border p-8">
        <h1 className="text-2xl font-semibold">You are signed in</h1>
        <p className="mt-4">{user.name}</p>
        <p className="text-gray-600">{user.email}</p>
        {logoutError && <p role="alert" className="mt-4 text-red-600">{logoutError}</p>}
        <button onClick={() => void handleLogout()} className="mt-6 rounded-md bg-black px-4 py-2 text-white">
          Log out
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto mt-24 max-w-md rounded-lg border p-8">
      <h1 className="text-2xl font-semibold">
        {mode === "register" ? "Create your account" : "Log in"}
      </h1>
      {sessionError !== null && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {errorMessage(sessionError)}
        </p>
      )}
      {logoutError && <p role="alert" className="mt-4 text-sm text-red-600">{logoutError}</p>}
      {mode === "register" ? (
        <FormProvider schema={registerSchema} initialValues={{ name: "", email: "", password: "" }}>
          <RegisterForm />
        </FormProvider>
      ) : (
        <FormProvider schema={loginSchema} initialValues={{ email: "", password: "" }}>
          <LoginForm />
        </FormProvider>
      )}
      <button
        type="button"
        onClick={() => setMode(mode === "register" ? "login" : "register")}
        className="mt-4 text-sm underline"
      >
        {mode === "register" ? "Already have an account? Log in" : "Need an account? Register"}
      </button>
    </main>
  );
}

function LoginForm() {
  const { login } = useAuth();
  const { validateAll } = useForm<LoginValues>();
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const result = validateAll();
    if (!result.valid) return;

    try {
      await login(result.data.email, result.data.password);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <FormField name="email" label="Email" type="email" autoComplete="email" required />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
      />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="w-full rounded-md bg-black px-4 py-2 text-white">Log in</button>
    </form>
  );
}

function RegisterForm() {
  const { register } = useAuth();
  const { validateAll } = useForm<RegisterValues>();
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const result = validateAll();
    if (!result.valid) return;

    try {
      await register(result.data.name, result.data.email, result.data.password);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <FormField name="name" label="Name" autoComplete="name" required />
      <FormField name="email" label="Email" type="email" autoComplete="email" required />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
      />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="w-full rounded-md bg-black px-4 py-2 text-white">Register</button>
    </form>
  );
}
