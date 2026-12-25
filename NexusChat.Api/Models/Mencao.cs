using NexusChat.Api.Models;

namespace NexusChat.Models;

// Menção ainda não lida: some quando a pessoa abre o chat.
public class Mencao
{
    public string MensagemId { get; set; } = string.Empty;
    public Mensagem Mensagem { get; set; } = null!;
    public string UsuarioId { get; set; } = string.Empty;
    public Usuario Usuario { get; set; } = null!;
}
