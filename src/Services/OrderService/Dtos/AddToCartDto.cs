namespace OrderService.Dtos;

public record AddToCartDto(
    int ProductId,
    string ProductName,
    decimal Price,
    int Quantity
);