using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Models;
using NexusChat.Repositorio;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class MensagemService : IMensagemService
{
    private readonly IMensagemRepositorio _mensagemRepositorio;
    private readonly IAmizadeRepositorio _amizadeRepositorio;
    private readonly IChatRepositorio _chatRepositorio;

    public MensagemService(
        IMensagemRepositorio mensagemRepositorio,
        IAmizadeRepositorio amizadeRepositorio,
        IChatRepositorio chatRepositorio)
    {
        _mensagemRepositorio = mensagemRepositorio;
        _amizadeRepositorio = amizadeRepositorio;
        _chatRepositorio = chatRepositorio;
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
        await _mensagemRepositorio.Criar(nova);
        return ParaResponse(nova, remetenteNome);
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
