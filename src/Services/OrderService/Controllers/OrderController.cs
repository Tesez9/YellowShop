using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using OrderService.Data;
using OrderService.Models;
using OrderService.Dtos;
using StackExchange.Redis;

namespace OrderService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrderController : ControllerBase
{
    private readonly OrderDbContext _db;
    private readonly IConnectionMultiplexer _redis;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;

    public OrderController(OrderDbContext db, IConnectionMultiplexer redis, IHttpClientFactory httpClientFactory, IConfiguration configuration)
    {
        _db = db;
        _redis = redis;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
    }


    [HttpGet("cart/{userId}")]
    public async Task<IActionResult> GetCart(int userId)
    {
        var redisDb = _redis.GetDatabase();
        var data = await redisDb.StringGetAsync($"cart:{userId}");
        if (!data.HasValue) return Ok(new List<CartItem>());
        return Ok(JsonSerializer.Deserialize<List<CartItem>>(data!));
    }

    [HttpPost("cart/{userId}")]
    public async Task<IActionResult> AddToCart(int userId, [FromBody] CartItem item)
    {
        if (item.Quantity <= 0)
            return BadRequest(new { message = "Кількість має бути більше 0" });

        try
        {
            var client = _httpClientFactory.CreateClient();
            var payload = JsonContent.Create(new { quantity = item.Quantity });

            var productUrl = _configuration["ProductService:Url"] ?? "http://product-service:8080";

            var stockResp = await client.PatchAsync(
                $"{productUrl}/api/product/{item.ProductId}/decrement-stock",
                payload
            );

            if (!stockResp.IsSuccessStatusCode)
            {
                var err = await stockResp.Content.ReadAsStringAsync();
                return BadRequest(new { message = "Товару недостатньо на складі" });
            }
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { message = "ProductService недоступний", detail = ex.Message });
        }

        var redisDb = _redis.GetDatabase();
        var cartJson = await redisDb.StringGetAsync($"cart:{userId}");
        var cart = cartJson.HasValue
            ? JsonSerializer.Deserialize<List<CartItem>>(cartJson!)!
            : new List<CartItem>();

        var existing = cart.FirstOrDefault(c => c.ProductId == item.ProductId);
        if (existing != null)
            existing.Quantity += item.Quantity;
        else
            cart.Add(item);

        await redisDb.StringSetAsync(
            $"cart:{userId}",
            JsonSerializer.Serialize(cart),
            TimeSpan.FromDays(7)
        );

        return Ok(cart);
    }

    [HttpDelete("cart/{userId}/{productId}")]
    public async Task<IActionResult> RemoveFromCart(int userId, int productId)
    {
        var redisDb = _redis.GetDatabase();
        var cartJson = await redisDb.StringGetAsync($"cart:{userId}");
        if (!cartJson.HasValue) return Ok(new List<CartItem>());

        var cart = JsonSerializer.Deserialize<List<CartItem>>(cartJson!)!;
        var itemToRemove = cart.FirstOrDefault(c => c.ProductId == productId);

        if (itemToRemove != null)
        {
            try
            {
                var client = _httpClientFactory.CreateClient();
                var content = JsonContent.Create(new { quantity = itemToRemove.Quantity });
                var productUrl = _configuration["ProductService:Url"] ?? "http://yellow-product:8080";

                await client.PatchAsync($"{productUrl}/api/product/{productId}/increment-stock", content);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Ошибка при возврате товара: {ex.Message}");
            }

            cart.Remove(itemToRemove);
            await redisDb.StringSetAsync($"cart:{userId}", JsonSerializer.Serialize(cart));
        }

        return Ok(cart);
    }

    [HttpDelete("cart/{userId}")]
    public async Task<IActionResult> ClearCart(int userId)
    {
        await _redis.GetDatabase().KeyDeleteAsync($"cart:{userId}");
        return Ok(new { message = "Кошик очищено" });
    }


    [HttpPost("checkout/{userId}")]
    public async Task<IActionResult> Checkout(int userId, [FromBody] CheckoutRequest dto)
    {
        if (string.IsNullOrWhiteSpace(dto.DeliveryAddress))
            return BadRequest(new { message = "Вкажіть адресу доставки" });

        var redisDb = _redis.GetDatabase();
        var cartJson = await redisDb.StringGetAsync($"cart:{userId}");
        if (!cartJson.HasValue)
            return BadRequest(new { message = "Кошик порожній" });

        var cart = JsonSerializer.Deserialize<List<CartItem>>(cartJson!)!;
        if (!cart.Any())
            return BadRequest(new { message = "Кошик порожній" });

        var order = new OrderService.Models.Order
        {
            UserId = userId,
            UserEmail = dto.UserEmail ?? "",
            DeliveryAddress = dto.DeliveryAddress.Trim(),
            TotalPrice = cart.Sum(c => c.Price * c.Quantity),
            Status = "paid",
            Items = cart.Select(c => new OrderItem
            {
                ProductId = c.ProductId,
                ProductName = c.ProductName,
                ImageUrl = c.ImageUrl ?? "",
                Price = c.Price,
                Quantity = c.Quantity,
            }).ToList()
        };

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();
        await redisDb.KeyDeleteAsync($"cart:{userId}");

        return Ok(order);
    }

    [HttpGet("all")]
    public async Task<IActionResult> GetAllOrders()
    {
        var orders = await _db.Orders
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();
        return Ok(orders);
    }

    [HttpGet("user/{userId}")]
    public async Task<IActionResult> GetUserOrders(int userId)
    {
        var orders = await _db.Orders
            .Include(o => o.Items)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();
        return Ok(orders);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null)
            return NotFound(new { message = "Замовлення не знайдено" });
        return Ok(order);
    }
    [HttpPatch("update-status/{id}")]
    public async Task<ActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        if (dto == null || string.IsNullOrEmpty(dto.Status))
        {
            return BadRequest(new { message = "Невірні дані статусу" });
        }

        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == id);

        if (order == null)
        {
            return NotFound(new { message = "Замовлення не знайдено" });
        }

        order.Status = dto.Status;

        try
        {
            await _db.SaveChangesAsync();
            return Ok(new { message = "Статус успешно обновлен", currentStatus = order.Status });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Ошибка БД", detail = ex.Message });
        }
    }
    public class CartItem
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public decimal Price { get; set; }
        public int Quantity { get; set; }
    }

    public class CheckoutRequest
    {
        public string DeliveryAddress { get; set; } = string.Empty;
        public string? UserEmail { get; set; }
    }
}