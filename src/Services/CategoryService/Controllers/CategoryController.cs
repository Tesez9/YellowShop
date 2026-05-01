using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using CategoryService.Data;
using CategoryService.Models;
using StackExchange.Redis;

namespace CategoryService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoryController : ControllerBase
{
    private readonly CategoryDbContext _db;
    private readonly IConnectionMultiplexer _redis;
    private const string CacheKey = "all_categories";

    public CategoryController(CategoryDbContext db, IConnectionMultiplexer redis)
    {
        _db = db;
        _redis = redis;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var redisDb = _redis.GetDatabase();

        var cached = await redisDb.StringGetAsync(CacheKey);
        if (cached.HasValue)
        {
            var cachedList = JsonSerializer.Deserialize<List<Category>>(cached!);
            return Ok(cachedList);
        }

        var categories = await _db.Categories
            .Where(c => c.IsActive)
            .OrderBy(c => c.Name)
            .ToListAsync();

        await redisDb.StringSetAsync(CacheKey,
            JsonSerializer.Serialize(categories),
            TimeSpan.FromMinutes(10));

        return Ok(categories);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var category = await _db.Categories.FindAsync(id);
        if (category == null)
            return NotFound(new { message = "Категорію не знайдено" });

        return Ok(category);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CategoryDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "Назва категорії обов'язкова" });

        if (await _db.Categories.AnyAsync(c => c.Slug == dto.Slug))
            return BadRequest(new { message = "Категорія з таким slug вже існує" });

        var category = new Category
        {
            Name = dto.Name.Trim(),
            Slug = dto.Slug.Trim().ToLower(),
            ImageUrl = dto.ImageUrl
        };

        _db.Categories.Add(category);
        await _db.SaveChangesAsync();

        await _redis.GetDatabase().KeyDeleteAsync(CacheKey);

        return Ok(category);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] CategoryDto dto)
    {
        var category = await _db.Categories.FindAsync(id);
        if (category == null)
            return NotFound(new { message = "Категорію не знайдено" });

        category.Name = dto.Name.Trim();
        category.Slug = dto.Slug.Trim().ToLower();
        category.ImageUrl = dto.ImageUrl;

        await _db.SaveChangesAsync();
        await _redis.GetDatabase().KeyDeleteAsync(CacheKey);

        return Ok(category);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var category = await _db.Categories.FindAsync(id);
        if (category == null)
            return NotFound(new { message = "Категорію не знайдено" });

        category.IsActive = false; 
        await _db.SaveChangesAsync();
        await _redis.GetDatabase().KeyDeleteAsync(CacheKey);

        return Ok(new { message = "Категорію видалено" });
    }
}

public record CategoryDto(string Name, string Slug, string? ImageUrl);