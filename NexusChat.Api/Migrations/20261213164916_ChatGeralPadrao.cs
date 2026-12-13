using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class ChatGeralPadrao : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "CriadoEm",
                table: "Chats",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            // Servidores que já existiam também ganham o chat geral.
            migrationBuilder.Sql(
                """
                INSERT INTO "Chats" ("Id", "Nome", "ServidorId", "CriadoEm")
                SELECT gen_random_uuid()::text, 'geral', s."Id", s."CriadoEm"
                FROM "Servidores" s
                WHERE NOT EXISTS (SELECT 1 FROM "Chats" c WHERE c."ServidorId" = s."Id");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CriadoEm",
                table: "Chats");
        }
    }
}
