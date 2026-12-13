using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IChatService
{
    public Task<List<ChatResponse>?> ListarChats(string usuarioId, string servidorId);
    public Task<ChatResponse?> CriarChat(string usuarioId, CriarChatRequest request);
}
