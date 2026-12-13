using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class ChatService : IChatService
{
    private readonly IChatRepositorio _chatRepositorio;

    public ChatService(IChatRepositorio chatRepositorio)
    {
        _chatRepositorio = chatRepositorio;
    }

    // null se não fizer parte do servidor
    public async Task<List<ChatResponse>?> ListarChats(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var chats = await _chatRepositorio.ListarPorServidor(servidorId);
        return chats.Select(c => new ChatResponse { Id = c.Id, Nome = c.Nome, ServidorId = c.ServidorId }).ToList();
    }

    // null se não fizer parte do servidor
    public async Task<ChatResponse?> CriarChat(string usuarioId, CriarChatRequest request)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, request.ServidorId))
            return null;

        var chat = await _chatRepositorio.Criar(request.Nome.Trim(), request.ServidorId);
        return new ChatResponse { Id = chat.Id, Nome = chat.Nome, ServidorId = chat.ServidorId };
    }
}
