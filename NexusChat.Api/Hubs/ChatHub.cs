using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using NexusChat.Data;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Models;
using NexusChat.Repositorio;

namespace NexusChat.Hubs;

public class ChatHub : Hub
{
    private const int TamanhoMaximo = 2000;

    private readonly AppDbContext _db;
    private readonly IAmizadeRepositorio _amizadeRepositorio;

    public ChatHub(AppDbContext db, IAmizadeRepositorio amizadeRepositorio)
    {
        _db = db;
        _amizadeRepositorio = amizadeRepositorio;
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
    public async Task EnviarMensagem(string mensagem)
    {
        // Evento próprio: o privado usa "ReceberMensagem" e cairia no chat geral também.
        await Clients.All.SendAsync("ReceberMensagemGeral", NomeDoUsuario, Validar(mensagem));
    }

    [Authorize]
    public async Task EnviarMensagemPrivada(string destinatarioId, string mensagem)
    {
        var remetenteId = Context.UserIdentifier!;
        var texto = Validar(mensagem);

        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(remetenteId, destinatarioId);
        if (amizade?.Status != AmizadeStatus.Aceito)
            throw new HubException("Vocês precisam ser amigos para conversar.");

        // Salva antes de entregar: se o banco falhar, ninguém vê uma mensagem que não existe.
        var nova = new Mensagem { RemetenteId = remetenteId, DestinatarioId = destinatarioId, Texto = texto };
        _db.Mensagens.Add(nova);
        await _db.SaveChangesAsync();

        await Clients.Users(destinatarioId, remetenteId).SendAsync("ReceberMensagem", new MensagemResponse
        {
            Id = nova.Id,
            RemetenteId = remetenteId,
            DestinatarioId = destinatarioId,
            RemetenteNome = NomeDoUsuario,
            Texto = texto,
            EnviadaEm = nova.EnviadaEm
        });
    }
}
