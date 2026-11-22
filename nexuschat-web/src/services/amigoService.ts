import {fetchAutenticado} from "@/services/authService";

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