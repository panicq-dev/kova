import * as signalR from "@microsoft/signalr";
import {fetchAutenticado, obterTokenValido, renovarSessao} from "@/services/authService";
import {MensagemSalva} from "@/services/chatPrivadoService";
import {AmigoResponse, Status, Visual} from "@/types/usuario";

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

export async function desfazerAmizade(amigoId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/amizade/${encodeURIComponent(amigoId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível desfazer a amizade.");
}

export interface PedidoAmizade extends Visual {
    amizadeId: string;
    usuarioId: string;
    nome: string;
    enviado: boolean;
    criadoEm: string;
}

export async function listarPedidos(): Promise<PedidoAmizade[]> {
    const response = await fetchAutenticado("/api/amizade/pedidos", {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error("Erro ao listar pedidos.");
    }

    const data: PedidoAmizade[] = await response.json();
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

const espera = (tentativa: number) => Math.min(1000 * 2 ** tentativa, 10_000);

function renovarSeRecusado(erro: unknown) {
    if (String(erro).includes("401")) renovarSessao();
}

export function ouvirAvisos({ aoAceitarAmizade, aoDesfazerAmizade, aoMudarPedidos, aoMudarPresenca, aoReceberPrivada, aoReceberNoServidor, aoMudarServidores, aoMudarPerfil, aoReceberChamada, aoAtenderChamada, aoEncerrarChamada, aoConectar }: {
    aoAceitarAmizade: () => void;
    aoDesfazerAmizade: (amigoId: string) => void;
    aoMudarPedidos: () => void;
    aoMudarPresenca: (usuarioId: string, status: Status, recado: string | null) => void;
    aoReceberPrivada: (mensagem: MensagemSalva) => void;
    aoReceberNoServidor: (chatId: string, servidorId: string, mencionado: boolean) => void;
    aoMudarServidores: () => void;
    aoMudarPerfil: () => void;
    aoReceberChamada: (amigoId: string, nome: string) => void;
    aoAtenderChamada: (amigoId: string) => void;
    aoEncerrarChamada: (amigoId: string) => void;
    aoConectar: () => void;
}): () => void {
    const conexao = new signalR.HubConnectionBuilder()
        .withUrl(`${process.env.NEXT_PUBLIC_API_URL}/chat`, { accessTokenFactory: obterTokenValido })
        .configureLogging(signalR.LogLevel.None)
        .withAutomaticReconnect({
            nextRetryDelayInMilliseconds: ({ previousRetryCount, retryReason }) => {
                renovarSeRecusado(retryReason);
                return espera(previousRetryCount);
            },
        })
        .build();

    conexao.on("AmizadeAceita", aoAceitarAmizade);
    conexao.on("AmizadeDesfeita", aoDesfazerAmizade);
    conexao.on("PresencaMudou", aoMudarPresenca);
    conexao.on("PedidosMudaram", aoMudarPedidos);
    conexao.on("ReceberMensagem", aoReceberPrivada);
    conexao.on("MensagemNoServidor", aoReceberNoServidor);
    conexao.on("ServidoresMudaram", aoMudarServidores);
    conexao.on("PerfilMudou", aoMudarPerfil);
    conexao.on("ChamadaRecebida", aoReceberChamada);
    conexao.on("ChamadaAtendida", aoAtenderChamada);
    conexao.on("ChamadaEncerrada", aoEncerrarChamada);
    conexao.onreconnected(aoConectar);

    let parado = false;
    async function iniciar() {
        for (let tentativa = 0; !parado; tentativa++) {
            try {
                await conexao.start();
                if (!parado) aoConectar();
                return;
            } catch (erro) {
                if (parado) return;
                renovarSeRecusado(erro);
                await new Promise((pronto) => setTimeout(pronto, espera(tentativa)));
            }
        }
    }
    iniciar();

    return () => { parado = true; conexao.stop().catch(() => {}); };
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