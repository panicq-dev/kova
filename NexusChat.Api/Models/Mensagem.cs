using NexusChat.Api.Models;

namespace NexusChat.Models;

public class Mensagem
{
    public string Id { get; set; } = Guid.NewGuid().ToString();

    public string RemetenteId { get; set; } = string.Empty;
    public Usuario Remetente { get; set; } = null!;

    public string DestinatarioId { get; set; } = string.Empty;
    public Usuario Destinatario { get; set; } = null!;

    public string Texto { get; set; } = string.Empty;

    public DateTime EnviadaEm { get; set; } = DateTime.UtcNow;
}
