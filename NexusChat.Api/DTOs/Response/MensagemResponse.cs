namespace NexusChat.DTOs.Response;

public class MensagemResponse
{
    public string Id { get; set; } = string.Empty;
    public string RemetenteId { get; set; } = string.Empty;
    public string? DestinatarioId { get; set; }
    public string? ChatId { get; set; }
    public string RemetenteNome { get; set; } = string.Empty;
    public string Texto { get; set; } = string.Empty;
    public DateTime EnviadaEm { get; set; }
    public DateTime? EditadaEm { get; set; }
    public bool Fixada { get; set; }
    public string? RespostaAId { get; set; }
    public string? RespostaANome { get; set; }
    public string? RespostaATexto { get; set; }
    public List<ReacaoResponse> Reacoes { get; set; } = new();
    public List<AnexoResponse> Anexos { get; set; } = new();
}
