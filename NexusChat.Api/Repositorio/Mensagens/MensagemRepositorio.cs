using Microsoft.EntityFrameworkCore;
using NexusChat.Data;
using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public class MensagemRepositorio : IMensagemRepositorio
{
    private readonly AppDbContext _db;

    public MensagemRepositorio(AppDbContext db)
    {
        _db = db;
    }

    private const int PorPagina = 50;

    public Task<List<MensagemResponse>> ListarPrivadas(string usuarioId1, string usuarioId2, string? antesDe)
    {
        return Pagina(Entre(usuarioId1, usuarioId2), antesDe);
    }

    public Task<List<MensagemResponse>> ListarPorChat(string chatId, string? antesDe)
    {
        return Pagina(_db.Mensagens.Where(m => m.ChatId == chatId), antesDe);
    }

    public Task<List<MensagemResponse>> BuscarPrivadas(string usuarioId1, string usuarioId2, string texto)
    {
        return MaisNovas(Entre(usuarioId1, usuarioId2).Where(m =>
            EF.Functions.Unaccent(m.Texto).ToLower().Contains(EF.Functions.Unaccent(texto).ToLower()) ||
            m.Anexos.Any(a => EF.Functions.Unaccent(a.Nome).ToLower().Contains(EF.Functions.Unaccent(texto).ToLower()))));
    }

    public Task<List<MensagemResponse>> ListarFixadas(string usuarioId1, string usuarioId2)
    {
        return MaisNovas(Entre(usuarioId1, usuarioId2).Where(m => m.Fixada));
    }

    private IQueryable<Mensagem> Entre(string usuarioId1, string usuarioId2)
    {
        return _db.Mensagens.Where(m => (m.RemetenteId == usuarioId1 && m.DestinatarioId == usuarioId2) ||
                                        (m.RemetenteId == usuarioId2 && m.DestinatarioId == usuarioId1));
    }

    private async Task<List<MensagemResponse>> Pagina(IQueryable<Mensagem> mensagens, string? antesDe)
    {
        if (antesDe is not null)
        {
            var marco = await _db.Mensagens.Where(m => m.Id == antesDe).Select(m => (DateTime?)m.EnviadaEm).FirstOrDefaultAsync();
            if (marco is null) return [];
            mensagens = mensagens.Where(m => m.EnviadaEm < marco || (m.EnviadaEm == marco && string.Compare(m.Id, antesDe) < 0));
        }
        return await MaisNovas(mensagens);
    }

    private async Task<List<MensagemResponse>> MaisNovas(IQueryable<Mensagem> mensagens)
    {
        var lista = await Listar(mensagens.OrderByDescending(m => m.EnviadaEm).ThenByDescending(m => m.Id).Take(PorPagina));
        lista.Reverse();
        return lista;
    }

    private static Task<List<MensagemResponse>> Listar(IQueryable<Mensagem> mensagens)
    {
        return mensagens
            .Select(m => new MensagemResponse
            {
                Id = m.Id,
                RemetenteId = m.RemetenteId,
                DestinatarioId = m.DestinatarioId,
                ChatId = m.ChatId,
                RemetenteNome = m.Remetente.UserName ?? "",
                Texto = m.Texto,
                EnviadaEm = m.EnviadaEm,
                EditadaEm = m.EditadaEm,
                Fixada = m.Fixada,
                RespostaAId = m.RespostaAId,
                RespostaANome = m.RespostaA!.Remetente.UserName,
                RespostaATexto = m.RespostaA.Texto,
                Reacoes = m.Reacoes.Select(r => new ReacaoResponse { Emoji = r.Emoji, UsuarioId = r.UsuarioId }).ToList(),
                Anexos = m.Anexos.OrderBy(a => a.Nome).Select(a => new AnexoResponse { Id = a.Id, Nome = a.Nome, Tipo = a.Tipo, Tamanho = a.Tamanho }).ToList()
            })
            .ToListAsync();
    }

    public async Task Criar(Mensagem mensagem)
    {
        _db.Mensagens.Add(mensagem);
        await _db.SaveChangesAsync();
    }

    public async Task Excluir(Mensagem mensagem)
    {
        _db.Mensagens.Remove(mensagem);
        await _db.SaveChangesAsync();
    }

    public Task<Mensagem?> ObterPorId(string mensagemId)
    {
        return _db.Mensagens.FirstOrDefaultAsync(m => m.Id == mensagemId);
    }

    public async Task<MensagemResponse> ObterResponse(string mensagemId)
    {
        return (await Listar(_db.Mensagens.Where(m => m.Id == mensagemId))).Single();
    }

    public Task<Anexo?> ObterAnexo(string anexoId)
    {
        return _db.Anexos.AsNoTracking().FirstOrDefaultAsync(a => a.Id == anexoId);
    }

    public Task Salvar()
    {
        return _db.SaveChangesAsync();
    }

    public async Task AlternarReacao(string mensagemId, string usuarioId, string emoji)
    {
        var tiradas = await _db.Reacoes
            .Where(r => r.MensagemId == mensagemId && r.UsuarioId == usuarioId && r.Emoji == emoji)
            .ExecuteDeleteAsync();
        if (tiradas > 0) return;

        _db.Reacoes.Add(new Reacao { MensagemId = mensagemId, UsuarioId = usuarioId, Emoji = emoji });
        await _db.SaveChangesAsync();
    }

    public Task<Dictionary<string, string>> BuscarMembrosPorNome(string chatId, List<string> nomes)
    {
        return _db.Chats
            .Where(c => c.Id == chatId)
            .SelectMany(c => c.Servidor.Membros)
            .Where(u => nomes.Contains(u.NormalizedUserName!))
            .ToDictionaryAsync(u => u.NormalizedUserName!, u => u.Id);
    }

    public Task<List<MencoesResponse>> ListarMencoes(string usuarioId)
    {
        return _db.Mencoes
            .Where(m => m.UsuarioId == usuarioId)
            .Join(_db.Chats, m => m.Mensagem.ChatId, c => c.Id, (m, c) => new { c.Id, c.ServidorId })
            .GroupBy(x => new { x.Id, x.ServidorId })
            .Select(g => new MencoesResponse { ChatId = g.Key.Id, ServidorId = g.Key.ServidorId, Total = g.Count() })
            .ToListAsync();
    }

    public Task ExcluirMencoes(string usuarioId, string chatId)
    {
        return _db.Mencoes.Where(m => m.UsuarioId == usuarioId && m.Mensagem.ChatId == chatId).ExecuteDeleteAsync();
    }
}
