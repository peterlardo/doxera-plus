"use client";

import { useState } from "react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      login,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Identifiant ou mot de passe incorrect");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-4 mb-8">
            <Image
              src="/doxera_logo_transparent.png"
              alt="Doxera+"
              width={156}
              height={52}
              className="h-[52px] w-auto object-contain"
              priority
            />
            <div>
              <h1 className="text-xl font-bold">DOXERA+</h1>
              <p className="text-sm text-muted">Gestion documentaire</p>
            </div>
          </div>

          <h2 className="text-2xl font-semibold mb-1">Connexion</h2>
          <p className="text-muted mb-6">Connectez-vous à votre espace</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login" className="block text-sm font-medium mb-1">
                Identifiant
              </label>
              <input
                id="login"
                type="text"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                placeholder="Votre identifiant"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-border bg-white px-3 py-2 pr-10 text-sm outline-none focus:border-primary-light focus:ring-1 focus:ring-primary-light"
                  placeholder="Votre mot de passe"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50 transition-colors"
            >
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>
        </div>
      </div>

      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary to-primary-light items-center justify-center p-12">
        <div className="max-w-md text-white">
          <Image
            src="/doxera_logo_transparent.png"
            alt="Doxera+"
            width={216}
            height={72}
            className="mb-6 h-[72px] w-auto object-contain opacity-90 brightness-0 invert"
            priority
          />
          <h2 className="text-3xl font-bold mb-4">DOXERA+</h2>
          <p className="text-lg opacity-90 leading-relaxed">
            Application de gestion électronique des documents, d&apos;archivage et de travail collaboratif.
          </p>
          <div className="mt-6 space-y-2 text-sm opacity-80">
            <p>✓ Centralisation sécurisée des documents</p>
            <p>✓ Circuit documentaire simplifié</p>
            <p>✓ Collaboration entre services</p>
            <p>✓ Traçabilité complète</p>
          </div>
        </div>
      </div>
    </div>
  );
}
