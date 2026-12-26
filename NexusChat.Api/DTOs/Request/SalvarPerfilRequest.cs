using System.ComponentModel.DataAnnotations;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

public class SalvarPerfilRequest
{
    [MaxLength(190, ErrorMessage = "A bio passa de 190 caracteres.")]
    public string? Bio { get; set; }

    [MaxLength(40, ErrorMessage = "Os pronomes passam de 40 caracteres.")]
    public string? Pronomes { get; set; }

    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string? Cor { get; set; }

    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string? CorSecundaria { get; set; }

    [EnumDataType(typeof(Estampa), ErrorMessage = "Estampa desconhecida.")]
    public Estampa Estampa { get; set; }
}
