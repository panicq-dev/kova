using NexusChat.Models;

namespace NexusChat.Repositorio.Chats;

public interface IChatRepositorio
{
    public Task<bool> EhMembroDoServidor(string usuarioId, string servidorId);
    public Task<bool> EhMembroDoChat(string usuarioId, string chatId);
    public Task<List<Chat>> ListarPorServidor(string servidorId);
    public Task<Chat?> Buscar(string chatId);
    public Task<Chat> Criar(string nome, string servidorId, string? categoriaId, bool ehDeVoz);
    public Task Excluir(Chat chat);
    public Task<List<Categoria>> ListarCategorias(string servidorId);
    public Task<Categoria?> BuscarCategoria(string categoriaId, string servidorId);
    public Task CriarCategoria(Categoria categoria);
    public Task ExcluirCategoria(Categoria categoria);
    public Task Salvar();
}
