using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using NexusChat.Api.Models;
using NexusChat.Enums;

namespace NexusChat.Repositorio;

public class UsuarioRepositorio : IUsuarioRepositorio
{
    private readonly UserManager<Usuario> _userManager;

    public UsuarioRepositorio(UserManager<Usuario> userManager)
    {
        _userManager = userManager;
    }

    public Task<IdentityResult> Registrar(Usuario usuario, string senha)
    {
        return _userManager.CreateAsync(usuario, senha);
    }

    public Task<Usuario?> ObterPorId(string id)
    {
        return _userManager.FindByIdAsync(id);
    }

    public Task<Usuario?> ObterPorNomeDeUsuario(string nomeDeUsuario)
    {
        return _userManager.FindByNameAsync(nomeDeUsuario);
    }

    public Task<bool> VerificarSenha(Usuario usuario, string senha)
    {
        return _userManager.CheckPasswordAsync(usuario, senha);
    }

    public Task<IdentityResult> Atualizar(Usuario usuario)
    {
        return _userManager.UpdateAsync(usuario);
    }

    // Ids dos amigos e de quem divide algum servidor com o usuário.
    public Task<List<string>> ListarContatos(string id)
    {
        return _userManager.Users
            .Where(u => u.Id != id && (
                u.Servidores.Any(s => s.Membros.Any(m => m.Id == id)) ||
                u.PedidosEnviados.Any(a => a.DestinatarioId == id && a.Status == AmizadeStatus.Aceito) ||
                u.PedidosRecebidos.Any(a => a.SolicitanteId == id && a.Status == AmizadeStatus.Aceito)))
            .Select(u => u.Id)
            .ToListAsync();
    }
}