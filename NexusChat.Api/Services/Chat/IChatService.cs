using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IChatService
{
    public Task<List<ChatResponse>?> ListarChats(string usuarioId, string servidorId);
    public Task<ChatResponse?> CriarChat(string usuarioId, CriarChatRequest request);
    public Task<ChatResponse?> EditarChat(string usuarioId, string chatId, EditarChatRequest request);
    public Task<bool> ExcluirChat(string usuarioId, string chatId);
    public Task<List<CategoriaResponse>?> ListarCategorias(string usuarioId, string servidorId);
    public Task<CategoriaResponse?> CriarCategoria(string usuarioId, string servidorId, SalvarCategoriaRequest request);
    public Task<CategoriaResponse?> RenomearCategoria(string usuarioId, string servidorId, string categoriaId, SalvarCategoriaRequest request);
    public Task<bool> ExcluirCategoria(string usuarioId, string servidorId, string categoriaId);
}
