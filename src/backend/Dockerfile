FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY GridSense.sln .
COPY GridSense.Domain/GridSense.Domain.csproj GridSense.Domain/
COPY GridSense.Application/GridSense.Application.csproj GridSense.Application/
COPY GridSense.Infrastructure/GridSense.Infrastructure.csproj GridSense.Infrastructure/
COPY GridSense.Api/GridSense.Api.csproj GridSense.Api/

RUN dotnet restore GridSense.sln

COPY . .
RUN dotnet publish GridSense.Api/GridSense.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "GridSense.Api.dll"]
