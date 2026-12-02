using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace NexusChat.Hubs;

public class ChatHub : Hub
{
    [Authorize]
    public async Task EnviarMensagem(string usuario, string mensagem)
    {
        await Clients.All.SendAsync("ReceberMensagem", usuario, mensagem);
    }
    [Authorize]
    public async Task EnviarMensagemPrivada(string destinatarioId, string mensagem)
    {
        var remetenteId = Context.UserIdentifier!;
        var remetenteNome = Context.User?.FindFirst(ClaimTypes.Name)?.Value
            ?? Context.User?.FindFirst("name")?.Value
            ?? Context.User?.Identity?.Name
            ?? "Usuário";

        Console.WriteLine($"[CHAT] Recebido: destinatarioId={destinatarioId}, remetenteId={remetenteId}, remetenteNome={remetenteNome}, mensagem={mensagem}");

        try
        {
            await Clients.Users(destinatarioId, remetenteId).SendAsync("ReceberMensagem", remetenteId, remetenteNome, mensagem);
            Console.WriteLine($"[CHAT] Enviado com sucesso para {destinatarioId} e {remetenteId}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[CHAT] ERRO ao enviar: {ex.Message}");
            throw;
        }
    }
}