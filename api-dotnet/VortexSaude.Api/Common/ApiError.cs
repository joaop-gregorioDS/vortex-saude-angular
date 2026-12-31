namespace VortexSaude.Api.Common;

public static class ApiError
{
    public static IResult Of(int status, string error) => Results.Json(new { error }, statusCode: status);
    public static IResult NotFound(string error) => Of(404, error);
    public static IResult Invalid(string error) => Of(422, error);
}

/// <summary>Erros de formato do corpo ou da consulta, no formato "campo: mensagem; ..." (400).</summary>
public sealed class Validation
{
    private readonly List<string> _issues = [];
    public Validation Check(bool ok, string field, string message)
    {
        if (!ok) _issues.Add($"{field}: {message}");
        return this;
    }
    public IResult? Result => _issues.Count == 0 ? null : ApiError.Of(400, string.Join("; ", _issues));
}
