"use client";

import { useState } from "react";
import {Mic, MicOff, MonitorUp, PhoneOff} from "lucide-react";
import {
    LiveKitRoom,
    RoomAudioRenderer,
    TrackToggle,
    useConnectionState,
    useIsSpeaking,
    useLocalParticipant,
    useParticipants,
    useTracks, VideoTrack,
} from "@livekit/components-react";
import { ConnectionError, ConnectionState, Participant, Track } from "livekit-client";
import Avatar from "./Avatar";
 
const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-elevado";

export default function ChamadaDeVoz({ url, token, nome, onSair }: {
    url: string;
    token: string;
    nome: string; // do canal
    onSair: () => void;
}) {
    const [erro, setErro] = useState("");

    return (
        <LiveKitRoom
            serverUrl={url}
            token={token}
            connect
            audio
            onError={(e) => { if (e instanceof ConnectionError) setErro("Não foi possível conectar à chamada."); }} // o do microfone vem aqui também
            onMediaDeviceFailure={() => setErro("Sem acesso ao microfone. Você só consegue ouvir.")}
            role="region"
            aria-label={`Chamada de voz em ${nome}`}
            className="shrink-0 border-t border-linha p-2"
        >
            <RoomAudioRenderer />
            <div className="flex items-center gap-1 pl-1">
                <div className="min-w-0 flex-1">
                    <Estado />
                    <p title={nome} className="truncate text-xs text-texto-3">{nome}</p>
                </div>
                <Microfone />
                <TrackToggle source={Track.Source.ScreenShare} captureOptions={{ audio: true }} showIcon={false}>
                    <MonitorUp size={16} />
                </TrackToggle>
                <button type="button" onClick={onSair} aria-label="Sair da chamada" title="Sair da chamada" className={`${botao} text-erro`}>
                    <PhoneOff size={16} strokeWidth={1.5} />
                </button>
            </div>
            {erro && <p role="alert" className="px-1 pt-1 text-xs text-erro">{erro}</p>}
            <Participantes />
            <Telas>
            </Telas>
        </LiveKitRoom>
    );
}


function Telas(){
    const telas = useTracks([Track.Source.ScreenShare])
    return (
        telas.map((t) => (
            <VideoTrack 
                key={t.publication.trackSid} 
                trackRef={t} 
                onClick={(e) => e.currentTarget.requestFullscreen()} />
        )))
}
function Estado() {
    const estado = useConnectionState();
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

function Participantes() {
    const participantes = useParticipants();
    return (
        <ul aria-label="Na chamada" className="mt-1 flex max-h-40 flex-col overflow-y-auto">
            {participantes.filter((p) => p.name).map((p) => <Participante key={p.identity} participante={p} />)}
        </ul>
    );
}

function Participante({ participante }: { participante: Participant }) {
    const falando = useIsSpeaking(participante);
    const nome = participante.name!; // vem no token; sem conexão ainda não existe, e a lista filtra
    return (
        <li className="flex h-8 items-center gap-2 px-1 text-sm text-texto-2">
            <span className={`rounded-full ring-2 ${falando ? "ring-online" : "ring-transparent"}`}><Avatar nome={nome} tamanho={22} /></span>
            <span className={`min-w-0 flex-1 truncate ${falando ? "text-texto" : ""}`}>{nome}</span>
            {falando && <span className="sr-only">falando</span>}
            {!participante.isMicrophoneEnabled && <MicOff size={14} strokeWidth={1.5} aria-label="Sem microfone" className="shrink-0 text-texto-3" />}
        </li>
    );
}
