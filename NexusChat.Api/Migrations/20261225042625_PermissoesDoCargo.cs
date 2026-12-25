using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class PermissoesDoCargo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Permissoes",
                table: "Cargos",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Permissoes",
                table: "Cargos");
        }
    }
}
