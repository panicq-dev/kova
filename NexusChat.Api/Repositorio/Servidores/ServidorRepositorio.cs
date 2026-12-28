using Microsoft.EntityFrameworkCore;
using NexusChat.Api.Models;
using NexusChat.Data;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public class ServidorRepositorio : IServidorRepositorio
{
    private readonly AppDbContext _db;

    public ServidorRepositorio(AppDbContext db)
    {
        _db = db;
    }

    public Task<List<Servidor>> ListarPorMembro(string usuarioId)
    {
        return _db.Servidores
            .Where(s => s.Membros.Any(u => u.Id == usuarioId))
            .OrderBy(s => s.CriadoEm)
            .ToListAsync();
    }

    public Task<int> ContarEmComum(string usuarioId, string outroId)
    {
        return _db.Servidores.CountAsync(s => s.Membros.Any(u => u.Id == usuarioId) && s.Membros.Any(u => u.Id == outroId));
    }

    public async Task Criar(Servidor servidor, Chat chatInicial)
    {
        _db.Servidores.Add(servidor);
        _db.Chats.Add(chatInicial);
        await _db.SaveChangesAsync();
    }

    public async Task<Servidor?> BuscarPorCodigo(string codigo)
    {
        return await _db.Servidores.FirstOrDefaultAsync(s => s.CodigoConvite == codigo);
    }

    public Task<Servidor?> BuscarPorId(string servidorId)
    {
        return _db.Servidores.FirstOrDefaultAsync(s => s.Id == servidorId);
    }

    public Task<List<Usuario>> BuscarMembros(string servidorId)
    {
        return _db.Users
            .AsNoTracking()
            .Where(u => u.UserName != null && u.Servidores.Any(s => s.Id == servidorId))
            .Include(u => u.Cargos.Where(c => c.ServidorId == servidorId).OrderBy(c => c.Posicao).ThenBy(c => c.CriadoEm))
            .OrderBy(u => u.UserName)
            .ToListAsync();
    }

    public Task MarcarChatsComoLidos(string usuarioId, string servidorId)
    {
        var agora = DateTime.UtcNow;
        return _db.Database.ExecuteSqlAsync($"""
            INSERT INTO "Leituras" ("UsuarioId", "ConversaId", "LidaEm")
            SELECT {usuarioId}, "Id", {agora} FROM "Chats" WHERE "ServidorId" = {servidorId}
            ON CONFLICT ("UsuarioId", "ConversaId") DO UPDATE SET "LidaEm" = EXCLUDED."LidaEm"
            """);
    }

    public async Task<bool> RemoverMembro(string servidorId, string membroId)
    {
        var usuario = await _db.Users
            .Include(u => u.Servidores.Where(s => s.Id == servidorId))
            .Include(u => u.Cargos.Where(c => c.ServidorId == servidorId))
            .FirstOrDefaultAsync(u => u.Id == membroId);
        var servidor = usuario?.Servidores.FirstOrDefault(s => s.Id == servidorId);
        if (servidor is null) return false;

        usuario!.Servidores.Remove(servidor);
        foreach (var cargo in usuario.Cargos.Where(c => c.ServidorId == servidorId).ToList()) usuario.Cargos.Remove(cargo);
        await _db.SaveChangesAsync();

        await _db.Mencoes
            .Where(m => m.UsuarioId == membroId && _db.Chats.Any(c => c.Id == m.Mensagem.ChatId && c.ServidorId == servidorId))
            .ExecuteDeleteAsync();
        return true;
    }

    public Task<Restricao?> BuscarRestricao(string servidorId, string usuarioId)
    {
        return _db.Restricoes.AsNoTracking().FirstOrDefaultAsync(r => r.ServidorId == servidorId && r.UsuarioId == usuarioId);
    }

    public Task<List<Restricao>> ListarRestricoes(string servidorId)
    {
        return _db.Restricoes.AsNoTracking().Include(r => r.Usuario).Where(r => r.ServidorId == servidorId).OrderBy(r => r.Usuario.UserName).ToListAsync();
    }

    public Task Restringir(string servidorId, string usuarioId, bool banido)
    {
        // o banimento substitui o silêncio, e silenciar nunca desfaz um banimento
        return _db.Database.ExecuteSqlAsync($"""
            INSERT INTO "Restricoes" ("ServidorId", "UsuarioId", "Banido") VALUES ({servidorId}, {usuarioId}, {banido})
            ON CONFLICT ("ServidorId", "UsuarioId") DO UPDATE SET "Banido" = "Restricoes"."Banido" OR EXCLUDED."Banido"
            """);
    }

    public async Task<bool> TirarRestricao(string servidorId, string usuarioId, bool banido)
    {
        return await _db.Restricoes
            .Where(r => r.ServidorId == servidorId && r.UsuarioId == usuarioId && r.Banido == banido)
            .ExecuteDeleteAsync() > 0;
    }

    public async Task Excluir(Servidor servidor)
    {
        _db.Servidores.Remove(servidor);
        await _db.SaveChangesAsync();
    }

    public Task<List<Cargo>> ListarCargos(string servidorId)
    {
        return _db.Cargos.Where(c => c.ServidorId == servidorId).OrderBy(c => c.Posicao).ThenBy(c => c.CriadoEm).ToListAsync();
    }

    public Task<List<Cargo>> ListarCargosDoUsuario(string usuarioId)
    {
        return _db.Cargos.AsNoTracking().Where(c => c.Usuarios.Any(u => u.Id == usuarioId)).ToListAsync();
    }

    public async Task ExcluirCargo(Cargo cargo)
    {
        _db.Cargos.Remove(cargo);
        await _db.SaveChangesAsync();
    }

    public async Task CriarCargo(Cargo cargo)
    {
        _db.Cargos.Add(cargo);
        await _db.SaveChangesAsync();
    }

    public Task<Cargo?> BuscarCargo(string cargoId, string servidorId)
    {
        return _db.Cargos
            .Include(c => c.Usuarios)
            .FirstOrDefaultAsync(c => c.Id == cargoId && c.ServidorId == servidorId);
    }

    public Task Salvar()
    {
        return _db.SaveChangesAsync();
    }
}
