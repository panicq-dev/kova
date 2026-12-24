"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Hash } from "lucide-react";
import { loginUsuario } from "@/services/authService";
import PreviaConversa from "@/app/components/PreviaConversa";
import { botaoOlho, botaoPrincipal, campo, cartao, link, rotulo } from "../estilos";

export default function LoginPage() {
    const router = useRouter();
    const [nomeDeUsuario, setNomeDeUsuario] = useState("");
    const [senha, setSenha] = useState("");
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setErro(null);
        setCarregando(true);

        try {
            await loginUsuario({ nomeDeUsuario, senha });
            // Veio de um link de convite sem estar logado: volta pra ele.
            const convite = sessionStorage.getItem("convite");
            sessionStorage.removeItem("convite");
            router.push(convite ? `/convite/${encodeURIComponent(convite)}` : "/");
        } catch (err: unknown) {
            setErro(
                err instanceof Error && err.message
                    ? err.message
                    : "Nome de usuário ou senha inválidos"
            );
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div className={`grid w-full max-w-[880px] overflow-hidden ${cartao} md:grid-cols-[1.05fr_1fr]`}>
            {/* Prévia do chat */}
            <aside className="hidden flex-col border-r border-linha bg-fundo md:flex">
                <div className="border-b border-linha px-6 py-4">
                    <p className="flex items-center gap-1 font-titulo font-medium">
                        <Hash size={16} strokeWidth={1.5} className="text-texto-3" />
                        geral
                    </p>
                    <p className="mt-1 text-xs text-texto-3">Onde a galera combina as partidas</p>
                </div>

                <div className="flex flex-1 flex-col justify-end px-6 py-6">
                    <PreviaConversa />
                </div>

                <div className="mx-6 mb-6 flex h-11 items-center rounded-lg bg-superficie px-3 text-sm text-texto-3">
                    Conversar em #geral
                </div>
            </aside>

            {/* Formulário */}
            <section className="flex flex-col justify-center p-8 sm:p-10">
                <div className="mb-8">
                    <h1 className="font-titulo text-3xl font-medium leading-tight">Entrar no Kova</h1>
                    <p className="mt-2 text-[15px] text-texto-2">
                        Seus amigos e conversas estão te esperando
                    </p>
                </div>

                {erro && (
                    <div role="alert" className="mb-5 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                        {erro}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="mb-5">
                        <label htmlFor="login-usuario" className={rotulo}>Nome de usuário</label>
                        <input
                            id="login-usuario"
                            type="text"
                            required
                            autoComplete="username"
                            value={nomeDeUsuario}
                            onChange={(e) => setNomeDeUsuario(e.target.value)}
                            className={campo}
                        />
                    </div>

                    <div>
                        <label htmlFor="login-senha" className={rotulo}>Senha</label>
                        <div className="relative">
                            <input
                                id="login-senha"
                                type={mostrarSenha ? "text" : "password"}
                                required
                                autoComplete="current-password"
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                className={`${campo} pr-11`}
                            />
                            <button
                                type="button"
                                onClick={() => setMostrarSenha(!mostrarSenha)}
                                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                                className={botaoOlho}
                            >
                                {mostrarSenha ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                            </button>
                        </div>
                        <span className={`mt-2 inline-block cursor-pointer text-sm ${link}`}>
                            Esqueceu sua senha?
                        </span>
                    </div>

                    <button type="submit" disabled={carregando} className={botaoPrincipal}>
                        {carregando ? "Entrando…" : "Entrar"}
                    </button>
                </form>

                <p className="mt-6 text-sm text-texto-2">
                    Ainda não tem conta?{" "}
                    <Link href="/auth/register" className={link}>Criar conta</Link>
                </p>
            </section>
        </div>
    );
}
