using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using NexusChat.Api.Models;
using NexusChat.Models;

namespace NexusChat.Data;

public class AppDbContext :  IdentityDbContext<Usuario>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
        
    }
    
    public DbSet<Amizade> Amizades { get; set; }
    public DbSet<Mensagem> Mensagens { get; set; }
    public DbSet<Servidor> Servidores { get; set; }
    public DbSet<Chat> Chats { get; set; }
    public DbSet<Cargo> Cargos { get; set; }
    public DbSet<Categoria> Categorias { get; set; }
    public DbSet<Mencao> Mencoes { get; set; }
    public DbSet<Leitura> Leituras { get; set; }
    public DbSet<Restricao> Restricoes { get; set; }
    public DbSet<Reacao> Reacoes { get; set; }
    public DbSet<Anexo> Anexos { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // busca que ignora acentos
        builder.HasPostgresExtension("unaccent");

        builder.Entity<Amizade>(entity =>
        {
            // Solicitante
            entity.HasOne(f => f.Solicitante)
                .WithMany(u => u.PedidosEnviados)
                .HasForeignKey(f => f.SolicitanteId)
                .OnDelete(DeleteBehavior.Restrict); 

            // Destinatario
            entity.HasOne(f => f.Destinatario)
                .WithMany(u => u.PedidosRecebidos)
                .HasForeignKey(f => f.DestinatarioId)
                .OnDelete(DeleteBehavior.Restrict);

            
            entity.HasIndex(f => new { f.DestinatarioId, f.SolicitanteId })
                .IsUnique();
        });

        builder.Entity<Servidor>(entity =>
        {
            entity.Property(s => s.Nome).HasMaxLength(50);
            entity.HasIndex(s => s.CodigoConvite).IsUnique();
            entity.HasMany(s => s.Membros).WithMany(u => u.Servidores);
            entity.HasOne(s => s.Dono)
                .WithMany()
                .HasForeignKey(s => s.DonoId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Cargo>()
            .HasMany(c => c.Usuarios)
            .WithMany(u => u.Cargos);

        builder.Entity<Chat>(entity =>
        {
            entity.HasMany(c => c.Mensagens)
                .WithOne()
                .HasForeignKey(m => m.ChatId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(c => c.Categoria)
                .WithMany(c => c.Chats)
                .HasForeignKey(c => c.CategoriaId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<Mencao>().HasKey(m => new { m.UsuarioId, m.MensagemId });

        builder.Entity<Leitura>().HasKey(l => new { l.UsuarioId, l.ConversaId });

        builder.Entity<Restricao>().HasKey(r => new { r.ServidorId, r.UsuarioId });

        builder.Entity<Reacao>().HasKey(r => new { r.MensagemId, r.UsuarioId, r.Emoji });

        builder.Entity<Mensagem>(entity =>
        {
            entity.Property(m => m.Texto).HasMaxLength(2000);

            entity.HasOne(m => m.Remetente)
                .WithMany()
                .HasForeignKey(m => m.RemetenteId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(m => m.Destinatario)
                .WithMany()
                .HasForeignKey(m => m.DestinatarioId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(m => m.RespostaA)
                .WithMany()
                .HasForeignKey(m => m.RespostaAId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(m => new { m.RemetenteId, m.DestinatarioId, m.EnviadaEm });
            entity.HasIndex(m => new { m.ChatId, m.EnviadaEm });
        });
    }
}