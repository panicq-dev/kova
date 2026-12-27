import * as signalR from "@microsoft/signalr";
import { jwtDecode } from "jwt-decode";
import { Anexo } from "@/services/anexoService";
import { expulsar, fetchAutenticado, obterTokenValido } from "@/services/authService";

export interface MensagemSalva {
    id: string;
    remetenteId: string;
    destinatarioId: string | null;
    chatId: string | null;
    remetenteNome: string;
    texto: string;
    enviadaEm: string;
    editadaEm: string | null;
    respostaAId: string | null;
    reacoes: { emoji: string; usuarioId: string }[];
    anexos: Anexo[];
}

let connection: signalR.HubConnection | null = null;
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
        expulsar();
    }

    const userId = decoded.nameid || decoded.sub;
    if (!userId) expulsar();

    return { token, userId, tokenId: decoded.jti };
}


export const chatPrivado = {
    
    async getHistorico(amigoId: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/${encodeURIComponent(amigoId)}`);
        if (!response.ok) throw new Error("Não foi possível carregar o histórico.");
        return response.json();
    },

    getTokenInfo() {
        return getDadosToken();
    },

    async connect(hubUrl: string) {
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

    onMessage(callback: (mensagem: MensagemSalva) => void) {
        connection?.off("ReceberMensagem");
        connection?.on("ReceberMensagem", callback);
    },

    onMudar(callback: (mensagem: MensagemSalva) => void) {
        connection?.off("MensagemMudou");
        connection?.on("MensagemMudou", callback);
    },

    async reagir(mensagemId: string, emoji: string) {
        await connection?.invoke("Reagir", mensagemId, emoji);
    },

    async editar(mensagemId: string, texto: string) {
        await connection?.invoke("EditarMensagem", mensagemId, texto);
    },

    async sendMessage(destinatarioId: string, mensagem: string, respostaAId?: string) {
        await connection?.invoke("EnviarMensagemPrivada", destinatarioId, mensagem, respostaAId ?? null);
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
