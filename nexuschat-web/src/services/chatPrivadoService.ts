import * as signalR from "@microsoft/signalr";
import { jwtDecode } from "jwt-decode";
import { expulsar, fetchAutenticado, obterTokenValido } from "@/services/authService";

// Mesmo formato que a API salva no banco e manda pelo SignalR.
export interface MensagemSalva {
    id: string;
    remetenteId: string;
    destinatarioId: string | null; // só nas privadas
    chatId: string | null; // só nas de servidor
    remetenteNome: string;
    texto: string;
    enviadaEm: string; // ISO, UTC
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
        expulsar(); // token corrompido
    }

    const userId = decoded.nameid || decoded.sub;
    if (!userId) expulsar();

    return { token, userId, tokenId: decoded.jti };
}


export const chatPrivado = {
    
    // Últimas mensagens da conversa, já salvas no banco.
    async getHistorico(amigoId: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/${encodeURIComponent(amigoId)}`);
        if (!response.ok) throw new Error("Não foi possível carregar o histórico.");
        return response.json();
    },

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

    onMessage(callback: (mensagem: MensagemSalva) => void) {
        connection?.off("ReceberMensagem");
        connection?.on("ReceberMensagem", callback);
    },

    async sendMessage(destinatarioId: string, mensagem: string) {
        // A API salva no banco e devolve a mensagem pelo "ReceberMensagem".
        await connection?.invoke("EnviarMensagemPrivada", destinatarioId, mensagem);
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
