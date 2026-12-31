# API (ASP.NET Core 10 + EF Core + PostgreSQL) — contexto de build: ./api-dotnet
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY VortexSaude.Api/VortexSaude.Api.csproj VortexSaude.Api/
RUN dotnet restore VortexSaude.Api/VortexSaude.Api.csproj
COPY VortexSaude.Api/ VortexSaude.Api/
RUN dotnet publish VortexSaude.Api/VortexSaude.Api.csproj -c Release -o /out --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0
# curl é usado só pela verificação de saúde
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /out .
ENV ASPNETCORE_HTTP_PORTS=3333
USER $APP_UID
EXPOSE 3333
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 CMD curl -fsS http://127.0.0.1:3333/api/health || exit 1
ENTRYPOINT ["dotnet", "VortexSaude.Api.dll"]
