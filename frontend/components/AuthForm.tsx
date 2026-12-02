
"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

interface AuthFormProps {
  mode: "login" | "register";
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();

  const registering = mode === "register";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    const nome = formData.get("name")?.toString().trim();
    const email = formData.get("email")?.toString().trim();
    const senha = formData.get("password")?.toString();

    try {
      const response = await fetch(
        `${API_URL}/api/auth/${registering ? "register" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...(registering ? { nome } : {}),
            email,
            senha,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Não foi possível realizar a operação.");
      }

      if (registering) {
        setSuccess("Conta criada com sucesso! Agora você já pode fazer login.");
        event.currentTarget.reset();
      } else {
        if (!data.token) {
          throw new Error("O servidor não retornou o token de autenticação.");
        }

        // Armazenamento temporário da sessão neste navegador.
        sessionStorage.setItem("cineflow_token", data.token);

        setSuccess("Login realizado com sucesso! Redirecionando...");

        setTimeout(() => {
          router.push("/meus-ingressos");
        }, 1000);
      }
    } catch (err) {
      if (err instanceof Error && err.message === "Failed to fetch") {
        setError("Não foi possível conectar ao servidor. Verifique se o backend está ligado.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Ocorreu um erro inesperado."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-zinc-900/70 p-6 sm:p-9">
      <span className="text-xs font-bold uppercase tracking-[0.2em] text-red-500">
        Cineflow
      </span>

      <h1 className="mt-2 text-3xl font-black">
        {registering ? "Criar conta" : "Bem-vindo de volta"}
      </h1>

      <p className="mt-3 text-sm text-zinc-400">
        {registering
          ? "Cadastre-se para acompanhar seus pedidos."
          : "Entre para acompanhar seus pedidos e ingressos."}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-6 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-200"
        >
          {success}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {registering && (
          <label className="block text-sm font-medium text-zinc-300">
            Nome
            <input
              name="name"
              required
              autoComplete="name"
              className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 px-4 py-3 text-white outline-none focus:border-red-500"
            />
          </label>
        )}

        <label className="block text-sm font-medium text-zinc-300">
          E-mail
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 px-4 py-3 text-white outline-none focus:border-red-500"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-300">
          Senha
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={registering ? "new-password" : "current-password"}
            className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 px-4 py-3 text-white outline-none focus:border-red-500"
          />

          {registering && (
            <span className="mt-1 block text-xs text-zinc-500">
              Mínimo de 8 caracteres.
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-red-600 px-6 py-3.5 font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Aguarde..."
            : registering
              ? "Criar conta"
              : "Entrar"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-400">
        {registering ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
        <Link
          href={registering ? "/login" : "/cadastro"}
          className="font-semibold text-red-400 hover:text-red-300"
        >
          {registering ? "Entrar" : "Cadastre-se"}
        </Link>
      </p>

      <p className="mt-4 text-center text-sm">
        <Link
          href="/meus-ingressos"
          className="text-zinc-400 hover:text-white"
        >
          Acessar ingressos deste navegador
        </Link>
      </p>
    </section>
  );
}
