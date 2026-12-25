using System.ComponentModel.DataAnnotations;

namespace NexusChat.Models;

public class Categoria
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    [MaxLength(120)]
    public string Nome { get; set; } = string.Empty;
    public string ServidorId { get; set; } = string.Empty;
    public Servidor Servidor { get; set; } = null!;
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public List<Chat> Chats { get; set; } = new();
}
