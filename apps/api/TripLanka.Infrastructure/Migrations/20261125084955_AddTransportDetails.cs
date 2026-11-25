using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TripLanka.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTransportDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DriverName",
                table: "Listings",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "DriverStatus",
                table: "Listings",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "VehicleCapacity",
                table: "Listings",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VehicleType",
                table: "Listings",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DriverName",
                table: "Listings");

            migrationBuilder.DropColumn(
                name: "DriverStatus",
                table: "Listings");

            migrationBuilder.DropColumn(
                name: "VehicleCapacity",
                table: "Listings");

            migrationBuilder.DropColumn(
                name: "VehicleType",
                table: "Listings");
        }
    }
}
