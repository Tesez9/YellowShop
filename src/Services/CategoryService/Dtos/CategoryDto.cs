namespace CategoryService.Dtos;

public record CategoryDto(
    int Id,
    string Name,
    string? ImageUrl   
);