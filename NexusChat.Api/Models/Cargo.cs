using System.ComponentModel.DataAnnotations;
using NexusChat.Api.Models;
using NexusChat.Enums;

namespace NexusChat.Models;

public class Cargo
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    [MaxLength(50)]
    public string Nome { get; set; } = string.Empty;
    public Permissao Permissoes { get; set; }
    public string ServidorId { get; set; } = string.Empty;
    public Servidor Servidor { get; set; } = null!;
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();
}
