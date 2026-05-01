namespace OrderService.Dtos;

public record OrderResponseDto(
    int Id,
    int UserId,
    string Address,
    decimal Total,
    string Status,      
    DateTime CreatedAt
);