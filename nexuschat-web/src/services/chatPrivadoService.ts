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
    fixada: boolean;
    respostaAId: string | null;
    respostaANome: string | null;
    respostaATexto: string | null;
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
    
    async getHistorico(amigoId: string, antesDe?: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/${encodeURIComponent(amigoId)}${antesDe ? `?antesDe=${encodeURIComponent(antesDe)}` : ""}`);
        if (!response.ok) throw new Error("Não foi possível carregar o histórico.");
        return response.json();
    },

    async buscar(amigoId: string, texto: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/${encodeURIComponent(amigoId)}/buscar?texto=${encodeURIComponent(texto)}`);
        if (!response.ok) throw new Error("Não foi possível buscar.");
        return response.json();
    },

    async listarFixadas(amigoId: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/${encodeURIComponent(amigoId)}/fixadas`);
        if (!response.ok) throw new Error("Não foi possível carregar as mensagens fixadas.");
        return response.json();
    },

    getTokenInfo() {
        return getDadosToken();
    },

    async connect(hubUrl: string, onReconectar?: () => void) {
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
        if (onReconectar) connection.onreconnected(onReconectar);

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

    onApagar(callback: (mensagemId: string) => void) {
        connection?.off("MensagemApagada");
        connection?.on("MensagemApagada", callback);
    },

    async apagar(mensagemId: string) {
        await connection?.invoke("ApagarMensagem", mensagemId);
    },

    async fixar(mensagemId: string) {
        await connection?.invoke("FixarMensagem", mensagemId);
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
