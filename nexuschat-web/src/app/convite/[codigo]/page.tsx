"use client";

import { Suspense, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { entrarNoServidor } from "@/services/servidorService";
import { botaoPrincipal, cartao, link } from "../../auth/estilos";

function Convite() {
    const { codigo } = useParams<{ codigo: string }>();
    const router = useRouter();
    const [entrando, setEntrando] = useState(false);
    const [erro, setErro] = useState("");

    async function entrar() {
        setErro("");
        setEntrando(true);
        // Sem sessão, entrarNoServidor manda pro login; o login lê isto e volta pra cá.
        sessionStorage.setItem("convite", codigo);

        try {
            await entrarNoServidor(codigo);
            sessionStorage.removeItem("convite");
            router.push("/");
        } catch (err) {
            // Sem token, a pessoa está indo pro login: o convite precisa continuar guardado.
            if (!localStorage.getItem("nexus_token")) return;
            sessionStorage.removeItem("convite");
            setErro(err instanceof Error ? err.message : "Não foi possível entrar no servidor.");
            setEntrando(false);
        }
    }

    return (
        <>
            {erro && (
                <p role="alert" className="mt-5 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                    {erro}
                </p>
            )}
            <button type="button" onClick={entrar} disabled={entrando} className={botaoPrincipal}>
                {entrando ? "Entrando…" : "Entrar no servidor"}
            </button>
        </>
    );
}

export default function ConvitePage() {
    return (
        <div className={`w-full max-w-[440px] p-8 sm:p-10 ${cartao}`}>
            <h1 className="font-titulo text-3xl font-medium leading-tight">Você recebeu um convite</h1>
            <p className="mt-2 text-[15px] text-texto-2">Entre no servidor para conversar com a galera</p>

            <Suspense fallback={<button type="button" disabled className={botaoPrincipal}>Entrar no servidor</button>}>
                <Convite />
            </Suspense>

            <Link href="/" className={`mt-6 inline-block text-sm ${link}`}>Voltar para o Kova</Link>
        </div>
    );
}
