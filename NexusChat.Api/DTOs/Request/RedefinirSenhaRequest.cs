using System.ComponentModel.DataAnnotations;

namespace NexusChat.DTOs.Request;

public class RedefinirSenhaRequest : EsqueciSenhaRequest
{
    [Required(ErrorMessage = "Informe o código que chegou no e-mail.")]
    public string Codigo { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a nova senha.")]
    public string Senha { get; set; } = string.Empty;
}
