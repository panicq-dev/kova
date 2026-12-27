using System.ComponentModel.DataAnnotations;
using NexusChat.Models;

namespace NexusChat.DTOs.Request;

public class EnviarAnexosRequest
{
    public string? ChatId { get; set; }
    public string? DestinatarioId { get; set; }
    [MaxLength(2000)]
    public string? Texto { get; set; }
    public string? RespostaAId { get; set; }
    [Required, MinLength(1), MaxLength(Anexo.MaximoPorMensagem)]
    public List<IFormFile> Arquivos { get; set; } = new();
}
