"use client";

import { FormEvent, ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { Hash, Plus, SendHorizontal } from "lucide-react";
import { chatService } from "@/services/chatGeralService";
import { chatPrivado, MensagemSalva } from "@/services/chatPrivadoService";
import { Chat, Membro } from "@/services/servidorService";
import { enviarAnexos } from "@/services/anexoService";
import { useAnexos } from "./Anexos";
import AvisoResposta from "./AvisoResposta";
import CampoComMencoes from "./CampoComMencoes";
import ListaMensagens from "./ListaMensagens";
import { useHistorico } from "./useHistorico";
import BotaoVoltar from "../BotaoVoltar";
import { AbrirPerfil } from "../PerfilUsuario";

type Status = "conectando" | "conectado" | "offline";

export default function ChatServidor({ chat, membros, podeModerar, boasVindas, onAbrirPerfil, onVoltar }: {
    chat: Chat;
    membros: Membro[];
    podeModerar: boolean;
    boasVindas: ReactNode;
    onAbrirPerfil: AbrirPerfil;
    onVoltar: () => void;
}) {
    const { id: chatId, nome } = chat;
    const [status, setStatus] = useState<Status>("conectando");
    const historico = useHistorico((antesDe) => chatService.getHistorico(chatId, antesDe));
    const { mensagens } = historico;
    const [meuNome] = useState(() => localStorage.getItem("nexus_username") ?? "");
    const [meuId] = useState(() => chatPrivado.getTokenInfo().userId);
    const [texto, setTexto] = useState("");
    const [erroEnvio, setErroEnvio] = useState("");
    const [respondendo, setRespondendo] = useState<MensagemSalva | null>(null);
    const [enviando, setEnviando] = useState(false);
    const anexos = useAnexos();
    const podeEnviar = status === "conectado" && !enviando && (!!texto.trim() || anexos.arquivos.length > 0);
    const formulario = useRef<HTMLFormElement>(null);

    function responder(mensagem: MensagemSalva) {
        setRespondendo(mensagem);
        formulario.current?.querySelector<HTMLInputElement>("input[type=text]")?.focus();
    }

    const aoReceber = useEffectEvent(historico.aoReceber);
    const aoMudar = useEffectEvent(historico.aoMudar);
    const aoApagar = useEffectEvent((id: string) => {
        historico.aoApagar(id);
        setRespondendo((atual) => (atual?.id === id ? null : atual));
    });
    const carregar = useEffectEvent(historico.carregar);

    useEffect(() => {
        let cancelado = false;
        const atualizar = (novo: Status) => {
            if (!cancelado) setStatus(novo);
        };

        const abrirChat = async () => {
            if (cancelado) return;
            try {
                chatService.onMessage((m) => { if (!cancelado) aoReceber(m); });
                chatService.onMudar((m) => { if (!cancelado) aoMudar(m); });
                chatService.onApagar((id) => { if (!cancelado) aoApagar(id); });
                await chatService.entrar(chatId);

                await carregar();
                atualizar("conectado");
            } catch {
                atualizar("offline");
            }
        };

        chatService
            .connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`, atualizar, abrirChat)
            .then(abrirChat)
            .catch(() => atualizar("offline"));

        return () => {
            cancelado = true;
            chatService.disconnect();
        };
    }, [chatId]);

    async function enviar(e: FormEvent) {
        e.preventDefault();
        if (!podeEnviar) return;

        setErroEnvio("");
        setEnviando(true);
        try {
            if (anexos.arquivos.length > 0) await enviarAnexos({ chatId }, texto.trim(), anexos.arquivos, respondendo?.id);
            else await chatService.sendMessage(chatId, texto.trim(), respondendo?.id);
            anexos.limpar();
            setRespondendo(null);
            setTexto("");
        } catch {
            setErroEnvio("Falha ao enviar a mensagem.");
        }
        setEnviando(false);
    }

    return (
        <div className="flex h-full flex-col bg-fundo">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-linha px-4">
                <BotaoVoltar onVoltar={onVoltar} />
                <Hash size={18} strokeWidth={1.5} className="shrink-0 text-texto-3" />
                <span className="truncate text-sm font-medium max-md:pr-10">{nome}</span>
            </header>

            {status === "offline" && (
                <p role="alert" className="mx-4 mt-4 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                    Não foi possível conectar ao chat. Verifique se o servidor está ativo.
                </p>
            )}

            <div className="flex flex-1 flex-col-reverse overflow-y-auto">
                <div className="py-4">
                    {historico.anteriores || <h2 className="px-4 font-titulo text-2xl font-medium">#{nome}</h2>}
                    {status === "conectado" && mensagens.length === 0 && (boasVindas ||
                        <p className="mt-1 px-4 text-sm text-texto-3">Nenhuma mensagem ainda</p>
                    )}
                    <ListaMensagens mensagens={mensagens} membros={membros} meuNome={meuNome} meuId={meuId} onReagir={chatService.reagir} onEditar={chatService.editar} onApagar={chatService.apagar} podeModerar={podeModerar} onResponder={responder} onAbrirPerfil={onAbrirPerfil} />
                </div>
            </div>

            <form ref={formulario} className="shrink-0 px-4 pb-6" onSubmit={enviar} onPaste={anexos.aoColar}>
                {respondendo && <AvisoResposta mensagem={respondendo} onCancelar={() => setRespondendo(null)} />}
                {erroEnvio && <p role="alert" className="mb-2 text-sm text-erro">{erroEnvio}</p>}
                {anexos.campo}
                {enviando && anexos.arquivos.length > 0 && <p role="status" className="mb-2 text-xs text-texto-3">Enviando anexos…</p>}
                <div className="flex h-12 items-center rounded-lg border border-linha bg-superficie px-3 transition-colors focus-within:border-destaque">
                    <button type="button" onClick={() => anexos.escolher()} aria-label="Anexar" title="Anexar" className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto">
                        <Plus size={18} strokeWidth={1.5} />
                    </button>
                    <CampoComMencoes
                        texto={texto}
                        onMudar={setTexto}
                        membros={membros}
                        placeholder={`Conversar em #${nome}`}
                        disabled={status !== "conectado"}
                    />
                    <button
                        type="submit"
                        aria-label="Enviar"
                        title="Enviar"
                        disabled={!podeEnviar}
                        className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-destaque-texto transition-colors hover:bg-elevado disabled:text-texto-3 disabled:hover:bg-transparent"
                    >
                        <SendHorizontal size={18} strokeWidth={1.5} />
                    </button>
                </div>
            </form>
        </div>
    );
}
