import * as signalR from "@microsoft/signalr";
import { fetchAutenticado, obterTokenValido } from "@/services/authService";
import { MensagemSalva } from "@/services/chatPrivadoService";


let connection: signalR.HubConnection | null = null;
export const chatService = {
    // Todas as mensagens do chat, já salvas no banco.
    async getHistorico(chatId: string): Promise<MensagemSalva[]> {
        const response = await fetchAutenticado(`/api/mensagem/chat/${encodeURIComponent(chatId)}`);
        if (!response.ok) throw new Error("Não foi possível carregar o histórico.");
        return response.json();
    },

    // conexão
    async connect(
        hubUrl: string,
        onStatus: (status: "conectando" | "offline") => void,
        onReconectar: () => void,
    ) {
        if (connection) return;

        connection = new signalR.HubConnectionBuilder()
            .withUrl(hubUrl, { accessTokenFactory: obterTokenValido }) // renova o JWT ou manda pro login.
            .configureLogging(signalR.LogLevel.None) // em dev o React monta duas vezes e isso gerava um erro falso
            .withAutomaticReconnect()
            .build();

        connection.onreconnecting(() => onStatus("conectando"));
        connection.onreconnected(onReconectar);
        connection.onclose(() => onStatus("offline"));

        await connection.start();
    },

    // Só recebe as mensagens do chat depois de entrar nele. Vale por conexão: ao reconectar, entra de novo.
    async entrar(chatId: string) {
        await connection?.invoke("EntrarNoChat", chatId);
    },

    // escutando mensagem
    onMessage(callback: (mensagem: MensagemSalva) => void) {
        connection?.off("ReceberMensagemGeral");
        connection?.on("ReceberMensagemGeral", callback);
    },

    // reação ou edição: chega a mensagem inteira, já atualizada
    onMudar(callback: (mensagem: MensagemSalva) => void) {
        connection?.off("MensagemMudou");
        connection?.on("MensagemMudou", callback);
    },

    // de novo com o mesmo emoji, tira a reação
    async reagir(mensagemId: string, emoji: string) {
        await connection?.invoke("Reagir", mensagemId, emoji);
    },

    async editar(mensagemId: string, texto: string) {
        await connection?.invoke("EditarMensagem", mensagemId, texto);
    },

    // enviando mensagem
    async sendMessage(chatId: string, texto: string, respostaAId?: string) {
        await connection?.invoke("EnviarMensagem", chatId, texto, respostaAId ?? null);
    },

    // desconexão
    async disconnect() {
        // Zera antes de parar: assim um novo connect() não reaproveita a conexão que está fechando.
        const atual = connection;
        connection = null;
        await atual?.stop().catch(() => {});
    },
};
