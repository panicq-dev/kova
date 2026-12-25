using NexusChat.Enums;

namespace NexusChat.DTOs.Response;

public class CargoResponse
{
    public string Id { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public Permissao Permissoes { get; set; }
    public string Cor { get; set; } = string.Empty;
    public string? Icone { get; set; }
    public int Posicao { get; set; }
}
