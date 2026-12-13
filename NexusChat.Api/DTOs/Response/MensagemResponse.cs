namespace NexusChat.DTOs.Response;

public class MensagemResponse
{
    public string Id { get; set; } = string.Empty;
    public string RemetenteId { get; set; } = string.Empty;
    public string DestinatarioId { get; set; } = string.Empty;
    public string RemetenteNome { get; set; } = string.Empty;
    public string Texto { get; set; } = string.Empty;
    public DateTime EnviadaEm { get; set; }
}
