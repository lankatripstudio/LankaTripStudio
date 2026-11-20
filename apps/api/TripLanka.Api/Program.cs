using Microsoft.EntityFrameworkCore;
using TripLanka.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// 1. Register Services
// ==========================================

// Register PostgreSQL & ApplicationDbContext
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Add API Controllers
builder.Services.AddControllers();

// Configure Swagger / OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Configure CORS for Next.js frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("NextJsPolicy", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// ==========================================
// 2. Build Application
// ==========================================

var app = builder.Build();

// ==========================================
// 3. Configure HTTP Request Pipeline
// ==========================================

// Enable Swagger in development
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "Trip Lanka API v1"
        );
    });
}

// Redirect HTTP to HTTPS
app.UseHttpsRedirection();

// Enable CORS
app.UseCors("NextJsPolicy");

// Authorization middleware
app.UseAuthorization();

// Map API Controllers
app.MapControllers();

// Start Application
app.Run();