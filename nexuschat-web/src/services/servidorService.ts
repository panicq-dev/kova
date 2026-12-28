import { fetchAutenticado } from "@/services/authService";
import { Status, Visual } from "@/types/usuario";

export interface Servidor {
    id: string;
    nome: string;
    descricao: string | null;
    cor: string | null;
    corSecundaria: string | null;
    estampa: number;
    codigoConvite: string | null;
    souDono: boolean;
    permissoes: number;
}

export const Permissao = { Administrador: 1, GerenciarServidor: 2, GerenciarCargos: 4, GerenciarChats: 8, ExpulsarMembros: 16 };

export const PERMISSOES = [
    { valor: Permissao.Administrador, nome: "Administrador", descricao: "Tem todas as permissões. Só o dono pode dar." },
    { valor: Permissao.GerenciarServidor, nome: "Gerenciar servidor", descricao: "Mudar nome, descrição, cores, estampa e link de convite." },
    { valor: Permissao.GerenciarCargos, nome: "Gerenciar cargos", descricao: "Criar, editar e atribuir cargos, até o limite das próprias permissões." },
    { valor: Permissao.GerenciarChats, nome: "Gerenciar chats", descricao: "Criar, editar e excluir chats e categorias." },
    { valor: Permissao.ExpulsarMembros, nome: "Moderar membros", descricao: "Silenciar na voz, expulsar e banir quem não tem mais permissões que você." },
];

export function pode(servidor: Servidor, permissao: number): boolean {
    return (servidor.permissoes & permissao) !== 0;
}

// Mesma regra da API: só mexe em cargo até o que a pessoa tem, e em administrador só o dono.
export function podeMexer(servidor: Servidor, permissoes: number): boolean {
    return servidor.souDono || (!(permissoes & Permissao.Administrador) && (permissoes & ~servidor.permissoes) === 0);
}

export interface Cargo {
    id: string;
    nome: string;
    permissoes: number;
    cor: string;
    icone: string | null;
    posicao: number;
}

export type CargoEditado = Omit<Cargo, "id" | "posicao"> & { id?: string };

export interface Membro extends Visual {
    id: string;
    nome: string;
    status: Status;
    recado: string | null;
    dono: boolean;
    silenciado: boolean;
    cargos: Cargo[];
}

// Mesma regra da API.
export function podeModerar(servidor: Servidor, membro: Membro, meuId: string): boolean {
    return pode(servidor, Permissao.ExpulsarMembros) && !membro.dono && membro.id !== meuId
        && podeMexer(servidor, membro.cargos.reduce((soma, c) => soma | c.permissoes, 0));
}

export const linkConvite = (codigo: string) => `${window.location.origin}/convite/${codigo}`;

export async function listarServidores(): Promise<Servidor[]> {
    const response = await fetchAutenticado("/api/servidor");
    if (!response.ok) throw new Error("Não foi possível carregar os servidores.");
    return response.json();
}

export async function listarNaVoz(servidorId: string): Promise<Record<string, string[]>> {
    const response = await fetchAutenticado(`/api/chat/voz?servidorId=${encodeURIComponent(servidorId)}`);
    if (!response.ok) throw new Error("Não foi possível listar quem está na voz.");
    return response.json();
}

export async function entrarNaVoz(chatId: string): Promise<{ url: string; token: string }>{
    const response = await fetchAutenticado(`/api/chat/voz/${encodeURIComponent(chatId)}`, { method: "POST" });
    if (!response.ok){
        throw new Error("Não foi possível entrar no canal de voz.");
    }
    return response.json();
}

export async function contarServidoresEmComum(usuarioId: string): Promise<number> {
    const response = await fetchAutenticado(`/api/servidor/em-comum/${encodeURIComponent(usuarioId)}`);
    if (!response.ok) throw new Error("Não foi possível contar os servidores em comum.");
    return response.json();
}

export async function criarServidor(nome: string): Promise<Servidor> {
    const response = await fetchAutenticado("/api/servidor", {
        method: "POST",
        body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error("Não foi possível criar o servidor.");
    return response.json();
}

export async function entrarNoServidor(codigo: string): Promise<Servidor> {
    const response = await fetchAutenticado(`/api/servidor/entrar/${encodeURIComponent(codigo)}`, {
        method: "POST",
    });
    if (response.status === 404) throw new Error("Este convite não é válido.");
    if (response.status === 429) throw new Error("Muitas tentativas. Espere um minuto e tente de novo.");
    if (!response.ok) throw new Error("Não foi possível entrar no servidor.");
    return response.json();
}

export async function listarMembros(codigoConvite: string): Promise<Membro[]> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(codigoConvite)}`);
    if (!response.ok) throw new Error("Não foi possível carregar os membros.");
    return response.json();
}

export async function editarServidor(servidorId: string, dados: Pick<Servidor, "nome" | "descricao" | "cor" | "corSecundaria" | "estampa">): Promise<Servidor> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}`, {
        method: "PUT",
        body: JSON.stringify(dados),
    });
    if (!response.ok) throw new Error("Não foi possível salvar o servidor.");
    return response.json();
}

export async function trocarConvite(servidorId: string): Promise<Servidor> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/convite`, { method: "POST" });
    if (!response.ok) throw new Error("Não foi possível gerar um link novo.");
    return response.json();
}

export async function excluirServidor(servidorId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível excluir o servidor.");
}

export async function sairDoServidor(servidorId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/sair`, { method: "POST" });
    if (!response.ok) throw new Error("Não foi possível sair do servidor.");
}

export async function expulsarMembro(servidorId: string, membroId: string): Promise<void> {
    const response = await fetchAutenticado(
        `/api/servidor/${encodeURIComponent(servidorId)}/membros/${encodeURIComponent(membroId)}`,
        { method: "DELETE" },
    );
    if (!response.ok) throw new Error("Não foi possível expulsar o membro.");
}

export async function banirMembro(servidorId: string, membroId: string): Promise<void> {
    const response = await fetchAutenticado(urlRestricao(servidorId, "banidos", membroId), { method: "PUT" });
    if (!response.ok) throw new Error("Não foi possível banir o membro.");
}

export async function desbanir(servidorId: string, usuarioId: string): Promise<void> {
    const response = await fetchAutenticado(urlRestricao(servidorId, "banidos", usuarioId), { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível tirar o banimento.");
}

export async function listarBanidos(servidorId: string): Promise<{ id: string; nome: string }[]> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/banidos`);
    if (!response.ok) throw new Error("Não foi possível carregar os banidos.");
    return response.json();
}

export async function silenciarMembro(servidorId: string, membroId: string, silenciar: boolean): Promise<void> {
    const response = await fetchAutenticado(urlRestricao(servidorId, "silenciados", membroId), { method: silenciar ? "PUT" : "DELETE" });
    if (!response.ok) throw new Error("Não foi possível mudar a voz do membro.");
}

const urlRestricao = (servidorId: string, tipo: "banidos" | "silenciados", usuarioId: string) =>
    `/api/servidor/${encodeURIComponent(servidorId)}/${tipo}/${encodeURIComponent(usuarioId)}`;

export async function listarCargos(servidorId: string): Promise<Cargo[]> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/cargos`);
    if (!response.ok) throw new Error("Não foi possível carregar os cargos.");
    return response.json();
}

export async function salvarCargo(servidorId: string, cargo: CargoEditado): Promise<Cargo> {
    const base = `/api/servidor/${encodeURIComponent(servidorId)}/cargos`;
    const response = await fetchAutenticado(cargo.id ? `${base}/${encodeURIComponent(cargo.id)}` : base, {
        method: cargo.id ? "PUT" : "POST",
        body: JSON.stringify({ nome: cargo.nome, permissoes: cargo.permissoes, cor: cargo.cor, icone: cargo.icone }),
    });
    if (!response.ok) throw new Error("Não foi possível salvar o cargo.");
    return response.json();
}

export async function ordenarCargos(servidorId: string, cargoIds: string[]): Promise<void> {
    const response = await fetchAutenticado(`/api/servidor/${encodeURIComponent(servidorId)}/cargos/ordem`, {
        method: "PUT",
        body: JSON.stringify(cargoIds),
    });
    if (!response.ok) throw new Error("Não foi possível mudar a ordem dos cargos.");
}

export async function excluirCargo(servidorId: string, cargoId: string): Promise<void> {
    const response = await fetchAutenticado(
        `/api/servidor/${encodeURIComponent(servidorId)}/cargos/${encodeURIComponent(cargoId)}`,
        { method: "DELETE" },
    );
    if (!response.ok) throw new Error("Não foi possível excluir o cargo.");
}

const urlCargoDoMembro = (servidorId: string, cargoId: string, membroId: string) =>
    `/api/servidor/${encodeURIComponent(servidorId)}/cargos/${encodeURIComponent(cargoId)}/membros/${encodeURIComponent(membroId)}`;

export async function atribuirCargo(servidorId: string, cargoId: string, membroId: string): Promise<void> {
    const response = await fetchAutenticado(urlCargoDoMembro(servidorId, cargoId, membroId), { method: "PUT" });
    if (!response.ok) throw new Error("Não foi possível atribuir o cargo.");
}

export async function removerCargo(servidorId: string, cargoId: string, membroId: string): Promise<void> {
    const response = await fetchAutenticado(urlCargoDoMembro(servidorId, cargoId, membroId), { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível tirar o cargo.");
}

export interface Chat {
    id: string;
    nome: string;
    servidorId: string;
    categoriaId: string | null;
    ehDeVoz: boolean;
}

export interface Categoria {
    id: string;
    nome: string;
}

export async function listarChats(servidorId: string): Promise<Chat[]> {
    const response = await fetchAutenticado(`/api/chat?servidorId=${encodeURIComponent(servidorId)}`);
    if (!response.ok) throw new Error("Não foi possível carregar os chats.");
    return response.json();
}

export async function salvarChat(servidorId: string, chat: Pick<Chat, "nome" | "categoriaId" | "ehDeVoz"> & { id?: string }): Promise<Chat> {
    const { id, nome, categoriaId, ehDeVoz } = chat;
    const response = await fetchAutenticado(id ? `/api/chat/${encodeURIComponent(id)}` : "/api/chat", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(id ? { nome, categoriaId } : { nome, categoriaId, ehDeVoz, servidorId }),
    });
    if (!response.ok) throw new Error("Não foi possível salvar o chat.");
    return response.json();
}

export async function excluirChat(chatId: string): Promise<void> {
    const response = await fetchAutenticado(`/api/chat/${encodeURIComponent(chatId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível excluir o chat.");
}

const urlCategorias = (servidorId: string) => `/api/servidor/${encodeURIComponent(servidorId)}/categorias`;

export async function listarCategorias(servidorId: string): Promise<Categoria[]> {
    const response = await fetchAutenticado(urlCategorias(servidorId));
    if (!response.ok) throw new Error("Não foi possível carregar as categorias.");
    return response.json();
}

export async function salvarCategoria(servidorId: string, nome: string, id?: string): Promise<Categoria> {
    const base = urlCategorias(servidorId);
    const response = await fetchAutenticado(id ? `${base}/${encodeURIComponent(id)}` : base, {
        method: id ? "PUT" : "POST",
        body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error("Não foi possível salvar a categoria.");
    return response.json();
}

export async function excluirCategoria(servidorId: string, id: string): Promise<void> {
    const response = await fetchAutenticado(`${urlCategorias(servidorId)}/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Não foi possível excluir a categoria.");
}
