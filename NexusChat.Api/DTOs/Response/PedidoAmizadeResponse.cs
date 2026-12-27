namespace NexusChat.DTOs.Response;

public class PedidoAmizadeResponse
{
    public string AmizadeId { get; set; } = string.Empty;
    public string UsuarioId { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string? Cor { get; set; }
    public string? CorSecundaria { get; set; }
    public bool Enviado { get; set; }
    public DateTime CriadoEm { get; set; }
}
