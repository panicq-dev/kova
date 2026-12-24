using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class MensagensDoChat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Mensagens_ChatId",
                table: "Mensagens");

            migrationBuilder.AlterColumn<string>(
                name: "DestinatarioId",
                table: "Mensagens",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.CreateIndex(
                name: "IX_Mensagens_ChatId_EnviadaEm",
                table: "Mensagens",
                columns: new[] { "ChatId", "EnviadaEm" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Mensagens_ChatId_EnviadaEm",
                table: "Mensagens");

            migrationBuilder.AlterColumn<string>(
                name: "DestinatarioId",
                table: "Mensagens",
                type: "text",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Mensagens_ChatId",
                table: "Mensagens",
                column: "ChatId");
        }
    }
}
