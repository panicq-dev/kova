using System.ComponentModel.DataAnnotations;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

public class SalvarCargoRequest
{
    [Required(ErrorMessage = "Dê um nome ao cargo.")]
    [MaxLength(50, ErrorMessage = "O nome do cargo passa de 50 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [EnumDataType(typeof(Permissao), ErrorMessage = "Permissão desconhecida.")]
    public Permissao Permissoes { get; set; }
}
