using NexusChat.Api.Models;

namespace NexusChat.Models;

// Quem está banido do servidor ou silenciado na voz. Continua valendo se a pessoa sair e tentar voltar.
public class Restricao
{
    public string ServidorId { get; set; } = string.Empty;
    public Servidor Servidor { get; set; } = null!;
    public string UsuarioId { get; set; } = string.Empty;
    public Usuario Usuario { get; set; } = null!;
    public bool Banido { get; set; }
}
