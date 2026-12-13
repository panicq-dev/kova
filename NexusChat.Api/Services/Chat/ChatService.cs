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

    // Devolve null se o usuário não faz parte do servidor.
    public async Task<ChatResponse?> CriarChat(string usuarioId, CriarChatRequest request)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, request.ServidorId))
            return null;

        var chat = await _chatRepositorio.Criar(request.Nome.Trim(), request.ServidorId);
        return new ChatResponse { Id = chat.Id, Nome = chat.Nome, ServidorId = chat.ServidorId };
    }
}
