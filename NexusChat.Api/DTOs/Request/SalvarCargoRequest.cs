using System.ComponentModel.DataAnnotations;
using System.Globalization;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

public class SalvarCargoRequest : IValidatableObject
{
    [Required(ErrorMessage = "Dê um nome ao cargo.")]
    [MaxLength(50, ErrorMessage = "O nome do cargo passa de 50 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [EnumDataType(typeof(Permissao), ErrorMessage = "Permissão desconhecida.")]
    public Permissao Permissoes { get; set; }

    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string Cor { get; set; } = "#99aab5";

    // Um emoji. Vários caracteres podem formar um só, por isso o limite de 32.
    [MaxLength(32, ErrorMessage = "Ícone inválido.")]
    public string? Icone { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext contexto)
    {
        if (Icone is not null && new StringInfo(Icone).LengthInTextElements > 1)
            yield return new ValidationResult("Escolha um emoji só.", [nameof(Icone)]);
    }
}
