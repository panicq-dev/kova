using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class SalvarCategoriaRequest
{
    [Required(ErrorMessage = "Dê um nome à categoria.")]
    [MaxLength(120, ErrorMessage = "O nome da categoria passa de 120 caracteres.")]
    public string Nome { get; set; } = string.Empty;
}
