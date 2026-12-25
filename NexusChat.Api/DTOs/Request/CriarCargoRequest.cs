using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class CriarCargoRequest
{
    [Required(ErrorMessage = "Dê um nome ao cargo.")]
    [MaxLength(50, ErrorMessage = "O nome do cargo passa de 50 caracteres.")]
    public string Nome { get; set; } = string.Empty;
}
