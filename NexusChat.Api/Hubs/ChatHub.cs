using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using NexusChat.Services;

namespace NexusChat.Hubs;

public class ChatHub : Hub
{
    private const int TamanhoMaximo = 2000;

    private readonly MensagemService _mensagemService;

    public ChatHub(MensagemService mensagemService)
    {
        _mensagemService = mensagemService;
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

    [Authorize]
    public async Task EntrarNoChat(string chatId)
    {
        if (!await _mensagemService.PodeAcessarChat(Context.UserIdentifier!, chatId))
            throw new HubException("Você não faz parte deste servidor.");

        await Groups.AddToGroupAsync(Context.ConnectionId, chatId);
    }

    [Authorize]
    public async Task EnviarMensagem(string chatId, string mensagem)
    {
        var texto = Validar(mensagem);

        // Salva no banco antes de enviar.
        var nova = await _mensagemService.EnviarNoChat(Context.UserIdentifier!, NomeDoUsuario, chatId, texto)
            ?? throw new HubException("Você não faz parte deste servidor.");

        await Clients.Group(chatId).SendAsync("ReceberMensagemGeral", nova);
    }

    [Authorize]
    public async Task EnviarMensagemPrivada(string destinatarioId, string mensagem)
    {
        var remetenteId = Context.UserIdentifier!;
        var texto = Validar(mensagem);

        // Salva no banco antes de enviar.
        var nova = await _mensagemService.EnviarPrivada(remetenteId, NomeDoUsuario, destinatarioId, texto)
            ?? throw new HubException("Vocês precisam ser amigos para conversar.");

        await Clients.Users(destinatarioId, remetenteId).SendAsync("ReceberMensagem", nova);
    }
}
