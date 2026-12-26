using System.ComponentModel.DataAnnotations;
using NexusChat.Api.Models;
using NexusChat.Enums;
using NexusChat.Models;

namespace NexusChat.DTOs.Response;

public class UsuarioResponse
{
    public string Id { get; set; } = string.Empty;
    public string NomeDeUsuario { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Bio { get; set; }
    public string? Pronomes { get; set; }
    public string? Cor { get; set; }
    public string? CorSecundaria { get; set; }
    public string? Icone { get; set; }
    public Estampa Estampa { get; set; }
    // Só vem quando a pessoa busca a si mesma: quem escolheu offline não pode ser descoberto.
    public StatusUsuario? Status { get; set; }
    // Como o status, só vem para a própria pessoa.
    public string? Recado { get; set; }

}