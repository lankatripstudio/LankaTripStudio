using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TripLanka.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddItemPaymentTracking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ItineraryItemId",
                table: "PaymentLedgers",
                type: "uuid",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ItineraryItemId",
                table: "PaymentLedgers");
        }
    }
}
