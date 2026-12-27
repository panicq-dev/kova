using Microsoft.AspNetCore.Identity;
using NexusChat.Api.Models;

namespace NexusChat.Repositorio;

public interface IUsuarioRepositorio
{
    Task<IdentityResult> Registrar(Usuario usuario, string senha);
    Task<Usuario?> ObterPorId(string id);
    Task<Usuario?> ObterPorNomeDeUsuario(string nomeDeUsuario);
    Task<Usuario?> ObterPorEmail(string email);
    Task<bool> VerificarSenha(Usuario usuario, string senha);
    Task<string> GerarCodigoDeSenha(Usuario usuario);
    Task<IdentityResult> RedefinirSenha(Usuario usuario, string codigo, string senha);
    Task<IdentityResult> Atualizar(Usuario usuario);
    Task<List<string>> ListarContatos(string id);
}