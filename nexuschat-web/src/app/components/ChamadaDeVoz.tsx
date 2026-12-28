"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize, Mic, MicOff, MonitorPlay, MonitorUp, PhoneOff, PictureInPicture2, X } from "lucide-react";
import {
    type TrackReference,
    LiveKitRoom,
    RoomAudioRenderer,
    useConnectionState,
    useIsSpeaking,
    useLocalParticipant,
    useLocalParticipantPermissions,
    useParticipants,
    useRemoteParticipants,
    useRoomContext,
    useTracks,
    VideoTrack,
} from "@livekit/components-react";
import { ConnectionError, ConnectionState, Participant, RemoteTrackPublication, Track } from "livekit-client";
import { alternarMicrofone, usePreferencias } from "@/services/preferenciasService";
import { tocarEfeito, tocarToque } from "@/services/somService";
import Avatar from "./Avatar";
import JanelaFlutuante, { useJanelaFlutuante } from "./JanelaFlutuante";
import PalcoDaChamada from "./PalcoDaChamada";
import { AbrirPerfil } from "./PerfilUsuario";

const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-elevado";

export default function ChamadaDeVoz({ url, token, nome, chamando, palco, lugarNaLista, onAtendida, onSemResposta, onSair, onAbrirPerfil }: {
    url?: string;
    token?: string;
    nome: string;
    chamando: boolean;
    palco: HTMLElement | null;
    lugarNaLista: HTMLElement | null;
    onAtendida: () => void;
    onSemResposta: () => void;
    onSair: () => void;
    onAbrirPerfil: AbrirPerfil;
}) {
    const [erro, setErro] = useState("");
    const { mudo, surdo } = usePreferencias();

    return (
        <LiveKitRoom
            serverUrl={url}
            token={token}
            connect
            audio={!mudo && !surdo}
            onError={(e) => {
                if (!(e instanceof ConnectionError)) return;
                setErro("Não foi possível conectar à chamada.");
                onAtendida();
            }}
            onMediaDeviceFailure={(_, tipo) => { if (tipo) setErro(tipo === "audioinput" ? "Sem acesso ao microfone. Você só consegue ouvir." : "Sem acesso à câmera."); }}
            role="region"
            aria-label={`Chamada de voz em ${nome}`}
            className="shrink-0 border-t border-linha p-2"
        >
            <RoomAudioRenderer muted={surdo} />
            <Conteudo nome={nome} chamando={chamando} palco={palco} lugarNaLista={lugarNaLista} erro={erro} onAtendida={onAtendida} onSemResposta={onSemResposta} onSair={onSair} onAbrirPerfil={onAbrirPerfil} />
        </LiveKitRoom>
    );
}

function Conteudo({ nome, chamando, palco, lugarNaLista, erro, onAtendida, onSemResposta, onSair, onAbrirPerfil }: {
    nome: string;
    chamando: boolean;
    palco: HTMLElement | null;
    lugarNaLista: HTMLElement | null;
    erro: string;
    onAtendida: () => void;
    onSemResposta: () => void;
    onSair: () => void;
    onAbrirPerfil: AbrirPerfil;
}) {
    useToque(chamando, onAtendida, onSemResposta);
    useAparelhos();
    useSonsDaSala();
    useVolumes();
    const { janela, abrir, alternarTela, escolhendo } = useJanelaFlutuante();
    const participantes = <Participantes onAbrirPerfil={onAbrirPerfil} />;

    return (
        <>
            <div className="flex items-center gap-1 pl-1">
                <div className="min-w-0 flex-1">
                    <Estado chamando={chamando} />
                    <p title={nome} className="truncate text-xs text-texto-3">{nome}</p>
                </div>
                <Microfone />
                <BotaoTela onAlternar={alternarTela} disabled={escolhendo} />
                {abrir && (
                    <button type="button" onClick={abrir} aria-label="Abrir janela flutuante" title="Abrir janela flutuante" className={`${botao} text-texto-2`}>
                        <PictureInPicture2 size={16} strokeWidth={1.5} />
                    </button>
                )}
                <button type="button" onClick={onSair} aria-label="Sair da chamada" title="Sair da chamada" className={`${botao} text-erro`}>
                    <PhoneOff size={16} strokeWidth={1.5} />
                </button>
            </div>
            {erro && <p role="alert" className="px-1 pt-1 text-xs text-erro">{erro}</p>}
            {palco
                ? createPortal(<PalcoDaChamada amigo={nome} chamando={chamando} botaoTela={{ onAlternar: alternarTela, disabled: escolhendo }} onSair={onSair} onAbrirPerfil={onAbrirPerfil} />, palco)
                : lugarNaLista ? createPortal(participantes, lugarNaLista) : participantes}
            {janela && createPortal(<JanelaFlutuante onSair={onSair} />, janela.document.body)}
        </>
    );
}

function useToque(chamando: boolean, onAtendida: () => void, onSemResposta: () => void) {
    const acompanhado = useRemoteParticipants().length > 0;
    const atendida = useEffectEvent(onAtendida);
    const semResposta = useEffectEvent(onSemResposta);

    useEffect(() => {
        if (!chamando) return;
        const parar = tocarToque();
        const limite = setTimeout(() => semResposta(), 30000);
        return () => { parar(); clearTimeout(limite); };
    }, [chamando]);

    useEffect(() => { if (acompanhado && chamando) atendida(); }, [acompanhado, chamando]);
}

function useAparelhos() {
    const sala = useRoomContext();
    const conectado = useConnectionState() === ConnectionState.Connected;
    const { mudo, surdo, microfoneId, saidaId } = usePreferencias();
    const silenciado = useSilenciado();

    useEffect(() => { sala.switchActiveDevice("audioinput", microfoneId, false).catch(console.error); }, [sala, microfoneId]);
    useEffect(() => { sala.switchActiveDevice("audiooutput", saidaId).catch(console.error); }, [sala, saidaId]);
    useEffect(() => {
        if (conectado) sala.localParticipant.setMicrophoneEnabled(!mudo && !surdo && !silenciado).catch(console.error);
    }, [sala, conectado, mudo, surdo, silenciado]);
}

// um moderador me tirou a permissão do microfone (a origem 2 do LiveKit)
function useSilenciado() {
    const origens = useLocalParticipantPermissions()?.canPublishSources ?? [];
    return origens.length > 0 && !origens.includes(2);
}

function useVolumes() {
    const outros = useRemoteParticipants();
    const { volumes } = usePreferencias();

    useEffect(() => {
        for (const p of outros) {
            const volume = (volumes[p.identity] ?? 100) / 100;
            p.setVolume(volume);
            p.setVolume(volume, Track.Source.ScreenShareAudio);
        }
    }, [outros, volumes]);
}

function useSonsDaSala() {
    const conectado = useConnectionState() === ConnectionState.Connected;
    const outros = useRemoteParticipants().length;
    const total = useRef(0);

    useEffect(() => {
        if (!conectado) return;
        const agora = outros + 1;
        if (agora !== total.current) tocarEfeito(agora > total.current ? "entrou" : "saiu");
        total.current = agora;
    }, [conectado, outros]);

    useEffect(() => () => {
        if (total.current > 0) tocarEfeito("saiu");
        total.current = 0;
    }, []);
}

function Estado({ chamando }: { chamando: boolean }) {
    const estado = useConnectionState();
    if (chamando) return <p role="status" className="text-sm font-medium text-ausente">Chamando…</p>;
    if (estado === ConnectionState.Connected) return <p role="status" className="text-sm font-medium text-online">Voz conectada</p>;
    return (
        <p role="status" className="text-sm font-medium text-ausente">
            {estado === ConnectionState.Connecting ? "Conectando…" : estado === ConnectionState.Disconnected ? "Sem conexão" : "Reconectando…"}
        </p>
    );
}

export function Microfone({ className = botao, tamanho = 16 }: { className?: string; tamanho?: number }) {
    const { isMicrophoneEnabled, localParticipant } = useLocalParticipant();
    const { mudo, surdo } = usePreferencias();
    const silenciado = useSilenciado();
    // o microfone falhou ao ligar: o clique tenta de novo em vez de silenciar
    const conectado = useConnectionState() === ConnectionState.Connected;
    const falhou = conectado && !isMicrophoneEnabled && !mudo && !surdo;
    const ligado = conectado ? isMicrophoneEnabled : !mudo && !surdo;
    const rotulo = silenciado ? "Um moderador silenciou você neste servidor" : ligado ? "Silenciar microfone" : "Ligar microfone";
    return (
        <button
            type="button"
            disabled={silenciado}
            onClick={() => { if (falhou) localParticipant.setMicrophoneEnabled(true).catch(console.error); else alternarMicrofone(); }}
            aria-label={rotulo}
            title={rotulo}
            className={`${className} ${ligado ? "text-texto-2" : "text-erro"}`}
        >
            {ligado ? <Mic size={tamanho} fill={tamanho > 16 ? "currentColor" : "none"} strokeWidth={1.5} /> : <MicOff size={tamanho} strokeWidth={1.5} />}
        </button>
    );
}

export type AcaoTela = { onAlternar: () => void; disabled: boolean };

export function BotaoTela({ onAlternar, disabled, className = botao, tamanho = 16 }: AcaoTela & { className?: string; tamanho?: number }) {
    const { isScreenShareEnabled } = useLocalParticipant();
    const rotulo = isScreenShareEnabled ? "Parar de compartilhar" : "Compartilhar tela";
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onAlternar}
            aria-label={rotulo}
            title={rotulo}
            className={`${className} ${isScreenShareEnabled ? "text-online" : "text-texto-2"}`}
        >
            <MonitorUp size={tamanho} strokeWidth={1.5} />
        </button>
    );
}

export function useTelas() {
    const faixas = useTracks([Track.Source.ScreenShare, Track.Source.ScreenShareAudio], { onlySubscribed: false });
    const telas = faixas.filter((f) => f.source === Track.Source.ScreenShare && !f.participant.isLocal);
    const [assistindo, setAssistindo] = useState<string | null>(null);
    const tela = telas.find((t) => t.publication.trackSid === assistindo);
    const dono = tela?.participant.identity;

    useEffect(() => {
        for (const { publication, participant } of faixas) {
            const quero = participant.identity === dono;
            if (publication instanceof RemoteTrackPublication && publication.isDesired !== quero) publication.setSubscribed(quero);
        }
    }, [faixas, dono]);

    return {
        telaDe: (p: Participant) => {
            const sid = telas.find((t) => t.participant.identity === p.identity)?.publication.trackSid;
            return sid ? () => setAssistindo(sid) : undefined;
        },
        dialogo: tela && <TelaDe key={assistindo} tela={tela} onFechar={() => setAssistindo(null)} />,
    };
}

function Participantes({ onAbrirPerfil }: { onAbrirPerfil: AbrirPerfil }) {
    const participantes = useParticipants();
    const { telaDe, dialogo } = useTelas();

    return (
        <>
            <ul aria-label="Na chamada" className="mt-1 flex max-h-40 flex-col overflow-y-auto">
                {participantes.filter((p) => p.name).map((p) => <Participante key={p.identity} participante={p} onVerTela={telaDe(p)} onAbrirPerfil={onAbrirPerfil} />)}
            </ul>
            {dialogo}
        </>
    );
}

function TelaDe({ tela, onFechar }: { tela: TrackReference; onFechar: () => void }) {
    const dialogo = useRef<HTMLDialogElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const titulo = `Tela de ${tela.participant.name}`;

    useEffect(() => { dialogo.current?.showModal(); }, []);

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-label={titulo}
            className="m-auto w-[min(1280px,calc(100vw-32px))] max-w-none rounded-2xl border border-linha bg-painel p-3 text-texto backdrop:bg-black/70"
        >
            <div className="mb-2 flex items-center gap-1">
                <h2 className="min-w-0 flex-1 truncate pl-1 text-sm font-medium">{titulo}</h2>
                <button type="button" onClick={() => video.current?.requestFullscreen()} aria-label="Tela cheia" title="Tela cheia" className={botao}>
                    <Maximize size={16} strokeWidth={1.5} />
                </button>
                <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar" title="Fechar" className={botao}>
                    <X size={16} strokeWidth={1.5} />
                </button>
            </div>
            <VideoTrack ref={video} trackRef={tela} className="aspect-video max-h-[calc(100vh-120px)] w-full rounded-lg bg-black object-contain" />
        </dialog>
    );
}

function Participante({ participante, onVerTela, onAbrirPerfil }: { participante: Participant; onVerTela?: () => void; onAbrirPerfil: AbrirPerfil }) {
    const falando = useIsSpeaking(participante);
    const nome = participante.name!;
    return (
        <li className="flex h-8 items-center gap-2 px-1 text-sm text-texto-2">
            <button
                type="button"
                title={participante.isLocal ? "Meu perfil" : "Volume e perfil"}
                onClick={(e) => onAbrirPerfil({ id: participante.identity, nome }, e.currentTarget)}
                className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md text-left transition-colors hover:bg-superficie hover:text-texto"
            >
                <span className={`rounded-full ring-2 ${falando ? "ring-online" : "ring-transparent"}`}><Avatar nome={nome} tamanho={22} /></span>
                <span className={`min-w-0 flex-1 truncate ${falando ? "text-texto" : ""}`}>{nome}</span>
            </button>
            {falando && <span className="sr-only">falando</span>}
            {onVerTela && (
                <button type="button" onClick={onVerTela} aria-label={`Ver a tela de ${nome}`} title="Ver a tela" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-online transition-colors hover:bg-elevado">
                    <MonitorPlay size={16} strokeWidth={1.5} />
                </button>
            )}
            {!participante.isMicrophoneEnabled && <MicOff size={14} strokeWidth={1.5} aria-label="Sem microfone" className="shrink-0 text-texto-3" />}
        </li>
    );
}
