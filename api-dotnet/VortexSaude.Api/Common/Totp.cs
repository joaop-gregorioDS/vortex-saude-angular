using System.Buffers.Binary;
using System.Security.Cryptography;

namespace VortexSaude.Api.Common;

/// <summary>Código de uso único por tempo (RFC 6238: SHA-1, 6 dígitos, janela de 30 s).</summary>
public static class Totp
{
    private const int Step = 30;

    public static string Code(byte[] key, DateTimeOffset at)
    {
        Span<byte> counter = stackalloc byte[8];
        BinaryPrimitives.WriteInt64BigEndian(counter, at.ToUnixTimeSeconds() / Step);
        var hash = HMACSHA1.HashData(key, counter);
        var offset = hash[^1] & 0x0F;
        var number = BinaryPrimitives.ReadInt32BigEndian(hash.AsSpan(offset, 4)) & 0x7FFFFFFF;
        return (number % 1_000_000).ToString("D6");
    }

    /// <summary>Aceita a janela atual e as vizinhas, para tolerar a virada do tempo enquanto se digita.</summary>
    public static bool Verify(byte[] key, string code, DateTimeOffset now) =>
        Enumerable.Range(-1, 3).Any(w => CryptographicOperations.FixedTimeEquals(
            System.Text.Encoding.ASCII.GetBytes(Code(key, now.AddSeconds(w * Step))), System.Text.Encoding.ASCII.GetBytes(code)));
}
