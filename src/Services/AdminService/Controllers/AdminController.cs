using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace AdminService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly IHttpClientFactory _httpClientFactory;

    private const string ProductUrl = "http://localhost:5003";
    private const string CategoryUrl = "http://localhost:5002";
    private const string OrderUrl = "http://localhost:5004";

    public AdminController(IHttpClientFactory httpClientFactory)
    {
        _httpClientFactory = httpClientFactory;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var client = _httpClientFactory.CreateClient();
        int totalProducts = 0, totalCategories = 0, totalOrders = 0;

        try
        {
            var productsJson = await client.GetStringAsync($"{ProductUrl}/api/product");
            var products = JsonSerializer.Deserialize<List<object>>(productsJson);
            totalProducts = products?.Count ?? 0;
        }
        catch {  }

        try
        {
            var categoriesJson = await client.GetStringAsync($"{CategoryUrl}/api/category");
            var categories = JsonSerializer.Deserialize<List<object>>(categoriesJson);
            totalCategories = categories?.Count ?? 0;
        }
        catch { }

        try
        {
            var ordersJson = await client.GetStringAsync($"{OrderUrl}/api/order/all");
            var orders = JsonSerializer.Deserialize<List<object>>(ordersJson);
            totalOrders = orders?.Count ?? 0;
        }
        catch { }

        return Ok(new
        {
            totalProducts,
            totalCategories,
            totalOrders,
            timestamp = DateTime.UtcNow
        });
    }

    [HttpGet("products")]
    public async Task<IActionResult> GetProducts()
    {
        var client = _httpClientFactory.CreateClient();
        try
        {
            var response = await client.GetStringAsync($"{ProductUrl}/api/product");
            return Content(response, "application/json");
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { message = "ProductService недоступний", detail = ex.Message });
        }
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var client = _httpClientFactory.CreateClient();
        try
        {
            var response = await client.GetStringAsync($"{CategoryUrl}/api/category");
            return Content(response, "application/json");
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { message = "CategoryService недоступний", detail = ex.Message });
        }
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders()
    {
        var client = _httpClientFactory.CreateClient();
        try
        {
            var response = await client.GetStringAsync($"{OrderUrl}/api/order/all");
            return Content(response, "application/json");
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { message = "OrderService недоступний", detail = ex.Message });
        }
    }
}