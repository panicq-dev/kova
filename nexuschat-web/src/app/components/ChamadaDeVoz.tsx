"use client";

import { useEffect, useRef, useState } from "react";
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
import Avatar from "./Avatar";

const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-elevado";

export default function ChamadaDeVoz({ url, token, nome, privada, onSair }: {
    url: string;
    token: string;
    nome: string;
    privada: boolean;
    onSair: () => void;
}) {
    const [erro, setErro] = useState("");

    return (
        <LiveKitRoom
            serverUrl={url}
            token={token}
            connect
            audio
            onError={(e) => { if (e instanceof ConnectionError) setErro("Não foi possível conectar à chamada."); }}
            onMediaDeviceFailure={(_, tipo) => { if (tipo === "audioinput") setErro("Sem acesso ao microfone. Você só consegue ouvir."); }}
            role="region"
            aria-label={`Chamada de voz em ${nome}`}
            className="shrink-0 border-t border-linha p-2"
        >
            <RoomAudioRenderer />
            <div className="flex items-center gap-1 pl-1">
                <div className="min-w-0 flex-1">
                    <Estado privada={privada} />
                    <p title={nome} className="truncate text-xs text-texto-3">{nome}</p>
                </div>
                <Microfone />
                <BotaoTela />
                <button type="button" onClick={onSair} aria-label="Sair da chamada" title="Sair da chamada" className={`${botao} text-erro`}>
                    <PhoneOff size={16} strokeWidth={1.5} />
                </button>
            </div>
            {erro && <p role="alert" className="px-1 pt-1 text-xs text-erro">{erro}</p>}
            <Participantes />
        </LiveKitRoom>
    );
}

function Estado({ privada }: { privada: boolean }) {
    const estado = useConnectionState();
    const sozinho = useRemoteParticipants().length === 0;
    if (estado === ConnectionState.Connected && privada && sozinho) return <p role="status" className="text-sm font-medium text-ausente">Chamando…</p>;
    if (estado === ConnectionState.Connected) return <p role="status" className="text-sm font-medium text-online">Voz conectada</p>;
    return (
        <p role="status" className="text-sm font-medium text-ausente">
            {estado === ConnectionState.Connecting ? "Conectando…" : estado === ConnectionState.Disconnected ? "Sem conexão" : "Reconectando…"}
        </p>
    );
}

function Microfone() {
    const { isMicrophoneEnabled } = useLocalParticipant();
    const rotulo = isMicrophoneEnabled ? "Silenciar microfone" : "Ligar microfone";
    return (
        <TrackToggle
            source={Track.Source.Microphone}
            showIcon={false}
            aria-label={rotulo}
            title={rotulo}
            className={`${botao} ${isMicrophoneEnabled ? "text-texto-2" : "text-erro"}`}
        >
            {isMicrophoneEnabled ? <Mic size={16} strokeWidth={1.5} /> : <MicOff size={16} strokeWidth={1.5} />}
        </TrackToggle>
    );
}

function BotaoTela() {
    const { isScreenShareEnabled } = useLocalParticipant();
    const rotulo = isScreenShareEnabled ? "Parar de compartilhar" : "Compartilhar tela";
    return (
        <TrackToggle
            source={Track.Source.ScreenShare}
            captureOptions={{ audio: true }}
            showIcon={false}
            aria-label={rotulo}
            title={rotulo}
            className={`${botao} ${isScreenShareEnabled ? "text-online" : "text-texto-2"}`}
        >
            <MonitorUp size={16} strokeWidth={1.5} />
        </TrackToggle>
    );
}

function Participantes() {
    const participantes = useParticipants();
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

    return (
        <>
            <ul aria-label="Na chamada" className="mt-1 flex max-h-40 flex-col overflow-y-auto">
                {participantes.filter((p) => p.name).map((p) => {
                    const sid = telas.find((t) => t.participant.identity === p.identity)?.publication.trackSid;
                    return <Participante key={p.identity} participante={p} onVerTela={sid ? () => setAssistindo(sid) : undefined} />;
                })}
            </ul>
            {tela && <TelaDe key={assistindo} tela={tela} onFechar={() => setAssistindo(null)} />}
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
