using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class ReacoesRespostasEEdicao : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "EditadaEm",
                table: "Mensagens",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RespostaAId",
                table: "Mensagens",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Reacoes",
                columns: table => new
                {
                    MensagemId = table.Column<string>(type: "text", nullable: false),
                    UsuarioId = table.Column<string>(type: "text", nullable: false),
                    Emoji = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reacoes", x => new { x.MensagemId, x.UsuarioId, x.Emoji });
                    table.ForeignKey(
                        name: "FK_Reacoes_AspNetUsers_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Reacoes_Mensagens_MensagemId",
                        column: x => x.MensagemId,
                        principalTable: "Mensagens",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Mensagens_RespostaAId",
                table: "Mensagens",
                column: "RespostaAId");

            migrationBuilder.CreateIndex(
                name: "IX_Reacoes_UsuarioId",
                table: "Reacoes",
                column: "UsuarioId");

            migrationBuilder.AddForeignKey(
                name: "FK_Mensagens_Mensagens_RespostaAId",
                table: "Mensagens",
                column: "RespostaAId",
                principalTable: "Mensagens",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Mensagens_Mensagens_RespostaAId",
                table: "Mensagens");

            migrationBuilder.DropTable(
                name: "Reacoes");

            migrationBuilder.DropIndex(
                name: "IX_Mensagens_RespostaAId",
                table: "Mensagens");

            migrationBuilder.DropColumn(
                name: "EditadaEm",
                table: "Mensagens");

            migrationBuilder.DropColumn(
                name: "RespostaAId",
                table: "Mensagens");
        }
    }
}
