"use client";

import { useState } from "react";
import { Check, MessageSquarePlus, Palette, UserPlus } from "lucide-react";
import { linkConvite, Permissao, pode, Servidor } from "@/services/servidorService";

const atalho = "flex h-10 items-center gap-2 rounded-lg bg-superficie px-3 text-sm font-medium transition-colors hover:bg-destaque hover:text-white";

// Aparece no chat vazio enquanto só eu estou no servidor. Cada atalho segue a permissão de quem vê.
export default function BoasVindas({ servidor, onPersonalizar, onCriarChat }: {
    servidor: Servidor;
    onPersonalizar: () => void;
    onCriarChat: () => void;
}) {
    const [resultado, setResultado] = useState<"copiado" | "erro" | null>(null);

    async function convidar(codigo: string) {
        try {
            await navigator.clipboard.writeText(linkConvite(codigo));
            setResultado("copiado");
        } catch {
            setResultado("erro");
        }
    }

    return (
        <section aria-labelledby="boas-vindas" className="mx-4 mt-4 max-w-xl rounded-xl border border-destaque/45 bg-destaque/10 p-5">
            <h3 id="boas-vindas" className="font-titulo text-lg font-medium">Seu servidor está pronto</h3>
            <p className="mt-1 text-sm text-texto-2">Chame os amigos e deixe tudo com a sua cara.</p>
            <div className="mt-4 flex flex-wrap gap-2">
                {servidor.codigoConvite && (
                    <button type="button" onClick={() => convidar(servidor.codigoConvite!)} className={atalho}>
                        {resultado === "copiado" ? <Check size={18} strokeWidth={1.5} /> : <UserPlus size={18} strokeWidth={1.5} />}
                        <span role="status">{resultado === "copiado" ? "Link copiado" : "Convidar amigos"}</span>
                    </button>
                )}
                {pode(servidor, Permissao.GerenciarServidor) && (
                    <button type="button" onClick={onPersonalizar} className={atalho}>
                        <Palette size={18} strokeWidth={1.5} />
                        Personalizar
                    </button>
                )}
                {pode(servidor, Permissao.GerenciarChats) && (
                    <button type="button" onClick={onCriarChat} className={atalho}>
                        <MessageSquarePlus size={18} strokeWidth={1.5} />
                        Criar chat
                    </button>
                )}
            </div>
            {resultado === "erro" && (
                <p role="alert" className="mt-3 break-all text-sm text-texto-2">
                    Não foi possível copiar. O link é {linkConvite(servidor.codigoConvite!)}
                </p>
            )}
        </section>
    );
}
