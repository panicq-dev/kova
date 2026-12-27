import * as signalR from "@microsoft/signalr";
import { fetchAutenticado, obterTokenValido } from "@/services/authService";
import { MensagemSalva } from "@/services/chatPrivadoService";


let connection: signalR.HubConnection | null = null;
export const chatService = {
    async getHistorico(chatId: string, antesDe?: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/chat/${encodeURIComponent(chatId)}${antesDe ? `?antesDe=${encodeURIComponent(antesDe)}` : ""}`);
        if (!response.ok) throw new Error("Não foi possível carregar o histórico.");
        return response.json();
    },

    async connect(
        hubUrl: string,
        onStatus: (status: "conectando" | "offline") => void,
        onReconectar: () => void,
    ) {
        if (connection) return;

        connection = new signalR.HubConnectionBuilder()
            .withUrl(hubUrl, { accessTokenFactory: obterTokenValido })
            .configureLogging(signalR.LogLevel.None)
            .withAutomaticReconnect()
            .build();

        connection.onreconnecting(() => onStatus("conectando"));
        connection.onreconnected(onReconectar);
        connection.onclose(() => onStatus("offline"));

        await connection.start();
    },

    async entrar(chatId: string) {
        await connection?.invoke("EntrarNoChat", chatId);
    },

    onMessage(callback: (mensagem: MensagemSalva) => void) {
        connection?.off("ReceberMensagemGeral");
        connection?.on("ReceberMensagemGeral", callback);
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

    async reagir(mensagemId: string, emoji: string) {
        await connection?.invoke("Reagir", mensagemId, emoji);
    },

    async editar(mensagemId: string, texto: string) {
        await connection?.invoke("EditarMensagem", mensagemId, texto);
    },

    async sendMessage(chatId: string, texto: string, respostaAId?: string) {
        await connection?.invoke("EnviarMensagem", chatId, texto, respostaAId ?? null);
    },

    async disconnect() {
        const atual = connection;
        connection = null;
        await atual?.stop().catch(() => {});
    },
};
