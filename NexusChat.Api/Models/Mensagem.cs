using NexusChat.Api.Models;

namespace NexusChat.Models;

public class Mensagem
{
    public string Id { get; set; } = Guid.NewGuid().ToString();

    public string RemetenteId { get; set; } = string.Empty;
    public Usuario Remetente { get; set; } = null!;

    // Mensagem privada tem destinatário; mensagem de servidor tem chat.
    public string? DestinatarioId { get; set; }
    public Usuario? Destinatario { get; set; }

    public string? ChatId { get; set; }

    public string Texto { get; set; } = string.Empty;

    public DateTime EnviadaEm { get; set; } = DateTime.UtcNow;

    public List<Mencao> Mencoes { get; set; } = new();
}
