import * as signalR from "@microsoft/signalr";
import { jwtDecode } from "jwt-decode";

let connection: signalR.HubConnection | null = null;

interface TokenPayload {
    sub?: string;
    nameid?: string;
    jti?: string;
}

function getDadosToken() {
    const token = localStorage.getItem("nexus_token") || "";
    if (!token) return { token: "", userId: undefined, tokenId: undefined };

    const decoded = jwtDecode<TokenPayload>(token);
    return {
        token,
        userId: decoded.nameid || decoded.sub,
        tokenId: decoded.jti,
    };
}

export const chatPrivado = {

    getTokenInfo() {
        return getDadosToken();
    },

    async connect(hubUrl: string) {
        // Reutiliza se já estiver conectado ou conectando
        if (
            connection &&
            connection.state !== signalR.HubConnectionState.Disconnected
        ) {
            return;
        }

        connection = new signalR.HubConnectionBuilder()
            .withUrl(hubUrl, { accessTokenFactory: () => localStorage.getItem("nexus_token") || "" })
            .configureLogging(signalR.LogLevel.None)
            .withAutomaticReconnect()
            .build();

        await connection.start();
    },

    onMessage(callback: (remetenteId: string, remetenteNome: string, mensagem: string) => void) {
        connection?.off("ReceberMensagem");
        connection?.on("ReceberMensagem", callback);
    },

    async sendMessage(destinatarioId: string, mensagem: string) {
        await connection?.invoke("EnviarMensagemPrivada", destinatarioId, mensagem);
    },

    async disconnect() {
        const conn = connection;
        connection = null; // Limpa antes de parar para evitar re-uso
        try {
            await conn?.stop();
        } catch {
            // Ignora erro de stop durante negociação (React StrictMode)
        }
    },
};
