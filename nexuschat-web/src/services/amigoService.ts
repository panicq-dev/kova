import * as signalR from "@microsoft/signalr";
import {fetchAutenticado, obterTokenValido} from "@/services/authService";
import {AmigoResponse, UsuarioResponse} from "@/types/usuario";

export interface SolicitacaoAmizadeResponse {
    sucesso: boolean,
    mensagem: string,
    codigo: string
}

export interface EnviarPedidoAmizadeRequest{
    destinatarioId:string
}

export async function enviarPedidoAmizade(destinatarioId: string | number): Promise<SolicitacaoAmizadeResponse> {
    const response = await fetchAutenticado("/api/amizade/enviar-pedido", {
        method: "POST",
        body: JSON.stringify({
            destinatarioId: String(destinatarioId)
        }),
    });

    const data: SolicitacaoAmizadeResponse = await response.json();

    if (!response.ok) {
        throw new Error(data.mensagem || "Erro ao enviar pedido de amizade.");
    }
    return data;
}

export async function listarAmigos(): Promise<AmigoResponse[]> {
    const response = await fetchAutenticado("/api/amizade/listar", {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error("Erro ao listar amigos.");
    }

    const data: AmigoResponse[] = await response.json();
    return data;
}

interface PedidoAmizadeResponse {
    amizadeId: string;
    solicitanteId: string;
    solicitanteNome: string;
    solicitanteEmail: string;
    criadoEm: string;
}

export async function listarPedidosRecebidos(): Promise<PedidoAmizadeResponse[]> {
    const response = await fetchAutenticado("/api/amizade/pedidos-recebidos", {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error("Erro ao listar pedidos.");
    }

    const data: PedidoAmizadeResponse[] = await response.json();
    return data;
}

export async function aceitarPedido(amizadeId: string): Promise<SolicitacaoAmizadeResponse> {
    const response = await fetchAutenticado("/api/amizade/aceitar-pedido", {
        method: "POST",
        body: JSON.stringify({ amizadeId }),
    });

    const data: SolicitacaoAmizadeResponse = await response.json();

    if (!response.ok) {
        throw new Error(data.mensagem || "Erro ao aceitar pedido.");
    }
    return data;
}

// Avisa quando alguém aceita um pedido que eu enviei. Devolve a função que para de escutar.
export function ouvirAmizadeAceita(callback: () => void): () => void {
    // Conexão própria: a do chat privado só existe com uma conversa aberta.
    const conexao = new signalR.HubConnectionBuilder()
        .withUrl(`${process.env.NEXT_PUBLIC_API_URL}/chat`, { accessTokenFactory: obterTokenValido })
        .configureLogging(signalR.LogLevel.None)
        .withAutomaticReconnect()
        .build();

    conexao.on("AmizadeAceita", callback);
    conexao.onreconnected(callback); // o aviso pode ter chegado enquanto estava sem conexão
    conexao.start().catch(() => {});

    return () => { conexao.stop().catch(() => {}); };
}

export async function recusarPedido(amizadeId: string): Promise<SolicitacaoAmizadeResponse> {
    const response = await fetchAutenticado(`/api/amizade/recusar-pedido/${amizadeId}`, {
        method: "DELETE",
    });

    const data: SolicitacaoAmizadeResponse = await response.json();

    if (!response.ok) {
        throw new Error(data.mensagem || "Erro ao recusar pedido.");
    }
    return data;
}