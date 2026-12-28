"use client";

import { ChevronDown, MicOff, MonitorPlay, Phone, Video, VideoOff } from "lucide-react";
import { TrackToggle, useIsSpeaking, useLocalParticipant, useMediaDeviceSelect, useParticipants, useTracks, VideoTrack } from "@livekit/components-react";
import { Participant, Track } from "livekit-client";
import { salvarPreferencias, usePreferencias } from "@/services/preferenciasService";
import Avatar from "./Avatar";
import { type AcaoTela, BotaoTela, Microfone, useTelas } from "./ChamadaDeVoz";
import { AbrirPerfil } from "./PerfilUsuario";

const grupo = "flex h-12 items-center rounded-xl border border-linha bg-fundo px-1";
const botao = "flex h-10 w-11 items-center justify-center rounded-lg transition-colors hover:bg-elevado";

export default function PalcoDaChamada({ amigo, chamando, botaoTela, onSair, onAbrirPerfil }: { amigo: string; chamando: boolean; botaoTela: AcaoTela; onSair: () => void; onAbrirPerfil: AbrirPerfil }) {
    const participantes = useParticipants().filter((p) => p.name || p.isLocal);
    const { telaDe, dialogo } = useTelas();

    return (
        <section aria-label={`Chamada com ${amigo}`} className="flex flex-col items-center gap-3 bg-black px-4 pb-4 pt-6">
            <ul aria-label="Na chamada" className="flex flex-wrap items-center justify-center gap-4">
                {participantes.map((p) => <Participante key={p.isLocal ? "eu" : p.identity} participante={p} onVerTela={telaDe(p)} onAbrirPerfil={onAbrirPerfil} />)}
                {chamando && (
                    <li aria-hidden className="relative">
                        {[0, 1].map((onda) => (
                            <span key={onda} className="onda-chamada absolute inset-0 rounded-full bg-online" style={{ animationDelay: `${onda}s` }} />
                        ))}
                        <Avatar nome={amigo} tamanho={80} />
                    </li>
                )}
            </ul>
            {chamando && (
                <p role="status" className="flex max-w-full items-baseline gap-1.5 text-sm text-texto-2">
                    <span className="truncate">Chamando <span className="font-medium text-texto">{amigo}</span></span>
                    <span aria-hidden className="flex gap-1">
                        {[0, 1, 2].map((ponto) => (
                            <span key={ponto} className="h-1 w-1 animate-bounce rounded-full bg-online motion-reduce:animate-none" style={{ animationDelay: `${ponto * 0.15}s` }} />
                        ))}
                    </span>
                </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
                <div className={grupo}>
                    <Microfone className={`${botao} [&:not(.text-erro)]:text-texto`} tamanho={20} />
                    <EscolherMicrofone />
                    <Camera />
                </div>
                <div className={grupo}>
                    <BotaoTela {...botaoTela} className={`${botao} [&:not(.text-online)]:text-texto`} tamanho={20} />
                </div>
                <button
                    type="button"
                    onClick={onSair}
                    aria-label="Sair da chamada"
                    title="Sair da chamada"
                    className="flex h-12 w-16 items-center justify-center rounded-xl bg-[#d22d39] text-white transition-colors hover:bg-[#b42831]"
                >
                    <Phone size={20} fill="currentColor" strokeWidth={1} className="rotate-[135deg]" />
                </button>
            </div>
            {dialogo}
        </section>
    );
}

export function Participante({ participante, compacto = false, onVerTela, onAbrirPerfil }: {
    participante: Participant;
    compacto?: boolean;
    onVerTela?: () => void;
    onAbrirPerfil?: AbrirPerfil;
}) {
    const falando = useIsSpeaking(participante);
    const camera = useTracks([Track.Source.Camera]).find((c) => c.participant.identity === participante.identity && !c.publication.isMuted);
    // antes de conectar a sala ainda não sabe o meu nome
    const nome = participante.name || localStorage.getItem("nexus_username") || "Você";
    const mudo = !!participante.name && !participante.isMicrophoneEnabled;

    return (
        <li title={nome} className="relative">
            <button
                type="button"
                disabled={!onAbrirPerfil || !participante.name}
                aria-label={participante.isLocal ? "Meu perfil" : `Volume e perfil de ${nome}`}
                onClick={(e) => onAbrirPerfil?.({ id: participante.identity, nome }, e.currentTarget)}
                className={`block ring-2 ring-offset-2 ring-offset-black transition-shadow ${camera ? "rounded-xl" : "rounded-full"} ${falando ? "ring-online" : "ring-transparent"}`}
            >
                {camera ? (
                    <VideoTrack trackRef={camera} className={`aspect-video ${compacto ? "w-36" : "w-80"} max-w-full rounded-xl object-cover ${participante.isLocal ? "-scale-x-100" : ""}`} />
                ) : (
                    <Avatar nome={nome} tamanho={compacto ? 56 : 80} />
                )}
            </button>
            <span className="sr-only">{nome}{falando && ", falando"}</span>
            {mudo && (
                <span role="img" aria-label="Sem microfone" className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-4 border-black bg-ocupado text-white">
                    <MicOff size={12} strokeWidth={2} />
                </span>
            )}
            {onVerTela && (
                <button
                    type="button"
                    onClick={onVerTela}
                    aria-label={`Ver a tela de ${nome}`}
                    title="Ver a tela"
                    className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border-4 border-black bg-online text-white"
                >
                    <MonitorPlay size={14} strokeWidth={2} />
                </button>
            )}
        </li>
    );
}

function EscolherMicrofone() {
    const { devices } = useMediaDeviceSelect({ kind: "audioinput" });
    const { microfoneId } = usePreferencias();
    return (
        <span className="relative flex h-10 w-7 items-center justify-center rounded-lg text-texto transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-destaque hover:bg-elevado">
            <ChevronDown size={16} strokeWidth={2} />
            <select
                aria-label="Escolher microfone"
                title="Escolher microfone"
                value={microfoneId}
                onChange={(e) => salvarPreferencias({ microfoneId: e.target.value })}
                className="absolute inset-0 cursor-pointer bg-superficie text-sm text-texto opacity-0"
            >
                <option value="default">Padrão do sistema</option>
                {devices.filter((d) => d.deviceId && d.deviceId !== "default").map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || "Microfone"}</option>)}
            </select>
        </span>
    );
}

function Camera() {
    const { isCameraEnabled } = useLocalParticipant();
    const rotulo = isCameraEnabled ? "Desligar câmera" : "Ligar câmera";
    return (
        <TrackToggle source={Track.Source.Camera} showIcon={false} aria-label={rotulo} title={rotulo} className={`${botao} text-texto`}>
            {isCameraEnabled ? <Video size={20} fill="currentColor" strokeWidth={2} /> : <VideoOff size={20} strokeWidth={2} />}
        </TrackToggle>
    );
}
