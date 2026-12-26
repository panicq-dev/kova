using System.ComponentModel.DataAnnotations;
using System.Globalization;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

// Campo vazio apaga o que estava salvo.
public class SalvarPerfilRequest : IValidatableObject
{
    [MaxLength(190, ErrorMessage = "A bio passa de 190 caracteres.")]
    public string? Bio { get; set; }

    [MaxLength(40, ErrorMessage = "Os pronomes passam de 40 caracteres.")]
    public string? Pronomes { get; set; }

    // Sem cor, o site usa a cor derivada do nome.
    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string? Cor { get; set; }

    // Com ela, a cor vira um degradê.
    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string? CorSecundaria { get; set; }

    [EnumDataType(typeof(Estampa), ErrorMessage = "Estampa desconhecida.")]
    public Estampa Estampa { get; set; }

    // Um emoji no lugar da inicial do nome.
    [MaxLength(32, ErrorMessage = "Ícone inválido.")]
    public string? Icone { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext contexto)
    {
        if (Icone is not null && new StringInfo(Icone).LengthInTextElements > 1)
            yield return new ValidationResult("Escolha um emoji só.", [nameof(Icone)]);
    }
}
