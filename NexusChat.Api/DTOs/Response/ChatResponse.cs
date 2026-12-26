namespace NexusChat.DTOs.Response;

public class ChatResponse
{
    public string Id { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string ServidorId { get; set; } = string.Empty;
    public string? CategoriaId { get; set; }
    public bool EhDeVoz { get; set; }
}
