using System.ComponentModel.DataAnnotations;
using NexusChat.Enums;

namespace NexusChat.DTOs.Request;

public class SalvarStatusRequest
{
    [EnumDataType(typeof(StatusUsuario), ErrorMessage = "Status desconhecido.")]
    public StatusUsuario Status { get; set; }
}
