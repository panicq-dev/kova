namespace NexusChat.DTOs.Response;

// Menções não lidas de um chat.
public class MencoesResponse
{
    public string ChatId { get; set; } = string.Empty;
    public string ServidorId { get; set; } = string.Empty;
    public int Total { get; set; }
}
