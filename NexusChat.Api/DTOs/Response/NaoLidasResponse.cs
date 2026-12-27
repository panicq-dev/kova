namespace NexusChat.DTOs.Response;

public class NaoLidasResponse
{
    public string ConversaId { get; set; } = string.Empty;
    public string? ServidorId { get; set; }
    public int Total { get; set; }
    public int Mencoes { get; set; }
}
