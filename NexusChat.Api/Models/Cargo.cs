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
    [MaxLength(7)]
    public string Cor { get; set; } = string.Empty;
    [MaxLength(32)]
    public string? Icone { get; set; }
    // 0 é o topo: o cargo mais alto da pessoa dá a cor do nome e o grupo na lista de membros.
    public int Posicao { get; set; }
    public string ServidorId { get; set; } = string.Empty;
    public Servidor Servidor { get; set; } = null!;
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();
}
