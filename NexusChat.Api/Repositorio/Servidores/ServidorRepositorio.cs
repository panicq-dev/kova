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

    // Cada membro vem só com os cargos que tem neste servidor.
    public Task<List<Usuario>> BuscarMembros(string servidorId)
    {
        return _db.Users
            .AsNoTracking()
            .Where(u => u.UserName != null && u.Servidores.Any(s => s.Id == servidorId))
            .Include(u => u.Cargos.Where(c => c.ServidorId == servidorId).OrderBy(c => c.Posicao).ThenBy(c => c.CriadoEm))
            .OrderBy(u => u.UserName)
            .ToListAsync();
    }

    public Task<List<Cargo>> ListarCargos(string servidorId)
    {
        return _db.Cargos.Where(c => c.ServidorId == servidorId).OrderBy(c => c.Posicao).ThenBy(c => c.CriadoEm).ToListAsync();
    }

    // De todos os servidores em que o usuário está.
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
