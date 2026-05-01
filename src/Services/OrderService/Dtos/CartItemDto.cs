namespace OrderService.Dtos;

public record CartItemDto(
    int ProductId,
    string ProductName,
    decimal Price,
    int Quantity,
    string? ImageUrl
);