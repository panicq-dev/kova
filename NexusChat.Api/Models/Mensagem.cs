using NexusChat.Api.Models;

namespace NexusChat.Models;

public class Mensagem
{
    public string Id { get; set; } = Guid.NewGuid().ToString();

    public string RemetenteId { get; set; } = string.Empty;
    public Usuario Remetente { get; set; } = null!;

    public string? DestinatarioId { get; set; }
    public Usuario? Destinatario { get; set; }

    public string? ChatId { get; set; }

    public string Texto { get; set; } = string.Empty;

    public DateTime EnviadaEm { get; set; } = DateTime.UtcNow;

    public DateTime? EditadaEm { get; set; }

    public bool Fixada { get; set; }

    public string? RespostaAId { get; set; }
    public Mensagem? RespostaA { get; set; }

    public List<Mencao> Mencoes { get; set; } = new();
    public List<Reacao> Reacoes { get; set; } = new();
    public List<Anexo> Anexos { get; set; } = new();
}
