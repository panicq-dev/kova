using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace NexusChat.Hubs;

public class ChatHub : Hub
{
    private const int TamanhoMaximo = 2000;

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
    public async Task EnviarMensagem(string mensagem)
    {
        // Evento próprio: o privado usa "ReceberMensagem" e cairia no chat geral também.
        await Clients.All.SendAsync("ReceberMensagemGeral", NomeDoUsuario, Validar(mensagem));
    }

    [Authorize]
    public async Task EnviarMensagemPrivada(string destinatarioId, string mensagem)
    {
        var remetenteId = Context.UserIdentifier!;
        await Clients.Users(destinatarioId, remetenteId)
            .SendAsync("ReceberMensagem", remetenteId, NomeDoUsuario, Validar(mensagem));
    }
}
