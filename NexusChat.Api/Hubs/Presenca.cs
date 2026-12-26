using NexusChat.Api.Models;
using NexusChat.Enums;

namespace NexusChat.Hubs;

public class Presenca
{
    private readonly Dictionary<string, HashSet<string>> _conexoes = new();

    public bool Entrar(string usuarioId, string conexaoId)
    {
        lock (_conexoes)
        {
            if (!_conexoes.TryGetValue(usuarioId, out var abertas)) _conexoes[usuarioId] = abertas = [];
            return abertas.Add(conexaoId) && abertas.Count == 1;
        }
    }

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

    public StatusUsuario Visivel(Usuario usuario)
    {
        lock (_conexoes) return _conexoes.ContainsKey(usuario.Id) ? usuario.Status : StatusUsuario.Offline;
    }

    public string? RecadoVisivel(Usuario usuario)
    {
        return Visivel(usuario) == StatusUsuario.Offline ? null : usuario.Recado;
    }
}
