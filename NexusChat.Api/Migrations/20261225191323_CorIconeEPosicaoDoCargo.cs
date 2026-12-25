using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class CorIconeEPosicaoDoCargo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Cor",
                table: "Cargos",
                type: "character varying(7)",
                maxLength: 7,
                nullable: false,
                defaultValue: "#99aab5");

            migrationBuilder.AddColumn<string>(
                name: "Icone",
                table: "Cargos",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Posicao",
                table: "Cargos",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Cor",
                table: "Cargos");

            migrationBuilder.DropColumn(
                name: "Icone",
                table: "Cargos");

            migrationBuilder.DropColumn(
                name: "Posicao",
                table: "Cargos");
        }
    }
}
