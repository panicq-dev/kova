namespace NexusChat.Enums;

// Os valores ficam salvos no banco e são repetidos no site (servidorService.ts): não reordenar.
[Flags]
public enum Permissao
{
    Nenhuma = 0,
    Administrador = 1,
    GerenciarServidor = 2,
    GerenciarCargos = 4,
    GerenciarChats = 8,
    ExpulsarMembros = 16,
    Todas = Administrador | GerenciarServidor | GerenciarCargos | GerenciarChats | ExpulsarMembros
}
