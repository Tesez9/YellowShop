using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProductService.Data;
using ProductService.Models;
using StackExchange.Redis;

namespace ProductService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductController : ControllerBase
{
    private readonly ProductDbContext _db;
    private readonly IConnectionMultiplexer _redis;

    public ProductController(ProductDbContext db, IConnectionMultiplexer redis)
    {
        _db = db;
        _redis = redis;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? categoryId, [FromQuery] string? search)
    {
        var query = _db.Products.Where(p => p.IsActive);

        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(p => p.Name.Contains(search));

        var products = await query.OrderByDescending(p => p.CreatedAt).ToListAsync();
        return Ok(products);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var redisDb = _redis.GetDatabase();
        var cached = await redisDb.StringGetAsync($"product:{id}");

        if (cached.HasValue)
        {
            var cachedProduct = JsonSerializer.Deserialize<Product>(cached!);
            return Ok(cachedProduct);
        }

        var product = await _db.Products.FindAsync(id);
        if (product == null)
            return NotFound(new { message = "Товар не знайдено" });

        await redisDb.StringSetAsync($"product:{id}",
        JsonSerializer.Serialize(product),
        TimeSpan.FromMinutes(5));

        return Ok(product);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ProductDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "Назва товару обов'язкова" });

        if (dto.Price <= 0)
            return BadRequest(new { message = "Ціна має бути більше0" });

        if (dto.Stock < 0)
            return BadRequest(new { message = "Кількість не може бути від'ємною" });

        var product = new Product
        {
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            Price = dto.Price,
            Stock = dto.Stock,
            ImageUrl = dto.ImageUrl,
            CategoryId = dto.CategoryId
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync();

        return Ok(product);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] ProductDto dto)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null)
            return NotFound(new { message = "Товар не знайдено" });

        product.Name = dto.Name.Trim();
        product.Description = dto.Description?.Trim() ?? string.Empty;
        product.Price = dto.Price;
        product.Stock = dto.Stock;
        product.ImageUrl = dto.ImageUrl;
        product.CategoryId = dto.CategoryId;

        await _db.SaveChangesAsync();

        await _redis.GetDatabase().KeyDeleteAsync($"product:{id}");

        return Ok(product);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null)
            return NotFound(new { message = "Товар не знайдено" });

        product.IsActive = false;
        await _db.SaveChangesAsync();
        await _redis.GetDatabase().KeyDeleteAsync($"product:{id}");

        return Ok(new { message = "Товар видалено" });
    }

    [HttpPatch("{id}/decrement-stock")]
    public async Task<IActionResult> DecrementStock(int id, [FromBody] DecrementStockDto dto)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null)
            return NotFound(new { message = "Товар не знайдено" });

        if (product.Stock < dto.Quantity)
            return BadRequest(new { message = "Недостатньо товару на складі" });

        product.Stock = Math.Max(0, product.Stock - dto.Quantity);
        await _db.SaveChangesAsync();

        await _redis.GetDatabase().KeyDeleteAsync($"product:{id}");

        return Ok(new { id = product.Id, stock = product.Stock });
    }

    [HttpPatch("{id}/increment-stock")]
    public async Task<IActionResult> IncrementStock(int id, [FromBody] IncrementStockDto dto)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null)
            return NotFound(new { message = "Товар не знайдено" });

        product.Stock += dto.Quantity;
        await _db.SaveChangesAsync();

        await _redis.GetDatabase().KeyDeleteAsync($"product:{id}");

        return Ok(new { id = product.Id, stock = product.Stock });
    }
}

public record ProductDto(
 string Name,
 string? Description,
 decimal Price,
 int Stock,
 string? ImageUrl,
 int CategoryId);

public record DecrementStockDto(int Quantity);
public record IncrementStockDto(int Quantity);