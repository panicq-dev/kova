using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Models;
using NexusChat.Repositorio;
using NexusChat.Services;

namespace NexusChat.Hubs;

// Sem isto, um token recusado viraria uma conexão anônima: aberta, mas sem presença nem avisos.
[Authorize]
public class ChatHub : Hub
{
    private const int TamanhoMaximo = 2000;

    private readonly MensagemService _mensagemService;
    private readonly IUsuarioRepositorio _usuarioRepositorio;
    private readonly Presenca _presenca;
    private readonly ILogger<ChatHub> _logger;

    public ChatHub(
        MensagemService mensagemService,
        IUsuarioRepositorio usuarioRepositorio,
        Presenca presenca,
        ILogger<ChatHub> logger)
    {
        _mensagemService = mensagemService;
        _usuarioRepositorio = usuarioRepositorio;
        _presenca = presenca;
        _logger = logger;
    }

    public override async Task OnConnectedAsync()
    {
        if (Context.UserIdentifier is { } id && _presenca.Entrar(id, Context.ConnectionId)) await AvisarPresenca(id);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (Context.UserIdentifier is { } id && _presenca.Sair(id, Context.ConnectionId)) await AvisarPresenca(id);
        await base.OnDisconnectedAsync(exception);
    }

    // Só amigos e colegas de servidor ficam sabendo.
    private async Task AvisarPresenca(string id)
    {
        try
        {
            // Quem escolheu ficar offline entra e sai sem ninguém saber.
            var usuario = await _usuarioRepositorio.ObterPorId(id);
            if (usuario is null || usuario.Status == StatusUsuario.Offline) return;

            var contatos = await _usuarioRepositorio.ListarContatos(id);
            await Clients.Users([.. contatos, id]).SendAsync("PresencaMudou", id, _presenca.Visivel(usuario), _presenca.RecadoVisivel(usuario));
        }
        catch (Exception erro)
        {
            // Um erro aqui não pode derrubar a conexão nem deixar a contagem errada.
            _logger.LogWarning(erro, "Não foi possível avisar a presença.");
        }
    }

    // O nome vem do token, nunca do cliente, para ninguém se passar por outra pessoa.
    private string NomeDoUsuario =>
        Context.User?.FindFirst(ClaimTypes.Name)?.Value
        ?? Context.User?.FindFirst("name")?.Value
        ?? Context.User?.Identity?.Name
        ?? "Usuário";

    private static string Validar(string mensagem)
    {
        var texto = mensagem?.Trim() ?? "";
        if (texto.Length == 0) throw new HubException("Mensagem vazia.");
        if (texto.Length > TamanhoMaximo) throw new HubException($"Mensagem passa de {TamanhoMaximo} caracteres.");
        return texto;
    }

    public async Task EntrarNoChat(string chatId)
    {
        if (!await _mensagemService.PodeAcessarChat(Context.UserIdentifier!, chatId))
            throw new HubException("Você não faz parte deste servidor.");

        await Groups.AddToGroupAsync(Context.ConnectionId, chatId);
    }

    public async Task EnviarMensagem(string chatId, string mensagem, string? respostaAId)
    {
        var texto = Validar(mensagem);

        // Salva no banco antes de enviar.
        var nova = await _mensagemService.EnviarNoChat(Context.UserIdentifier!, NomeDoUsuario, chatId, texto, respostaAId)
            ?? throw new HubException("Você não faz parte deste servidor.");

        await Clients.Group(chatId).SendAsync("ReceberMensagemGeral", nova);
    }

    public async Task EnviarMensagemPrivada(string destinatarioId, string mensagem, string? respostaAId)
    {
        var remetenteId = Context.UserIdentifier!;
        var texto = Validar(mensagem);

        // Salva no banco antes de enviar.
        var nova = await _mensagemService.EnviarPrivada(remetenteId, NomeDoUsuario, destinatarioId, texto, respostaAId)
            ?? throw new HubException("Vocês precisam ser amigos para conversar.");

        await Clients.Users(destinatarioId, remetenteId).SendAsync("ReceberMensagem", nova);
    }

    // Reagir de novo com o mesmo emoji tira a reação.
    public async Task Reagir(string mensagemId, string emoji)
    {
        if (!Reacao.Emojis.Contains(emoji)) throw new HubException("Reação inválida.");

        await AvisarMudanca(await _mensagemService.Reagir(Context.UserIdentifier!, mensagemId, emoji)
            ?? throw new HubException("Você não pode reagir a esta mensagem."));
    }

    public async Task EditarMensagem(string mensagemId, string mensagem)
    {
        var texto = Validar(mensagem);

        await AvisarMudanca(await _mensagemService.Editar(Context.UserIdentifier!, mensagemId, texto)
            ?? throw new HubException("Você só pode editar as suas mensagens."));
    }

    private Task AvisarMudanca(MensagemResponse mensagem)
    {
        var destino = mensagem.ChatId is { } chatId
            ? Clients.Group(chatId)
            : Clients.Users(mensagem.RemetenteId, mensagem.DestinatarioId!);
        return destino.SendAsync("MensagemMudou", mensagem);
    }
}
