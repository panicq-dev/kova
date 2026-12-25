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
    public async Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto, string? respostaAId)
    {
        if (!await SaoAmigos(remetenteId, destinatarioId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, DestinatarioId = destinatarioId, Texto = texto };
        nova.RespostaAId = await RespostaValida(nova, respostaAId);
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
    public async Task<MensagemResponse?> EnviarNoChat(string remetenteId, string remetenteNome, string chatId, string texto, string? respostaAId)
    {
        if (!await PodeAcessarChat(remetenteId, chatId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, ChatId = chatId, Texto = texto };
        nova.RespostaAId = await RespostaValida(nova, respostaAId);
        var mencionados = await BuscarMencionados(chatId, texto);
        mencionados.Remove(remetenteId);
        nova.Mencoes.AddRange(mencionados.Select(id => new Mencao { UsuarioId = id }));

        await _mensagemRepositorio.Criar(nova);
        if (mencionados.Count > 0) await _hub.Clients.Users(mencionados).SendAsync("Mencionado");
        return ParaResponse(nova, remetenteNome);
    }

    // null se a mensagem não existir ou não for de uma conversa minha
    public async Task<MensagemResponse?> Reagir(string usuarioId, string mensagemId, string emoji)
    {
        if (await ObterDaMinhaConversa(usuarioId, mensagemId) is null) return null;

        await _mensagemRepositorio.AlternarReacao(mensagemId, usuarioId, emoji);
        return await _mensagemRepositorio.ObterResponse(mensagemId);
    }

    // null se a mensagem não for minha. Quem for mencionado só na edição não é avisado.
    public async Task<MensagemResponse?> Editar(string usuarioId, string mensagemId, string texto)
    {
        var mensagem = await ObterDaMinhaConversa(usuarioId, mensagemId);
        if (mensagem is null || mensagem.RemetenteId != usuarioId) return null;

        if (mensagem.Texto != texto)
        {
            mensagem.Texto = texto;
            mensagem.EditadaEm = DateTime.UtcNow;
            await _mensagemRepositorio.Salvar();
        }
        return await _mensagemRepositorio.ObterResponse(mensagemId);
    }

    private async Task<Mensagem?> ObterDaMinhaConversa(string usuarioId, string mensagemId)
    {
        var mensagem = await _mensagemRepositorio.ObterPorId(mensagemId);
        if (mensagem is null) return null;
        if (mensagem.ChatId is { } chatId) return await PodeAcessarChat(usuarioId, chatId) ? mensagem : null;

        // Privada: preciso ser uma das duas pessoas, e ainda sermos amigos.
        if (mensagem.RemetenteId != usuarioId && mensagem.DestinatarioId != usuarioId) return null;
        return await SaoAmigos(mensagem.RemetenteId, mensagem.DestinatarioId!) ? mensagem : null;
    }

    // Só vale responder a algo da mesma conversa; se não for, a mensagem vai sem a resposta.
    private async Task<string?> RespostaValida(Mensagem nova, string? respostaAId)
    {
        if (respostaAId is null || await _mensagemRepositorio.ObterPorId(respostaAId) is not { } original) return null;

        var mesmaConversa = nova.ChatId is not null
            ? original.ChatId == nova.ChatId
            : (original.RemetenteId == nova.RemetenteId && original.DestinatarioId == nova.DestinatarioId) ||
              (original.RemetenteId == nova.DestinatarioId && original.DestinatarioId == nova.RemetenteId);
        return mesmaConversa ? original.Id : null;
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
        EnviadaEm = mensagem.EnviadaEm,
        RespostaAId = mensagem.RespostaAId
    };

    private async Task<bool> SaoAmigos(string usuarioId1, string usuarioId2)
    {
        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(usuarioId1, usuarioId2);
        return amizade?.Status == AmizadeStatus.Aceito;
    }
}
