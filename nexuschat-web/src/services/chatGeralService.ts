import * as signalR from "@microsoft/signalr";
import { obterTokenValido } from "@/services/authService";


let connection: signalR.HubConnection | null = null;
export const chatService = {
    // conexão
    async connect(hubUrl: string, onStatus: (status: "conectando" | "conectado" | "offline") => void) {
        if (connection) return;

        connection = new signalR.HubConnectionBuilder()
            .withUrl(hubUrl, { accessTokenFactory: obterTokenValido }) // renova o JWT ou manda pro login.
            .configureLogging(signalR.LogLevel.None) // em dev o React monta duas vezes e isso gerava um erro falso
            .withAutomaticReconnect()
            .build();

        connection.onreconnecting(() => onStatus("conectando"));
        connection.onreconnected(() => onStatus("conectado"));
        connection.onclose(() => onStatus("offline"));

        await connection.start();
    },

    // escutando mensagem
    onMessage(callback: (usuario: string, texto: string) => void) {
        connection?.off("ReceberMensagemGeral");
        connection?.on("ReceberMensagemGeral", callback);
    },

    // enviando mensagem
    async sendMessage(texto: string) {
        await connection?.invoke("EnviarMensagem", texto);
    },

    // desconexão
    async disconnect() {
        // Zera antes de parar: assim um novo connect() não reaproveita a conexão que está fechando.
        const atual = connection;
        connection = null;
        await atual?.stop().catch(() => {});
    },
};
