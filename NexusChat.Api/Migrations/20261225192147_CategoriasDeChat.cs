using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class CategoriasDeChat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Mensagens_Chats_ChatId",
                table: "Mensagens");

            migrationBuilder.AddColumn<string>(
                name: "CategoriaId",
                table: "Chats",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Categorias",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    Nome = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    ServidorId = table.Column<string>(type: "text", nullable: false),
                    CriadoEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Categorias", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Categorias_Servidores_ServidorId",
                        column: x => x.ServidorId,
                        principalTable: "Servidores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Chats_CategoriaId",
                table: "Chats",
                column: "CategoriaId");

            migrationBuilder.CreateIndex(
                name: "IX_Categorias_ServidorId",
                table: "Categorias",
                column: "ServidorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Chats_Categorias_CategoriaId",
                table: "Chats",
                column: "CategoriaId",
                principalTable: "Categorias",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Mensagens_Chats_ChatId",
                table: "Mensagens",
                column: "ChatId",
                principalTable: "Chats",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Chats_Categorias_CategoriaId",
                table: "Chats");

            migrationBuilder.DropForeignKey(
                name: "FK_Mensagens_Chats_ChatId",
                table: "Mensagens");

            migrationBuilder.DropTable(
                name: "Categorias");

            migrationBuilder.DropIndex(
                name: "IX_Chats_CategoriaId",
                table: "Chats");

            migrationBuilder.DropColumn(
                name: "CategoriaId",
                table: "Chats");

            migrationBuilder.AddForeignKey(
                name: "FK_Mensagens_Chats_ChatId",
                table: "Mensagens",
                column: "ChatId",
                principalTable: "Chats",
                principalColumn: "Id");
        }
    }
}
