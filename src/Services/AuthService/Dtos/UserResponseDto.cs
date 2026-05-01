namespace AuthService.Dtos;

public record UserResponseDto(
    int Id,
    string Name,
    string Email,
    string Role      
);