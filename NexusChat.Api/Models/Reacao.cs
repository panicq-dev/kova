using System.ComponentModel.DataAnnotations;
using NexusChat.Api.Models;

namespace NexusChat.Models;

public class Reacao
{
    // Mesma lista do site (ListaMensagens.tsx).
    public static readonly string[] Emojis = ["👍", "❤️", "😂", "😮", "😢", "🎉"];

    public string MensagemId { get; set; } = string.Empty;
    public Mensagem Mensagem { get; set; } = null!;
    public string UsuarioId { get; set; } = string.Empty;
    public Usuario Usuario { get; set; } = null!;
    [MaxLength(32)]
    public string Emoji { get; set; } = string.Empty;
}
