"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize, Mic, MicOff, MonitorPlay, MonitorUp, PhoneOff, X } from "lucide-react";
import {
    type TrackReference,
    LiveKitRoom,
    RoomAudioRenderer,
    TrackToggle,
    useConnectionState,
    useIsSpeaking,
    useLocalParticipant,
    useParticipants,
    useRemoteParticipants,
    useTracks,
    VideoTrack,
} from "@livekit/components-react";
import { ConnectionError, ConnectionState, Participant, RemoteTrackPublication, Track } from "livekit-client";
import { tocarEfeito, tocarEmLoop } from "@/services/somService";
import Avatar from "./Avatar";
import PalcoDaChamada from "./PalcoDaChamada";

const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-elevado";

export type Toque = "chamando" | "semResposta";

export default function ChamadaDeVoz({ url, token, nome, toque, palco, onToque, onSair }: {
    url?: string;
    token?: string;
    nome: string;
    toque?: Toque;
    palco: HTMLElement | null;
    onToque: (toque?: Toque) => void;
    onSair: () => void;
}) {
    const [erro, setErro] = useState("");

    return (
        <LiveKitRoom
            serverUrl={url}
            token={token}
            connect
            audio
            onError={(e) => {
                if (!(e instanceof ConnectionError)) return;
                setErro("Não foi possível conectar à chamada.");
                onToque(undefined);
            }}
            onMediaDeviceFailure={(_, tipo) => { if (tipo) setErro(tipo === "audioinput" ? "Sem acesso ao microfone. Você só consegue ouvir." : "Sem acesso à câmera."); }}
            role="region"
            aria-label={`Chamada de voz em ${nome}`}
            className="shrink-0 border-t border-linha p-2"
        >
            <RoomAudioRenderer />
            <Conteudo nome={nome} toque={toque} palco={palco} erro={erro} onToque={onToque} onSair={onSair} />
        </LiveKitRoom>
    );
}

function Conteudo({ nome, toque, palco, erro, onToque, onSair }: {
    nome: string;
    toque?: Toque;
    palco: HTMLElement | null;
    erro: string;
    onToque: (toque?: Toque) => void;
    onSair: () => void;
}) {
    useToque(toque, onToque);
    useSonsDaSala();

    return (
        <>
            <div className="flex items-center gap-1 pl-1">
                <div className="min-w-0 flex-1">
                    <Estado chamando={toque === "chamando"} />
                    <p title={nome} className="truncate text-xs text-texto-3">{nome}</p>
                </div>
                <Microfone />
                <BotaoTela />
                <button type="button" onClick={onSair} aria-label="Sair da chamada" title="Sair da chamada" className={`${botao} text-erro`}>
                    <PhoneOff size={16} strokeWidth={1.5} />
                </button>
            </div>
            {erro && <p role="alert" className="px-1 pt-1 text-xs text-erro">{erro}</p>}
            {palco ? createPortal(<PalcoDaChamada amigo={nome} toque={toque} onSair={onSair} />, palco) : <Participantes />}
        </>
    );
}

function useToque(toque: Toque | undefined, onToque: (toque?: Toque) => void) {
    const acompanhado = useRemoteParticipants().length > 0;
    const mudar = useEffectEvent(onToque);

    useEffect(() => {
        if (toque !== "chamando") return;
        const parar = tocarEmLoop("chamando");
        const limite = setTimeout(() => mudar("semResposta"), 30000);
        return () => { parar(); clearTimeout(limite); };
    }, [toque]);

    useEffect(() => { if (acompanhado && toque) mudar(undefined); }, [acompanhado, toque]);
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

// o TrackToggle repete o aviso se a função mudar entre renderizações
function somDoMicrofone(ligado: boolean, peloUsuario: boolean) {
    if (peloUsuario) tocarEfeito(ligado ? "ligou" : "silenciou");
}

export function Microfone({ className = botao, tamanho = 16 }: { className?: string; tamanho?: number }) {
    const { isMicrophoneEnabled } = useLocalParticipant();
    const rotulo = isMicrophoneEnabled ? "Silenciar microfone" : "Ligar microfone";
    return (
        <TrackToggle
            source={Track.Source.Microphone}
            onChange={somDoMicrofone}
            showIcon={false}
            aria-label={rotulo}
            title={rotulo}
            className={`${className} ${isMicrophoneEnabled ? "text-texto-2" : "text-erro"}`}
        >
            {isMicrophoneEnabled ? <Mic size={tamanho} fill={tamanho > 16 ? "currentColor" : "none"} strokeWidth={1.5} /> : <MicOff size={tamanho} strokeWidth={1.5} />}
        </TrackToggle>
    );
}

export function BotaoTela({ className = botao, tamanho = 16 }: { className?: string; tamanho?: number }) {
    const { isScreenShareEnabled } = useLocalParticipant();
    const rotulo = isScreenShareEnabled ? "Parar de compartilhar" : "Compartilhar tela";
    return (
        <TrackToggle
            source={Track.Source.ScreenShare}
            captureOptions={{ audio: true }}
            showIcon={false}
            aria-label={rotulo}
            title={rotulo}
            className={`${className} ${isScreenShareEnabled ? "text-online" : "text-texto-2"}`}
        >
            <MonitorUp size={tamanho} strokeWidth={1.5} />
        </TrackToggle>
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

function Participantes() {
    const participantes = useParticipants();
    const { telaDe, dialogo } = useTelas();

    return (
        <>
            <ul aria-label="Na chamada" className="mt-1 flex max-h-40 flex-col overflow-y-auto">
                {participantes.filter((p) => p.name).map((p) => <Participante key={p.identity} participante={p} onVerTela={telaDe(p)} />)}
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

function Participante({ participante, onVerTela }: { participante: Participant; onVerTela?: () => void }) {
    const falando = useIsSpeaking(participante);
    const nome = participante.name!;
    return (
        <li className="flex h-8 items-center gap-2 px-1 text-sm text-texto-2">
            <span className={`rounded-full ring-2 ${falando ? "ring-online" : "ring-transparent"}`}><Avatar nome={nome} tamanho={22} /></span>
            <span className={`min-w-0 flex-1 truncate ${falando ? "text-texto" : ""}`}>{nome}</span>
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
