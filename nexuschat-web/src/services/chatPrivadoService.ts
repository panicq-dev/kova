import * as signalR from "@microsoft/signalr";
import { jwtDecode } from "jwt-decode";
import { expulsar, obterTokenValido } from "@/services/authService";

export interface MensagemLayout {
    usuario: string,
    mensagem: string,
}

let connection: signalR.HubConnection | null = null;
let mensagens: MensagemLayout[] | null = null;
interface TokenPayload {
    sub?: string;
    nameid?: string;
    jti?: string;
}

function getDadosToken() {
    const token = localStorage.getItem("nexus_token");
    if (!token) expulsar();

    let decoded: TokenPayload;
    try {
        decoded = jwtDecode<TokenPayload>(token);
    } catch {
        expulsar(); // token corrompido
    }

    const userId = decoded.nameid || decoded.sub;
    if (!userId) expulsar();

    return { token, userId, tokenId: decoded.jti };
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
            .withUrl(hubUrl, { accessTokenFactory: obterTokenValido })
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
        let usuarioQueEnvia = getDadosToken().userId;
        const objetoMensagem: MensagemLayout = {
            usuario: usuarioQueEnvia,
            mensagem: mensagem
        };
    },

    async disconnect() {
        const conn = connection;
        connection = null; 
        try {
            await conn?.stop();
        } catch {
        }
    },
};
