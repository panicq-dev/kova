namespace NexusChat.Hubs;

// Quem está com o site aberto. Conta conexões, porque a mesma pessoa abre várias (abas, chat, avisos).
// shortcut: fica na memória desta API; usar Redis ou parecido quando houver mais de uma instância.
public class Presenca
{
    private readonly Dictionary<string, int> _conexoes = new();

    // true se a pessoa acabou de ficar online
    public bool Entrar(string usuarioId)
    {
        lock (_conexoes)
        {
            _conexoes[usuarioId] = _conexoes.GetValueOrDefault(usuarioId) + 1;
            return _conexoes[usuarioId] == 1;
        }
    }

    // true se era a última conexão
    public bool Sair(string usuarioId)
    {
        lock (_conexoes)
        {
            if (--_conexoes[usuarioId] > 0) return false;
            _conexoes.Remove(usuarioId);
            return true;
        }
    }

    public bool Online(string usuarioId)
    {
        lock (_conexoes) return _conexoes.ContainsKey(usuarioId);
    }
}
