using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class CriarChatRequest
{
    [Required(ErrorMessage = "Dê um nome ao chat.")]
    [MaxLength(120, ErrorMessage = "O nome do chat passa de 120 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o servidor.")]
    public string ServidorId { get; set; } = string.Empty;

    public string? CategoriaId { get; set; }

    public bool EhDeVoz { get; set; }
}
