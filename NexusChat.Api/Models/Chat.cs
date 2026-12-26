using System.ComponentModel.DataAnnotations;

namespace NexusChat.Models;

public class Chat
{
    [MaxLength(300)] 
    public string Id { get; set; } = Guid.NewGuid().ToString();
    [MaxLength(120)]
    public string Nome { get; set; } = string.Empty;
    [MaxLength(120)]
    public string ServidorId { get; set; } = string.Empty;

    public Servidor Servidor { get; set; } = null!;
    public string? CategoriaId { get; set; }
    public Categoria? Categoria { get; set; }
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public List<Mensagem> Mensagens { get; set; } = new();
    
    public bool EhDeVoz { get; set; }
}
