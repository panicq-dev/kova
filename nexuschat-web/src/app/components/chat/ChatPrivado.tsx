"use client";

import { FormEvent, Ref, useEffect, useRef, useState } from "react";
import { chatPrivado, MensagemSalva } from "@/services/chatPrivadoService";
import Avatar from "../Avatar";
import { enviarAnexos } from "@/services/anexoService";
import { useAnexos } from "./Anexos";
import AvisoResposta from "./AvisoResposta";
import { alternarFixada, lerFixadas } from "@/services/fixadasService";
import ListaMensagens, { Aviso } from "./ListaMensagens";
import PainelMensagens from "./PainelMensagens";
import { AbrirPerfil } from "../PerfilUsuario";
import { Status } from "@/types/usuario";
import {
    type LucideIcon,
    Phone,
    Video,
    Pin,
    Search,
    Inbox,
    SmilePlus,
    Gift,
    ImagePlus,
    Plus,
    Sticker,
} from "lucide-react";

export interface ChatPrivadoProps {
    amigo: { id: string; nomeDeUsuario: string };
    status?: Status;
    onAbrirPerfil: AbrirPerfil;
    onLigar: () => Promise<void>;
    emChamada: boolean;
    palco: Ref<HTMLDivElement>;
    avisos: Aviso[];
}

export default function ChatPrivado({ amigo, status, onAbrirPerfil, onLigar, emChamada, palco, avisos }: ChatPrivadoProps) {

    const [texto, setTexto] = useState("");
    const [mensagens, setMensagens] = useState<MensagemSalva[]>([]);
    const [conectando, setConectando] = useState(false);
    const [conectado, setConectado] = useState(false);
    const [erroConexao, setErroConexao] = useState("");
    const [meuId] = useState(() => chatPrivado.getTokenInfo().userId);
    const [respondendo, setRespondendo] = useState<MensagemSalva | null>(null);
    const [fixadas, setFixadas] = useState(() => lerFixadas(meuId));
    const [painel, setPainel] = useState<"buscar" | "fixadas" | null>(null);
    const [enviando, setEnviando] = useState(false);
    const anexos = useAnexos();
    const formulario = useRef<HTMLFormElement>(null);

    function responder(mensagem: MensagemSalva) {
        setRespondendo(mensagem);
        formulario.current?.querySelector("input")?.focus();
    }

    const fixar = (mensagemId: string) => setFixadas(alternarFixada(meuId, mensagemId));

    function irPara(mensagemId: string) {
        const linha = document.getElementById(`mensagem-${mensagemId}`);
        linha?.scrollIntoView({ block: "center" });
        linha?.animate([{ backgroundColor: "color-mix(in srgb, var(--color-destaque) 35%, transparent)" }, {}], 1500);
    }

    useEffect(() => {
        let cancelado = false;

        setMensagens([]);
        setRespondendo(null);
        setPainel(null);
        setConectado(false);
        setErroConexao("");

        const iniciarChat = async () => {
            setConectando(true);

            try {
                await chatPrivado.connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`);

                if (cancelado) return;

                // Verifica o historico
                chatPrivado.onMessage((m) => {
                    if (cancelado) return;
                    const dessaConversa =
                        m.remetenteId === amigo.id ||
                        (m.remetenteId === meuId && m.destinatarioId === amigo.id);
                    if (!dessaConversa) return;

                    setMensagens((prev) =>
                        prev.some((x) => x.id === m.id) ? prev : [...prev, m]
                    );
                });

                chatPrivado.onMudar((m) => {
                    if (!cancelado) setMensagens((atuais) => atuais.map((x) => (x.id === m.id ? m : x)));
                });

                const historico = await chatPrivado.getHistorico(amigo.id);
                if (cancelado) return;

                // historico primeiro
                setMensagens((aoVivo) => {
                    const ids = new Set(historico.map((m) => m.id));
                    return [...historico, ...aoVivo.filter((m) => !ids.has(m.id))];
                });

                setConectado(true);
                setConectando(false);

            } catch {
                if (cancelado) return;
                setConectado(false);
                setConectando(false);
                setErroConexao("Não foi possível conectar ao servidor.");
            }
        };

        iniciarChat();

        return () => {
            cancelado = true;
            chatPrivado.disconnect();
        };
    }, [amigo.id, meuId]);

    const handleEnviarMensagem = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!conectado || enviando || (!texto.trim() && anexos.arquivos.length === 0)) return;

        setEnviando(true);
        setErroConexao("");
        try {
            if (anexos.arquivos.length > 0) await enviarAnexos({ destinatarioId: amigo.id }, texto.trim(), anexos.arquivos, respondendo?.id);
            else await chatPrivado.sendMessage(amigo.id, texto.trim(), respondendo?.id);
            anexos.limpar();
            setRespondendo(null);
            setTexto("");
        } catch {
            setErroConexao("Falha ao enviar a mensagem.");
        }
        setEnviando(false);
    };

    const acoesTopo: { Icon: LucideIcon; rotulo: string; acao?: () => void; aberto?: boolean }[] = [
        ...(emChamada ? [] : [
            { Icon: Phone, rotulo: "Ligar", acao: () => onLigar().catch(() => setErroConexao("Não foi possível ligar.")) },
            { Icon: Video, rotulo: "Chamada de vídeo" },
        ]),
        { Icon: Pin, rotulo: "Mensagens fixadas", acao: () => setPainel(painel === "fixadas" ? null : "fixadas"), aberto: painel === "fixadas" },
        { Icon: Search, rotulo: "Buscar", acao: () => setPainel(painel === "buscar" ? null : "buscar"), aberto: painel === "buscar" },
        { Icon: Inbox, rotulo: "Caixa de entrada" },
    ];
    const acoesCampo: { Icon: LucideIcon; rotulo: string; acao?: () => void }[] = [
        { Icon: Gift, rotulo: "Presente" },
        { Icon: ImagePlus, rotulo: "Imagem", acao: () => anexos.escolher(true) },
        { Icon: Sticker, rotulo: "Figurinha" },
        { Icon: SmilePlus, rotulo: "Emoji" },
    ];
    const icone = "flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

    return (
        <div className="relative flex h-full flex-col bg-fundo">

            <header className={`flex h-12 shrink-0 items-center justify-between border-b px-4 ${emChamada ? "border-transparent bg-black" : "border-linha"}`}>
                <button
                    type="button"
                    onClick={(e) => onAbrirPerfil({ id: amigo.id, nome: amigo.nomeDeUsuario }, e.currentTarget)}
                    className="flex items-center gap-2"
                >
                    <Avatar nome={amigo.nomeDeUsuario} tamanho={24} status={status} borda={emChamada ? "#000" : "var(--color-fundo)"} />
                    <span className="text-sm font-medium text-texto">{amigo.nomeDeUsuario}</span>
                </button>

                <div className="flex items-center gap-1">
                    {acoesTopo.map(({ Icon, rotulo, acao, aberto }) => (
                        <button key={rotulo} type="button" onClick={acao} aria-label={rotulo} aria-expanded={aberto} title={rotulo} className={`${icone} aria-expanded:text-texto`}>
                            <Icon size={18} strokeWidth={1.5} />
                        </button>
                    ))}
                </div>
            </header>

            {painel && (
                <PainelMensagens
                    key={painel}
                    tipo={painel}
                    mensagens={painel === "buscar" ? mensagens : mensagens.filter((m) => fixadas.includes(m.id))}
                    onIr={irPara}
                    onDesafixar={fixar}
                    onFechar={() => setPainel(null)}
                />
            )}

            {emChamada && <div ref={palco} className="max-h-[60%] shrink-0 overflow-y-auto" />}

            <div className="flex flex-1 flex-col-reverse overflow-y-auto">
                <div className="mb-auto py-4">
                    <div className="mb-6 px-4">
                        <Avatar nome={amigo.nomeDeUsuario} tamanho={64} />
                        <h2 className="mt-4 font-titulo text-2xl font-medium text-texto">{amigo.nomeDeUsuario}</h2>
                        <p className="mt-1 text-sm text-texto-3">
                            Começo da sua conversa com @{amigo.nomeDeUsuario}
                        </p>
                    </div>

                    {erroConexao && (
                        <p role="alert" className="mx-4 mb-4 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                            {erroConexao}
                        </p>
                    )}

                    <div className="flex flex-col">
                        {mensagens.length === 0 && avisos.length === 0 && !conectando && (
                            <p className="px-4 text-sm text-texto-3">Nenhuma mensagem ainda</p>
                        )}

                        <ListaMensagens mensagens={mensagens} meuId={meuId} onReagir={chatPrivado.reagir} onEditar={chatPrivado.editar} onResponder={responder} onAbrirPerfil={onAbrirPerfil} fixadas={fixadas} onFixar={fixar} avisos={avisos} />
                    </div>
                </div>
            </div>

            <div className="shrink-0 px-4 pb-6">
                <form ref={formulario} onSubmit={handleEnviarMensagem} onPaste={anexos.aoColar}>
                    {respondendo && <AvisoResposta mensagem={respondendo} onCancelar={() => setRespondendo(null)} />}
                    {anexos.campo}
                    {enviando && anexos.arquivos.length > 0 && <p role="status" className="mb-2 text-xs text-texto-3">Enviando anexos…</p>}
                    <div className="flex h-12 items-center gap-2 rounded-lg border border-linha bg-superficie px-2 transition-colors focus-within:border-destaque">
                        <button type="button" onClick={() => anexos.escolher()} aria-label="Anexar" title="Anexar" className={icone}>
                            <Plus size={18} strokeWidth={1.5} />
                        </button>

                        <input
                            type="text"
                            value={texto}
                            onChange={(e) => setTexto(e.target.value)}
                            placeholder={conectando ? "Conectando…" : `Conversar com @${amigo.nomeDeUsuario}`}
                            disabled={!conectado}
                            autoComplete="off"
                            className="min-w-0 flex-1 bg-transparent text-sm text-texto outline-none placeholder:text-texto-3 disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <div className="flex items-center gap-1">
                            {acoesCampo.map(({ Icon, rotulo, acao }) => (
                                <button key={rotulo} type="button" onClick={acao} aria-label={rotulo} title={rotulo} className={icone}>
                                    <Icon size={18} strokeWidth={1.5} />
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
