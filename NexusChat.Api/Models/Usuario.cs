using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using NexusChat.Enums;
using NexusChat.Models;

namespace NexusChat.Api.Models;

public class Usuario : IdentityUser
{
    [MaxLength(190)]
    public string? Bio { get; set; }
    [MaxLength(40)]
    public string? Pronomes { get; set; }
    public StatusUsuario Status { get; set; }
    [MaxLength(60)]
    public string? Recado { get; set; }
    [MaxLength(7)]
    public string? Cor { get; set; }
    [MaxLength(7)]
    public string? CorSecundaria { get; set; }
    [MaxLength(32)]
    public string? Icone { get; set; }
    public Estampa Estampa { get; set; }
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenTempoExpiracao { get; set; }
    public ICollection<Amizade> PedidosEnviados { get; set; } = new List<Amizade>();
    public ICollection<Amizade> PedidosRecebidos { get; set; } = new List<Amizade>();
    public ICollection<Servidor> Servidores { get; set; } = new List<Servidor>();
    public ICollection<Cargo> Cargos { get; set; } = new List<Cargo>();
}