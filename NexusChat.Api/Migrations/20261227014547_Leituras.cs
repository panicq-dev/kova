using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class Leituras : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Leituras",
                columns: table => new
                {
                    UsuarioId = table.Column<string>(type: "text", nullable: false),
                    ConversaId = table.Column<string>(type: "text", nullable: false),
                    LidaEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Leituras", x => new { x.UsuarioId, x.ConversaId });
                    table.ForeignKey(
                        name: "FK_Leituras_AspNetUsers_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // sem isto, todo o histórico apareceria como não lido
            migrationBuilder.Sql("""
                INSERT INTO "Leituras" ("UsuarioId", "ConversaId", "LidaEm")
                SELECT m."MembrosId", c."Id", now() FROM "ServidorUsuario" m JOIN "Chats" c ON c."ServidorId" = m."ServidoresId"
                UNION ALL
                SELECT "SolicitanteId", "DestinatarioId", now() FROM "Amizades"
                UNION ALL
                SELECT "DestinatarioId", "SolicitanteId", now() FROM "Amizades"
                ON CONFLICT DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Leituras");
        }
    }
}
