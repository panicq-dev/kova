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
    private readonly ServidorService _servidorService;

    public MensagemService(
        IMensagemRepositorio mensagemRepositorio,
        IAmizadeRepositorio amizadeRepositorio,
        IChatRepositorio chatRepositorio,
        IHubContext<ChatHub> hub,
        ServidorService servidorService)
    {
        _servidorService = servidorService;
        _mensagemRepositorio = mensagemRepositorio;
        _amizadeRepositorio = amizadeRepositorio;
        _chatRepositorio = chatRepositorio;
        _hub = hub;
    }

    public async Task<List<MensagemResponse>?> Historico(string usuarioId, string amigoId, string? antesDe)
    {
        if (!await SaoAmigos(usuarioId, amigoId)) return null;

        return await _mensagemRepositorio.ListarPrivadas(usuarioId, amigoId, antesDe);
    }

    public async Task<List<MensagemResponse>?> Buscar(string usuarioId, string amigoId, string texto)
    {
        return await SaoAmigos(usuarioId, amigoId) ? await _mensagemRepositorio.BuscarPrivadas(usuarioId, amigoId, texto) : null;
    }

    public async Task<List<MensagemResponse>?> Fixadas(string usuarioId, string amigoId)
    {
        return await SaoAmigos(usuarioId, amigoId) ? await _mensagemRepositorio.ListarFixadas(usuarioId, amigoId) : null;
    }

    public async Task<MensagemResponse?> Fixar(string usuarioId, string mensagemId)
    {
        var mensagem = await ObterDaMinhaConversa(usuarioId, mensagemId);
        if (mensagem is null || mensagem.ChatId is not null) return null;

        mensagem.Fixada = !mensagem.Fixada;
        await _mensagemRepositorio.Salvar();
        return await _mensagemRepositorio.ObterResponse(mensagemId);
    }

    public async Task<Mensagem?> Apagar(string usuarioId, string mensagemId)
    {
        var mensagem = await ObterDaMinhaConversa(usuarioId, mensagemId);
        if (mensagem is null || (mensagem.RemetenteId != usuarioId && !await PodeModerar(usuarioId, mensagem))) return null;

        await _mensagemRepositorio.Excluir(mensagem);
        return mensagem;
    }

    private async Task<bool> PodeModerar(string usuarioId, Mensagem mensagem)
    {
        return mensagem.ChatId is { } chatId
            && await _chatRepositorio.Buscar(chatId) is { } chat
            && (await _servidorService.ObterPermissoes(usuarioId, chat.ServidorId)).HasFlag(Permissao.GerenciarChats);
    }

    public async Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto, string? respostaAId, List<Anexo>? anexos = null)
    {
        if (!await SaoAmigos(remetenteId, destinatarioId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, DestinatarioId = destinatarioId, Texto = texto, Anexos = anexos ?? [] };
        nova.RespostaAId = await RespostaValida(nova, respostaAId);
        await _mensagemRepositorio.Criar(nova);
        return ParaResponse(nova, remetenteNome);
    }

    public Task<bool> PodeAcessarChat(string usuarioId, string chatId)
    {
        return _chatRepositorio.EhMembroDoChat(usuarioId, chatId);
    }

    public async Task<List<MensagemResponse>?> HistoricoDoChat(string usuarioId, string chatId, string? antesDe)
    {
        if (!await PodeAcessarChat(usuarioId, chatId)) return null;

        return await _mensagemRepositorio.ListarPorChat(chatId, antesDe);
    }

    public async Task<MensagemResponse?> EnviarNoChat(string remetenteId, string remetenteNome, string chatId, string texto, string? respostaAId, List<Anexo>? anexos = null)
    {
        if (!await PodeAcessarChat(remetenteId, chatId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, ChatId = chatId, Texto = texto, Anexos = anexos ?? [] };
        nova.RespostaAId = await RespostaValida(nova, respostaAId);
        var mencionados = await BuscarMencionados(chatId, texto);
        mencionados.Remove(remetenteId);
        nova.Mencoes.AddRange(mencionados.Select(id => new Mencao { UsuarioId = id }));

        await _mensagemRepositorio.Criar(nova);
        await AvisarNoServidor(remetenteId, chatId, mencionados);
        return ParaResponse(nova, remetenteNome);
    }

    public async Task<Anexo?> ObterAnexo(string usuarioId, string anexoId)
    {
        var anexo = await _mensagemRepositorio.ObterAnexo(anexoId);
        return anexo is not null && await ObterDaMinhaConversa(usuarioId, anexo.MensagemId) is not null ? anexo : null;
    }

    public async Task<MensagemResponse?> Reagir(string usuarioId, string mensagemId, string emoji)
    {
        if (await ObterDaMinhaConversa(usuarioId, mensagemId) is null) return null;

        await _mensagemRepositorio.AlternarReacao(mensagemId, usuarioId, emoji);
        return await _mensagemRepositorio.ObterResponse(mensagemId);
    }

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

        if (mensagem.RemetenteId != usuarioId && mensagem.DestinatarioId != usuarioId) return null;
        return await SaoAmigos(mensagem.RemetenteId, mensagem.DestinatarioId!) ? mensagem : null;
    }

    private async Task<string?> RespostaValida(Mensagem nova, string? respostaAId)
    {
        if (respostaAId is null || await _mensagemRepositorio.ObterPorId(respostaAId) is not { } original) return null;

        var mesmaConversa = nova.ChatId is not null
            ? original.ChatId == nova.ChatId
            : (original.RemetenteId == nova.RemetenteId && original.DestinatarioId == nova.DestinatarioId) ||
              (original.RemetenteId == nova.DestinatarioId && original.DestinatarioId == nova.RemetenteId);
        return mesmaConversa ? original.Id : null;
    }

    public Task<List<NaoLidasResponse>> ListarNaoLidas(string usuarioId)
    {
        return _mensagemRepositorio.ListarNaoLidas(usuarioId);
    }

    public async Task<bool> Ler(string usuarioId, string conversaId)
    {
        if (!await PodeAcessarChat(usuarioId, conversaId) && !await SaoAmigos(usuarioId, conversaId)) return false;

        await _mensagemRepositorio.MarcarComoLida(usuarioId, conversaId);
        return true;
    }

    private async Task AvisarNoServidor(string remetenteId, string chatId, HashSet<string> mencionados)
    {
        if (await _chatRepositorio.Buscar(chatId) is not { } chat) return;

        var outros = (await _mensagemRepositorio.ListarMembrosDoChat(chatId)).Where(id => id != remetenteId && !mencionados.Contains(id)).ToList();
        await _hub.Clients.Users(outros).SendAsync("MensagemNoServidor", chatId, chat.ServidorId, false);
        await _hub.Clients.Users(mencionados).SendAsync("MensagemNoServidor", chatId, chat.ServidorId, true);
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
        RespostaAId = mensagem.RespostaAId,
        Anexos = mensagem.Anexos.OrderBy(a => a.Nome).Select(a => new AnexoResponse { Id = a.Id, Nome = a.Nome, Tipo = a.Tipo, Tamanho = a.Tamanho }).ToList()
    };

    private async Task<bool> SaoAmigos(string usuarioId1, string usuarioId2)
    {
        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(usuarioId1, usuarioId2);
        return amizade?.Status == AmizadeStatus.Aceito;
    }
}
