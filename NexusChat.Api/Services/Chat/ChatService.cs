using Livekit.Server.Sdk.Dotnet;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Models;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class ChatService : IChatService
{
    private readonly IChatRepositorio _chatRepositorio;
    private readonly ServidorService _servidorService;
    private readonly IConfiguration _config;

    public ChatService(IChatRepositorio chatRepositorio, ServidorService servidorService, IConfiguration config)
    {
        _chatRepositorio = chatRepositorio;
        _servidorService = servidorService;
        _config = config;
    }
        
    public async Task<List<ChatResponse>?> ListarChats(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var chats = await _chatRepositorio.ListarPorServidor(servidorId);
        return chats.Select(ParaResponse).ToList();
    }
    
    public async Task<ChatResponse?> CriarChat(string usuarioId, CriarChatRequest request)
    {
        if (!await PodeGerenciar(usuarioId, request.ServidorId) || !await CategoriaServe(request.CategoriaId, request.ServidorId))
            return null;

        return ParaResponse(await _chatRepositorio.Criar(request.Nome.Trim(), request.ServidorId, request.CategoriaId, request.EhDeVoz));
    }
    
    public async Task<ChatResponse?> EditarChat(string usuarioId, string chatId, EditarChatRequest request)
    {
        var chat = await _chatRepositorio.Buscar(chatId);
        if (chat is null
            || !await PodeGerenciar(usuarioId, chat.ServidorId)
            || !await CategoriaServe(request.CategoriaId, chat.ServidorId))
            return null;

        chat.Nome = request.Nome.Trim();
        chat.CategoriaId = request.CategoriaId;
        await _chatRepositorio.Salvar();
        return ParaResponse(chat);
    }
    public async Task<bool> ExcluirChat(string usuarioId, string chatId)
    {
        var chat = await _chatRepositorio.Buscar(chatId);
        if (chat is null || !await PodeGerenciar(usuarioId, chat.ServidorId)) return false;

        await _chatRepositorio.Excluir(chat);
        return true;
    }
    
    public async Task<List<CategoriaResponse>?> ListarCategorias(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var categorias = await _chatRepositorio.ListarCategorias(servidorId);
        return categorias.Select(ParaResponse).ToList();
    }
    
    public async Task<CategoriaResponse?> CriarCategoria(string usuarioId, string servidorId, SalvarCategoriaRequest request)
    {
        if (!await PodeGerenciar(usuarioId, servidorId)) return null;

        var categoria = new Categoria { Nome = request.Nome.Trim(), ServidorId = servidorId };
        await _chatRepositorio.CriarCategoria(categoria);
        return ParaResponse(categoria);
    }
    
    public async Task<CategoriaResponse?> RenomearCategoria(string usuarioId, string servidorId, string categoriaId, SalvarCategoriaRequest request)
    {
        if (!await PodeGerenciar(usuarioId, servidorId)) return null;
        var categoria = await _chatRepositorio.BuscarCategoria(categoriaId, servidorId);
        if (categoria is null) return null;

        categoria.Nome = request.Nome.Trim();
        await _chatRepositorio.Salvar();
        return ParaResponse(categoria);
    }
    
    public async Task<bool> ExcluirCategoria(string usuarioId, string servidorId, string categoriaId)
    {
        if (!await PodeGerenciar(usuarioId, servidorId)) return false;
        var categoria = await _chatRepositorio.BuscarCategoria(categoriaId, servidorId);
        if (categoria is null) return false;

        await _chatRepositorio.ExcluirCategoria(categoria);
        return true;
    }

    private async Task<bool> PodeGerenciar(string usuarioId, string servidorId) =>
        (await _servidorService.ObterPermissoes(usuarioId, servidorId)).HasFlag(Permissao.GerenciarChats);

    private async Task<bool> CategoriaServe(string? categoriaId, string servidorId) =>
        categoriaId is null || await _chatRepositorio.BuscarCategoria(categoriaId, servidorId) is not null;

    private static ChatResponse ParaResponse(Chat chat) => new()
    {
        Id = chat.Id,
        Nome = chat.Nome,
        ServidorId = chat.ServidorId,
        CategoriaId = chat.CategoriaId,
        EhDeVoz = chat.EhDeVoz
    };

    public async Task<Dictionary<string, List<string>>?> ListarNaVoz(string usuarioId, string servidorId, RoomServiceClient salas)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var naVoz = new Dictionary<string, List<string>>();
        var canais = (await _chatRepositorio.ListarPorServidor(servidorId)).Where(c => c.EhDeVoz).Select(c => c.Id).ToList();
        if (canais.Count == 0) return naVoz;

        var abertas = await salas.ListRooms(new ListRoomsRequest { Names = { canais } });
        foreach (var sala in abertas.Rooms)
        {
            var resposta = await salas.ListParticipants(new ListParticipantsRequest { Room = sala.Name });
            naVoz[sala.Name] = resposta.Participants.Select(p => p.Name).Order().ToList();
        }
        return naVoz;
    }

    public async Task<VozResponse?> EntrarNaVoz(string usuarioId, string nome, string chatId)
    {
        var chat = await _chatRepositorio.Buscar(chatId);
        if (chat is null || !chat.EhDeVoz
                         || !await _chatRepositorio.EhMembroDoServidor(usuarioId, chat.ServidorId))
            return null;

        var token = new AccessToken(_config["LiveKit:Key"], _config["LiveKit:Secret"])
            .WithIdentity(usuarioId)
            .WithName(nome)
            .WithTtl(TimeSpan.FromMinutes(5))
            .WithGrants(new VideoGrants { RoomJoin = true, Room = chat.Id })
            .ToJwt();

        return new VozResponse { Url = _config["LiveKit:Url"]!, Token = token };
    }

    private static CategoriaResponse ParaResponse(Categoria categoria) => new() { Id = categoria.Id, Nome = categoria.Nome };
}
