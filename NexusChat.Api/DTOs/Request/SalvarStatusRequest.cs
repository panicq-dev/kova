using System.ComponentModel.DataAnnotations;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

public class SalvarStatusRequest
{
    [EnumDataType(typeof(StatusUsuario), ErrorMessage = "Status desconhecido.")]
    public StatusUsuario Status { get; set; }

    // Vazio apaga o que estava salvo.
    [MaxLength(60, ErrorMessage = "O recado passa de 60 caracteres.")]
    public string? Recado { get; set; }
}
