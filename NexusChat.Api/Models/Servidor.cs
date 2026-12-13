using NexusChat.Api.Models;

namespace NexusChat.Models;

public class Servidor
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Nome { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;

    // Muitos para muitos: o EF cria a tabela de vínculo.
    public ICollection<Usuario> Membros { get; set; } = new List<Usuario>();
}
