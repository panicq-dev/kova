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

    // Da mais nova para a mais antiga. Projeta direto no DTO para não carregar o usuário inteiro só pelo nome.
    public Task<List<MensagemResponse>> ListarUltimas(string usuarioId1, string usuarioId2, int limite)
    {
        return _db.Mensagens
            .Where(m => (m.RemetenteId == usuarioId1 && m.DestinatarioId == usuarioId2) ||
                        (m.RemetenteId == usuarioId2 && m.DestinatarioId == usuarioId1))
            .OrderByDescending(m => m.EnviadaEm)
            .Take(limite)
            .Select(m => new MensagemResponse
            {
                Id = m.Id,
                RemetenteId = m.RemetenteId,
                DestinatarioId = m.DestinatarioId,
                RemetenteNome = m.Remetente.UserName ?? "",
                Texto = m.Texto,
                EnviadaEm = m.EnviadaEm
            })
            .ToListAsync();
    }

    public async Task Criar(Mensagem mensagem)
    {
        _db.Mensagens.Add(mensagem);
        await _db.SaveChangesAsync();
    }
}
