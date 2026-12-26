"use client";
import {
    DisconnectButton, LiveKitRoom, RoomAudioRenderer, TrackToggle, useParticipants,
} from "@livekit/components-react";
import { Track } from "livekit-client";

export default function ChamadaVoz({ url, token, onSair }: {
    url: string; token: string; onSair: () => void;
}) {
    return (
        <LiveKitRoom serverUrl={url} token={token} connect audio onDisconnected={onSair}>
            <RoomAudioRenderer />
            <Participantes />
            <TrackToggle source={Track.Source.Microphone}>Microfone</TrackToggle>
            <DisconnectButton>Sair</DisconnectButton>
        </LiveKitRoom>
    );
}

function Participantes() {
    return useParticipants().map((p) => (
        <p key={p.identity} className={p.isSpeaking ? "text-destaque" : ""}>{p.name}</p>
    ));
}