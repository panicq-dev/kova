using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class ChatService : IChatService
{
    private readonly IChatRepositorio _chatRepositorio;
    private readonly ServidorService _servidorService;

    public ChatService(IChatRepositorio chatRepositorio, ServidorService servidorService)
    {
        _chatRepositorio = chatRepositorio;
        _servidorService = servidorService;
    }

    // null se não fizer parte do servidor
    public async Task<List<ChatResponse>?> ListarChats(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var chats = await _chatRepositorio.ListarPorServidor(servidorId);
        return chats.Select(c => new ChatResponse { Id = c.Id, Nome = c.Nome, ServidorId = c.ServidorId }).ToList();
    }

    // null se não puder gerenciar os chats do servidor
    public async Task<ChatResponse?> CriarChat(string usuarioId, CriarChatRequest request)
    {
        var permissoes = await _servidorService.ObterPermissoes(usuarioId, request.ServidorId);
        if (!permissoes.HasFlag(Permissao.GerenciarChats))
            return null;

        var chat = await _chatRepositorio.Criar(request.Nome.Trim(), request.ServidorId);
        return new ChatResponse { Id = chat.Id, Nome = chat.Nome, ServidorId = chat.ServidorId };
    }
}
