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

    public async Task<Chat> Criar(string nome, string servidorId, string? categoriaId, bool ehDeVoz)
    {
        var chat = new Chat()
        {
            EhDeVoz = ehDeVoz,
            ServidorId = servidorId,
            Nome = nome,
            CategoriaId = categoriaId
        };
        await _db.Chats.AddAsync(chat);
        await _db.SaveChangesAsync();
        return chat;
    }

    public Task<Chat?> Buscar(string chatId)
    {
        return _db.Chats.FirstOrDefaultAsync(c => c.Id == chatId);
    }

    public async Task Excluir(Chat chat)
    {
        _db.Chats.Remove(chat);
        await _db.SaveChangesAsync();
    }

    public Task<List<Categoria>> ListarCategorias(string servidorId)
    {
        return _db.Categorias.Where(c => c.ServidorId == servidorId).OrderBy(c => c.CriadoEm).ToListAsync();
    }

    public Task<Categoria?> BuscarCategoria(string categoriaId, string servidorId)
    {
        return _db.Categorias.FirstOrDefaultAsync(c => c.Id == categoriaId && c.ServidorId == servidorId);
    }

    public async Task CriarCategoria(Categoria categoria)
    {
        _db.Categorias.Add(categoria);
        await _db.SaveChangesAsync();
    }

    public async Task ExcluirCategoria(Categoria categoria)
    {
        _db.Categorias.Remove(categoria);
        await _db.SaveChangesAsync();
    }

    public Task Salvar()
    {
        return _db.SaveChangesAsync();
    }
}
