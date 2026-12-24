using Microsoft.EntityFrameworkCore;
using NexusChat.Data;
using NexusChat.Models;

namespace NexusChat.Repositorio.Chats;

public class ChatRepositorio : IChatRepositorio
{
    private readonly AppDbContext _db;

    public ChatRepositorio(AppDbContext db)
    {
        _db = db;
    }

    public Task<bool> EhMembroDoServidor(string usuarioId, string servidorId)
    {
        return _db.Servidores.AnyAsync(s => s.Id == servidorId && s.Membros.Any(u => u.Id == usuarioId));
    }

    public Task<bool> EhMembroDoChat(string usuarioId, string chatId)
    {
        return _db.Chats.AnyAsync(c => c.Id == chatId && c.Servidor.Membros.Any(u => u.Id == usuarioId));
    }

    public Task<List<Chat>> ListarPorServidor(string servidorId)
    {
        return _db.Chats.Where(c => c.ServidorId == servidorId).OrderBy(c => c.CriadoEm).ToListAsync();
    }

    public async Task<Chat> Criar(string nome, string servidorId)
    {
        var chat = new Chat()
        {
            ServidorId = servidorId,
            Nome = nome
        };
        await _db.Chats.AddAsync(chat);
        await _db.SaveChangesAsync();
        return chat;
    }
}
