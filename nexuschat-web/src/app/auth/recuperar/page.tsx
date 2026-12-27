"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { pedirCodigoDeSenha, redefinirSenha } from "@/services/authService";
import { botaoPrincipal, campo, cartao, link, rotulo } from "../estilos";

export default function RecuperarPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [codigo, setCodigo] = useState("");
    const [senha, setSenha] = useState("");
    const [pedido, setPedido] = useState(false);
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState("");

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErro("");
        setCarregando(true);
        try {
            if (pedido) {
                await redefinirSenha(email, codigo, senha);
                router.push("/auth/login");
            } else {
                await pedirCodigoDeSenha(email);
                setPedido(true);
            }
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível continuar. Tente novamente.");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div className={`w-full max-w-[440px] p-8 sm:p-10 ${cartao}`}>
            <h1 className="font-titulo text-3xl font-medium leading-tight">Criar nova senha</h1>
            <p role="status" className="mb-8 mt-2 text-[15px] text-texto-2">
                {pedido
                    ? `Se houver uma conta com ${email}, o código chega em instantes. Olhe também o spam.`
                    : "Enviamos um código para o e-mail da sua conta"}
            </p>

            {erro && <p role="alert" className="mb-5 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">{erro}</p>}

            <form onSubmit={enviar} className="space-y-5">
                {pedido ? (
                    <>
                        <div>
                            <label htmlFor="rec-codigo" className={rotulo}>Código</label>
                            <input id="rec-codigo" key="codigo" autoFocus required inputMode="numeric" autoComplete="one-time-code" value={codigo} onChange={(e) => setCodigo(e.target.value)} className={campo} />
                        </div>
                        <div>
                            <label htmlFor="rec-senha" className={rotulo}>Nova senha</label>
                            <input id="rec-senha" type="password" required minLength={6} autoComplete="new-password" aria-describedby="rec-regra" value={senha} onChange={(e) => setSenha(e.target.value)} className={campo} />
                            <p id="rec-regra" className="mt-2 text-xs text-texto-3">Pelo menos 6 caracteres, com uma letra minúscula e um número</p>
                        </div>
                    </>
                ) : (
                    <div>
                        <label htmlFor="rec-email" className={rotulo}>E-mail</label>
                        <input id="rec-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
                    </div>
                )}
                <button type="submit" disabled={carregando} className={botaoPrincipal}>
                    {carregando ? "Aguarde…" : pedido ? "Salvar nova senha" : "Enviar código"}
                </button>
            </form>

            <div className="mt-4 flex justify-between text-sm">
                <Link href="/auth/login" className={link}>Voltar para o login</Link>
                {pedido && <button type="button" onClick={() => { setPedido(false); setCodigo(""); setErro(""); }} className={link}>Pedir outro código</button>}
            </div>
        </div>
    );
}
