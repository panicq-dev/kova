using System.ComponentModel.DataAnnotations;

namespace NexusChat.Models;

public class Anexo
{
    public const int TamanhoMaximo = 10 * 1024 * 1024;
    public const int MaximoPorMensagem = 10;

    // Só estas aparecem direto no chat. SVG e HTML ficam de fora: podem levar código.
    public static readonly string[] Imagens = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"];

    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string MensagemId { get; set; } = string.Empty;
    public Mensagem Mensagem { get; set; } = null!;
    [MaxLength(255)]
    public string Nome { get; set; } = string.Empty;
    [MaxLength(50)]
    public string Tipo { get; set; } = string.Empty;
    public int Tamanho { get; set; }

    // shortcut: os arquivos ocupam o banco; mover para um armazenamento de objetos quando ele começar a encher
    public byte[] Dados { get; set; } = [];
}
