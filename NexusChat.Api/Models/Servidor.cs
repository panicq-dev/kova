using System.ComponentModel.DataAnnotations;
using NexusChat.Api.Models;
using NexusChat.Enums;

namespace NexusChat.Models;

public class Servidor
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Nome { get; set; } = string.Empty;
    [MaxLength(190)]
    public string? Descricao { get; set; }
    [MaxLength(7)]
    public string? Cor { get; set; }
    // Com ela, a cor vira um degradê.
    [MaxLength(7)]
    public string? CorSecundaria { get; set; }
    public Estampa Estampa { get; set; }
    // Sem uso desde que o emoji saiu: a coluna só espera uma migration que a apague.
    [MaxLength(32)]
    public string? Icone { get; set; }
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public string DonoId { get; set; } = string.Empty;
    public Usuario Dono { get; set; } = null!;
    public ICollection<Usuario> Membros { get; set; } = new List<Usuario>();
    
    public string? CodigoConvite { get; set; }
}
