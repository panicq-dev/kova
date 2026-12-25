using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

// Campo vazio apaga o que estava salvo.
public class SalvarPerfilRequest
{
    [MaxLength(190, ErrorMessage = "A bio passa de 190 caracteres.")]
    public string? Bio { get; set; }

    [MaxLength(40, ErrorMessage = "Os pronomes passam de 40 caracteres.")]
    public string? Pronomes { get; set; }
}
