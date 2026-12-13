"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { registrarUsuario } from "@/services/authService";
import { botaoOlho, botaoPrincipal, campo, cartao, link, rotulo } from "../estilos";

export default function RegisterPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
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
            await registrarUsuario({ nomeDeUsuario, email, senha });
            router.push("/auth/login");
        } catch (err: unknown) {
            setErro(
                err instanceof Error && err.message
                    ? err.message
                    : "Não foi possível criar sua conta. Tente novamente."
            );
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div className={`w-full max-w-[440px] p-8 sm:p-10 ${cartao}`}>
            <div className="mb-8">
                <h1 className="font-titulo text-3xl font-medium leading-tight">Criar conta</h1>
                <p className="mt-2 text-[15px] text-texto-2">Escolha como você vai aparecer pra galera</p>
            </div>

            {erro && (
                <div role="alert" className="mb-5 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                    {erro}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label htmlFor="reg-email" className={rotulo}>E-mail</label>
                    <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={campo}
                    />
                </div>

                <div>
                    <label htmlFor="reg-usuario" className={rotulo}>Nome de usuário</label>
                    <input
                        id="reg-usuario"
                        type="text"
                        required
                        autoComplete="username"
                        value={nomeDeUsuario}
                        onChange={(e) => setNomeDeUsuario(e.target.value)}
                        className={campo}
                    />
                </div>

                <div>
                    <label htmlFor="reg-senha" className={rotulo}>Senha</label>
                    <div className="relative">
                        <input
                            id="reg-senha"
                            type={mostrarSenha ? "text" : "password"}
                            required
                            autoComplete="new-password"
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
                </div>

                <button type="submit" disabled={carregando} className={botaoPrincipal}>
                    {carregando ? "Criando conta…" : "Continuar"}
                </button>
            </form>

            <p className="mt-4 text-xs leading-relaxed text-texto-3">
                Ao se registrar, você concorda com os Termos de Serviço e a Política de Privacidade do Kova.
            </p>

            <Link href="/auth/login" className={`mt-4 inline-block text-sm ${link}`}>
                Já tem uma conta?
            </Link>
        </div>
    );
}
