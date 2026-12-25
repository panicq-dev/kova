using Microsoft.AspNetCore.SignalR;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Hubs;
using NexusChat.Models;
using NexusChat.Repositorio;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class MensagemService : IMensagemService
{
    private readonly IMensagemRepositorio _mensagemRepositorio;
    private readonly IAmizadeRepositorio _amizadeRepositorio;
    private readonly IChatRepositorio _chatRepositorio;
    private readonly IHubContext<ChatHub> _hub;

    public MensagemService(
        IMensagemRepositorio mensagemRepositorio,
        IAmizadeRepositorio amizadeRepositorio,
        IChatRepositorio chatRepositorio,
        IHubContext<ChatHub> hub)
    {
        _mensagemRepositorio = mensagemRepositorio;
        _amizadeRepositorio = amizadeRepositorio;
        _chatRepositorio = chatRepositorio;
        _hub = hub;
    }

    // null se não forem amigos
    public async Task<List<MensagemResponse>?> Historico(string usuarioId, string amigoId)
    {
        if (!await SaoAmigos(usuarioId, amigoId)) return null;

        return await _mensagemRepositorio.ListarPrivadas(usuarioId, amigoId);
    }

    // null se não forem amigos
    public async Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto)
    {
        if (!await SaoAmigos(remetenteId, destinatarioId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, DestinatarioId = destinatarioId, Texto = texto };
        await _mensagemRepositorio.Criar(nova);
        return ParaResponse(nova, remetenteNome);
    }

    public Task<bool> PodeAcessarChat(string usuarioId, string chatId)
    {
        return _chatRepositorio.EhMembroDoChat(usuarioId, chatId);
    }

    // null se não fizer parte do servidor do chat
    public async Task<List<MensagemResponse>?> HistoricoDoChat(string usuarioId, string chatId)
    {
        if (!await PodeAcessarChat(usuarioId, chatId)) return null;

        return await _mensagemRepositorio.ListarPorChat(chatId);
    }

    // null se não fizer parte do servidor do chat
    public async Task<MensagemResponse?> EnviarNoChat(string remetenteId, string remetenteNome, string chatId, string texto)
    {
        if (!await PodeAcessarChat(remetenteId, chatId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, ChatId = chatId, Texto = texto };
        var mencionados = await BuscarMencionados(chatId, texto);
        mencionados.Remove(remetenteId);
        nova.Mencoes.AddRange(mencionados.Select(id => new Mencao { UsuarioId = id }));

        await _mensagemRepositorio.Criar(nova);
        if (mencionados.Count > 0) await _hub.Clients.Users(mencionados).SendAsync("Mencionado");
        return ParaResponse(nova, remetenteNome);
    }

    public Task<List<MencoesResponse>> ListarMencoes(string usuarioId)
    {
        return _mensagemRepositorio.ListarMencoes(usuarioId);
    }

    public Task LerMencoes(string usuarioId, string chatId)
    {
        return _mensagemRepositorio.ExcluirMencoes(usuarioId, chatId);
    }

    private async Task<HashSet<string>> BuscarMencionados(string chatId, string texto)
    {
        var candidatos = TextoDeMencao.Candidatos(texto);
        if (candidatos.Count == 0) return [];

        var membros = await _mensagemRepositorio.BuscarMembrosPorNome(chatId, candidatos.SelectMany(n => n).Distinct().ToList());
        return candidatos
            .Select(nomes => nomes.Find(membros.ContainsKey))
            .OfType<string>()
            .Select(nome => membros[nome])
            .ToHashSet();
    }

    private static MensagemResponse ParaResponse(Mensagem mensagem, string remetenteNome) => new()
    {
        Id = mensagem.Id,
        RemetenteId = mensagem.RemetenteId,
        DestinatarioId = mensagem.DestinatarioId,
        ChatId = mensagem.ChatId,
        RemetenteNome = remetenteNome,
        Texto = mensagem.Texto,
        EnviadaEm = mensagem.EnviadaEm
    };

    private async Task<bool> SaoAmigos(string usuarioId1, string usuarioId2)
    {
        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(usuarioId1, usuarioId2);
        return amizade?.Status == AmizadeStatus.Aceito;
    }
}
