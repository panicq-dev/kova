using NexusChat.Api.Models;
using NexusChat.Enums;

namespace NexusChat.Hubs;

// Quem está com o site aberto. Guarda as conexões, porque a mesma pessoa abre várias (abas, chat, avisos).
// shortcut: fica na memória desta API; usar Redis ou parecido quando houver mais de uma instância.
public class Presenca
{
    private readonly Dictionary<string, HashSet<string>> _conexoes = new();

    // true se a pessoa acabou de ficar online
    public bool Entrar(string usuarioId, string conexaoId)
    {
        lock (_conexoes)
        {
            if (!_conexoes.TryGetValue(usuarioId, out var abertas)) _conexoes[usuarioId] = abertas = [];
            return abertas.Add(conexaoId) && abertas.Count == 1;
        }
    }

    // true se era a última conexão
    public bool Sair(string usuarioId, string conexaoId)
    {
        lock (_conexoes)
        {
            if (!_conexoes.TryGetValue(usuarioId, out var abertas) || !abertas.Remove(conexaoId) || abertas.Count > 0) return false;
            _conexoes.Remove(usuarioId);
            return true;
        }
    }

    public List<string> Conexoes(string usuarioId)
    {
        lock (_conexoes) return _conexoes.TryGetValue(usuarioId, out var abertas) ? [.. abertas] : [];
    }

    // O status que os outros veem: o escolhido, ou offline para quem não está com o site aberto.
    public StatusUsuario Visivel(Usuario usuario)
    {
        lock (_conexoes) return _conexoes.ContainsKey(usuario.Id) ? usuario.Status : StatusUsuario.Offline;
    }

    // Quem aparece offline não mostra recado, senão daria para descobrir que está por aqui.
    public string? RecadoVisivel(Usuario usuario)
    {
        return Visivel(usuario) == StatusUsuario.Offline ? null : usuario.Recado;
    }
}
