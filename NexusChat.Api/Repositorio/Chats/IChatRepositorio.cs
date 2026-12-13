using NexusChat.Models;

namespace NexusChat.Repositorio.Chats;

public interface IChatRepositorio
{
    public Task<bool> EhMembroDoServidor(string usuarioId, string servidorId);
    public Task<List<Chat>> ListarPorServidor(string servidorId);
    public Task<Chat> Criar(string nome, string servidorId);
}
