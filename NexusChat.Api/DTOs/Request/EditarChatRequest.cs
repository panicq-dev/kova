using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class EditarChatRequest
{
    [Required(ErrorMessage = "Dê um nome ao chat.")]
    [MaxLength(120, ErrorMessage = "O nome do chat passa de 120 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    // null deixa o chat fora de categoria
    public string? CategoriaId { get; set; }
}
