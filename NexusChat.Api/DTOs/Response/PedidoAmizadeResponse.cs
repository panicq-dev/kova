namespace NexusChat.DTOs.Response;

public class PedidoAmizadeResponse
{
    public string AmizadeId { get; set; } = string.Empty;
    public string SolicitanteId { get; set; } = string.Empty;
    public string SolicitanteNome { get; set; } = string.Empty;
    public string SolicitanteEmail { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; }
}
