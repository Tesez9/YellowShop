using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AuthService.Data;
using AuthService.Models;
using StackExchange.Redis;

namespace AuthService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthDbContext _db;
    private readonly IConfiguration _config;
    private readonly IConnectionMultiplexer _redis;

    public AuthController(AuthDbContext db, IConfiguration config, IConnectionMultiplexer redis)
    {
        _db = db;
        _config = config;
        _redis = redis;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) ||
            string.IsNullOrWhiteSpace(dto.Email) ||
            string.IsNullOrWhiteSpace(dto.Password))
            return BadRequest(new { message = "Всі поля обов'язкові" });

        if (dto.Password.Length < 6)
            return BadRequest(new { message = "Пароль має бути мінімум 6 символів" });

        if (await _db.Users.AnyAsync(u => u.Email == dto.Email))
            return BadRequest(new { message = "Цей email вже зареєстрований" });

        var user = new User
        {
            Name = dto.Name.Trim(),
            Email = dto.Email.Trim().ToLower(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password)
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Реєстрація успішна" });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
            return BadRequest(new { message = "Введіть email та пароль" });

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == dto.Email.Trim().ToLower());

        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return Unauthorized(new { message = "Невірний email або пароль" });

        var token = GenerateToken(user);

        var redisDb = _redis.GetDatabase();
        await redisDb.StringSetAsync($"session:{user.Id}", token, TimeSpan.FromHours(24));

        return Ok(new
        {
            token,
            user = new { user.Id, user.Name, user.Email, user.Role }
        });
    }

    [HttpPost("logout/{userId}")]
    public async Task<IActionResult> Logout(int userId)
    {
        var redisDb = _redis.GetDatabase();
        await redisDb.KeyDeleteAsync($"session:{userId}");
        return Ok(new { message = "Вихід виконано" });
    }

    [HttpGet("me/{userId}")]
    public async Task<IActionResult> GetMe(int userId)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user == null)
            return NotFound(new { message = "Користувача не знайдено" });

        return Ok(new { user.Id, user.Name, user.Email, user.Role });
    }

    private string GenerateToken(User user)
    {
        var secret = _config["Jwt:Secret"] ?? "supersecretkey123456789yellowshop!!";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            claims: claims,
            expires: DateTime.UtcNow.AddHours(24),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

public record RegisterDto(string Name, string Email, string Password);
public record LoginDto(string Email, string Password);