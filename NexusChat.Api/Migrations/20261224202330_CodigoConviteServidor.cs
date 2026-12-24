using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class CodigoConviteServidor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CodigoConvite",
                table: "Servidores",
                type: "text",
                nullable: true);

            // Servidores que já existiam também ganham um código de convite.
            migrationBuilder.Sql(
                """
                UPDATE "Servidores"
                SET "CodigoConvite" = upper(left(replace(gen_random_uuid()::text, '-', ''), 10));
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Servidores_CodigoConvite",
                table: "Servidores",
                column: "CodigoConvite",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Servidores_CodigoConvite",
                table: "Servidores");

            migrationBuilder.DropColumn(
                name: "CodigoConvite",
                table: "Servidores");
        }
    }
}
