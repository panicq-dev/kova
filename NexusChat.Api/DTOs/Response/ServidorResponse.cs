using NexusChat.Enums;

namespace NexusChat.DTOs.Response;

public class ServidorResponse
{
    public string Id { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string? Cor { get; set; }
    public string? CorSecundaria { get; set; }
    public Estampa Estampa { get; set; }
    public string? Icone { get; set; }
    public string? CodigoConvite { get; set; }
    public bool SouDono { get; set; }
    public Permissao Permissoes { get; set; }
}
