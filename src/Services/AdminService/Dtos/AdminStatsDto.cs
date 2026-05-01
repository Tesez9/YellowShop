namespace AdminService.Dtos;

public record AdminStatsDto(
    int TotalProducts,
    int TotalUsers,
    int TotalOrders,
    decimal TotalRevenue
);