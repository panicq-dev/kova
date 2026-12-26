using System.ComponentModel.DataAnnotations;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

public class EditarServidorRequest
{
    [Required(ErrorMessage = "Dê um nome ao servidor.")]
    [MaxLength(50, ErrorMessage = "O nome do servidor passa de 50 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [MaxLength(190, ErrorMessage = "A descrição passa de 190 caracteres.")]
    public string? Descricao { get; set; }

    // Sem cor, o site usa a cor derivada do nome.
    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string? Cor { get; set; }

    // Com ela, a cor vira um degradê.
    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Cor inválida.")]
    public string? CorSecundaria { get; set; }

    [EnumDataType(typeof(Estampa), ErrorMessage = "Estampa desconhecida.")]
    public Estampa Estampa { get; set; }
}
