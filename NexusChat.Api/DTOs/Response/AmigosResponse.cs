using NexusChat.Enums;

namespace NexusChat.DTOs.Response;

public class AmigosResponse
{
    public string Id { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public StatusUsuario Status { get; set; }
    public string? Recado { get; set; }
}