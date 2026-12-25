using NexusChat.Enums;

namespace NexusChat.DTOs.Response;

public class ServidorResponse
{
    public string Id { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string? CodigoConvite { get; set; }
    public bool SouDono { get; set; }
    public Permissao Permissoes { get; set; }
}
