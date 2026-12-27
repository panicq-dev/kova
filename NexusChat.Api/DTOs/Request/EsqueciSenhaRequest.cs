using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class EsqueciSenhaRequest
{
    [Required(ErrorMessage = "Informe o seu e-mail.")]
    [EmailAddress(ErrorMessage = "O formato do e-mail é inválido.")]
    public string Email { get; set; } = string.Empty;
}
