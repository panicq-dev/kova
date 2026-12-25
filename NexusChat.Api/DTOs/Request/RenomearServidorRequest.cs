using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class RenomearServidorRequest
{
    [Required(ErrorMessage = "Dê um nome ao servidor.")]
    [MaxLength(50, ErrorMessage = "O nome do servidor passa de 50 caracteres.")]
    public string Nome { get; set; } = string.Empty;
}
