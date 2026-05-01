namespace CategoryService.Dtos;

public record CreateCategoryDto(
    string Name,
    string? ImageUrl
);