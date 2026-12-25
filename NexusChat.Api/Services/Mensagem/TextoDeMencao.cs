using System.Text.RegularExpressions;

namespace NexusChat.Services;

// Mesma regra do destaque no site (mencoes.ts).
public static partial class TextoDeMencao
{
    [GeneratedRegex(@"\b(?:https?://|www\.)\S+", RegexOptions.IgnoreCase)]
    private static partial Regex Link();

    [GeneratedRegex(@"(?<![A-Za-z0-9._@+-])@([A-Za-z0-9._@+-]+)")]
    private static partial Regex Arroba();

    // Para cada @ do texto, os nomes possíveis em maiúsculas, do mais longo ao mais curto:
    // em "@ana." a pessoa pode ser "ana." ou "ana" com o ponto da frase.
    public static List<List<string>> Candidatos(string texto)
    {
        return Arroba().Matches(Link().Replace(texto, " ")).Select(achado =>
        {
            var nome = achado.Groups[1].Value.ToUpperInvariant();
            var nomes = new List<string> { nome };
            while (nome.Length > 1 && !char.IsAsciiLetterOrDigit(nome[^1]))
                nomes.Add(nome = nome[..^1]);
            return nomes;
        }).ToList();
    }
}
