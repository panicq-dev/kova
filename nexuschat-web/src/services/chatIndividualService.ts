import * as signalR from "@microsoft/signalr";

let connection: signalR.HubConnection | null = null;

export const chatService = {
    // conexão
    async connect(hubUrl: string, token = "") {
        if (connection) return; // se houver conexão, retorna sem fazer nada e deixando a conexão continuar rodando.

        connection = new signalR.HubConnectionBuilder() // se não houver, cria uma nova.
            .withUrl(hubUrl, { accessTokenFactory: () => token }) // usa o hubUrl e o JWT token.
            .withAutomaticReconnect() // reconnect.
            .build(); // constroi a conexão

        await connection.start(); // inicia a conexão.
    },

    // escutando mensagem
    onMessage(callback: (destinatarioId: string, remetenteId: string, texto: string) => void) {
        connection?.off("ReceberMensagem");
        connection?.on("ReceberMensagem", callback);
    },

    // enviando mensagem
    async sendMessage(destinatarioId: string, texto: string) {
        await connection?.invoke("EnviarMensagem", destinatarioId, texto);
    },

    // desconexão
    async disconnect() {
        await connection?.stop();
        connection = null;
    },
};