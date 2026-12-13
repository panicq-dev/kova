import * as signalR from "@microsoft/signalr";
import { obterTokenValido } from "@/services/authService";


let connection: signalR.HubConnection | null = null;
export const chatService = {
    // conexão
    async connect(hubUrl: string) {
        if (connection) return; // se houver conexão, retorna sem fazer nada e deixando a conexão continuar rodando.

        connection = new signalR.HubConnectionBuilder() // se não houver, cria uma nova.
            .withUrl(hubUrl, { accessTokenFactory: obterTokenValido }) // renova o JWT ou manda pro login.
            .withAutomaticReconnect() // reconnect.
            .build(); // constroi a conexão

        await connection.start(); // inicia a conexão.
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
        await connection?.stop();
        connection = null;
    },
};