using NexusChat.Api.Models;

namespace NexusChat.Models;

public class Leitura
{
    public string UsuarioId { get; set; } = string.Empty;
    public Usuario Usuario { get; set; } = null!;

    // o chat do servidor ou, na conversa privada, o amigo
    public string ConversaId { get; set; } = string.Empty;
    public DateTime LidaEm { get; set; }
}
