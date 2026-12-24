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

    public async Task<List<string>> BuscarMembros(string codigo)
    {
        var membros = await _db.Servidores
            .Where(s => s.CodigoConvite == codigo)
            .SelectMany(s => s.Membros)
            .Where(m => m.UserName != null)
            .Select(m => m.UserName!)
            .OrderBy(nome => nome)
            .ToListAsync();
        return membros;
        
    }

    
    public Task Salvar()
    {
        return _db.SaveChangesAsync();
    }
}
