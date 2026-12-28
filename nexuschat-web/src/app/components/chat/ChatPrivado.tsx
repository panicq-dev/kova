"use client";

import { FormEvent, Ref, useEffect, useEffectEvent, useRef, useState } from "react";
import { chatPrivado, MensagemSalva } from "@/services/chatPrivadoService";
import Avatar from "../Avatar";
import { enviarAnexos } from "@/services/anexoService";
import { useAnexos } from "./Anexos";
import AvisoResposta from "./AvisoResposta";
import ListaMensagens, { Aviso } from "./ListaMensagens";
import PainelMensagens from "./PainelMensagens";
import { useHistorico } from "./useHistorico";
import BotaoVoltar from "../BotaoVoltar";
import { AbrirPerfil } from "../PerfilUsuario";
import { Status } from "@/types/usuario";
import {
    type LucideIcon,
    Phone,
    Pin,
    Search,
    ImagePlus,
    Plus,
    SendHorizontal,
} from "lucide-react";

export interface ChatPrivadoProps {
    amigo: { id: string; nomeDeUsuario: string };
    status?: Status;
    onAbrirPerfil: AbrirPerfil;
    onLigar: () => Promise<void>;
    emChamada: boolean;
    palco: Ref<HTMLDivElement>;
    avisos: Aviso[];
    onVoltar: () => void;
}

export default function ChatPrivado({ amigo, status, onAbrirPerfil, onLigar, emChamada, palco, avisos, onVoltar }: ChatPrivadoProps) {

    const [texto, setTexto] = useState("");
    const historico = useHistorico((antesDe) => chatPrivado.getHistorico(amigo.id, antesDe));
    const { mensagens } = historico;
    const [conectando, setConectando] = useState(false);
    const [conectado, setConectado] = useState(false);
    const [erroConexao, setErroConexao] = useState("");
    const [meuId] = useState(() => chatPrivado.getTokenInfo().userId);
    const [respondendo, setRespondendo] = useState<MensagemSalva | null>(null);
    const [painel, setPainel] = useState<"buscar" | "fixadas" | null>(null);
    const [enviando, setEnviando] = useState(false);
    const anexos = useAnexos();
    const formulario = useRef<HTMLFormElement>(null);

    function responder(mensagem: MensagemSalva) {
        setRespondendo(mensagem);
        formulario.current?.querySelector<HTMLInputElement>("input[type=text]")?.focus();
    }

    const aoReceber = useEffectEvent((m: MensagemSalva) => {
        const dessaConversa = m.remetenteId === amigo.id || (m.remetenteId === meuId && m.destinatarioId === amigo.id);
        if (dessaConversa) historico.aoReceber(m);
    });
    const aoMudar = useEffectEvent(historico.aoMudar);
    const aoApagar = useEffectEvent((id: string) => {
        historico.aoApagar(id);
        setRespondendo((atual) => (atual?.id === id ? null : atual));
    });
    const carregar = useEffectEvent(historico.carregar);

    useEffect(() => {
        let cancelado = false;

        const iniciarChat = async () => {
            setConectando(true);

            try {
                await chatPrivado.connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`, () => { if (!cancelado) carregar().catch(() => setErroConexao("Não foi possível atualizar a conversa.")); });

                if (cancelado) return;

                chatPrivado.onMessage((m) => { if (!cancelado) aoReceber(m); });
                chatPrivado.onMudar((m) => { if (!cancelado) aoMudar(m); });
                chatPrivado.onApagar((id) => { if (!cancelado) aoApagar(id); });

                await carregar();
                if (cancelado) return;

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
        if (!podeEnviar) return;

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

    const acoesTopo: { Icon: LucideIcon; rotulo: string; acao: () => void; aberto?: boolean }[] = [
        ...(emChamada ? [] : [
            { Icon: Phone, rotulo: "Ligar", acao: () => onLigar().catch(() => setErroConexao("Não foi possível ligar.")) },
        ]),
        { Icon: Pin, rotulo: "Mensagens fixadas", acao: () => setPainel(painel === "fixadas" ? null : "fixadas"), aberto: painel === "fixadas" },
        { Icon: Search, rotulo: "Buscar", acao: () => setPainel(painel === "buscar" ? null : "buscar"), aberto: painel === "buscar" },
    ];
    const podeEnviar = conectado && !enviando && (!!texto.trim() || anexos.arquivos.length > 0);
    const icone = "flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

    return (
        <div className="relative flex h-full flex-col bg-fundo">

            <header className={`flex h-12 shrink-0 items-center justify-between border-b px-4 ${emChamada ? "border-transparent bg-black" : "border-linha"}`}>
                <BotaoVoltar onVoltar={onVoltar} />
                <button
                    type="button"
                    onClick={(e) => onAbrirPerfil({ id: amigo.id, nome: amigo.nomeDeUsuario }, e.currentTarget)}
                    className="mr-auto flex min-w-0 items-center gap-2"
                >
                    <Avatar nome={amigo.nomeDeUsuario} tamanho={24} status={status} borda={emChamada ? "#000" : "var(--color-fundo)"} />
                    <span className="truncate text-sm font-medium text-texto">{amigo.nomeDeUsuario}</span>
                </button>

                <div className="flex shrink-0 items-center gap-1">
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
                    amigoId={amigo.id}
                    versao={mensagens.map((m) => m.id + m.fixada + m.editadaEm).join()}
                    onIr={historico.irPara}
                    onDesafixar={chatPrivado.fixar}
                    onFechar={() => setPainel(null)}
                />
            )}

            {emChamada && <div ref={palco} className="max-h-[60%] shrink-0 overflow-y-auto" />}

            <div className="flex flex-1 flex-col-reverse overflow-y-auto">
                <div className="mb-auto py-4">
                    {historico.anteriores || <div className="mb-6 px-4">
                        <Avatar nome={amigo.nomeDeUsuario} tamanho={64} />
                        <h2 className="mt-4 font-titulo text-2xl font-medium text-texto">{amigo.nomeDeUsuario}</h2>
                        <p className="mt-1 text-sm text-texto-3">
                            Começo da sua conversa com @{amigo.nomeDeUsuario}
                        </p>
                    </div>}

                    {erroConexao && (
                        <p role="alert" className="mx-4 mb-4 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                            {erroConexao}
                        </p>
                    )}

                    <div className="flex flex-col">
                        {mensagens.length === 0 && avisos.length === 0 && !conectando && (
                            <p className="px-4 text-sm text-texto-3">Nenhuma mensagem ainda</p>
                        )}

                        <ListaMensagens mensagens={mensagens} meuId={meuId} onReagir={chatPrivado.reagir} onEditar={chatPrivado.editar} onApagar={chatPrivado.apagar} onResponder={responder} onAbrirPerfil={onAbrirPerfil} onFixar={chatPrivado.fixar} avisos={avisos} />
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
                            <button type="button" onClick={() => anexos.escolher(true)} aria-label="Imagem" title="Imagem" className={icone}>
                                <ImagePlus size={18} strokeWidth={1.5} />
                            </button>
                            <button type="submit" disabled={!podeEnviar} aria-label="Enviar" title="Enviar" className={`${icone} enabled:text-destaque-texto disabled:hover:bg-transparent`}>
                                <SendHorizontal size={18} strokeWidth={1.5} />
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
