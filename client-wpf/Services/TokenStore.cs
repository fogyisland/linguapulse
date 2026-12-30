using System.IO;
using System.Security.Cryptography;
using System.Text.Json;

namespace LinguaPulse.Wpf.Services;

/// <summary>
/// Persists the server URL and cloud token under %APPDATA%\LinguaPulse,
/// encrypted per-user with DPAPI (CurrentUser scope). A corrupted or
/// undecryptable blob (profile migration, tampering) degrades to "no saved
/// session" instead of crashing.
/// </summary>
public sealed class TokenStore
{
    private const string EntropyExtra = "LinguaPulse.Wpf.TokenStore.v1";

    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly string storePath;

    public TokenStore()
    {
        string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        storePath = Path.Combine(appData, "LinguaPulse", "session.bin");
    }

    /// <summary>Stored session data (plain struct inside the encrypted blob).</summary>
    public sealed record SavedSession(string ServerUrl, string Token);

    public void Save(SavedSession session)
    {
        string json = JsonSerializer.Serialize(session, SerializerOptions);
        byte[] plain = System.Text.Encoding.UTF8.GetBytes(json);
        byte[] entropy = System.Text.Encoding.UTF8.GetBytes(EntropyExtra);
        byte[] encrypted = ProtectedData.Protect(plain, entropy, DataProtectionScope.CurrentUser);

        string? directory = Path.GetDirectoryName(storePath);
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }
        File.WriteAllBytes(storePath, encrypted);
    }

    /// <summary>Returns the saved session, or null when absent/unreadable.</summary>
    public SavedSession? TryLoad()
    {
        if (!File.Exists(storePath))
        {
            return null;
        }
        try
        {
            byte[] encrypted = File.ReadAllBytes(storePath);
            byte[] entropy = System.Text.Encoding.UTF8.GetBytes(EntropyExtra);
            byte[] plain = ProtectedData.Unprotect(encrypted, entropy, DataProtectionScope.CurrentUser);
            return JsonSerializer.Deserialize<SavedSession>(plain, SerializerOptions);
        }
        catch (CryptographicException error)
        {
            Console.Error.WriteLine("TokenStore decrypt failed: " + error.Message);
            return null;
        }
        catch (IOException error)
        {
            Console.Error.WriteLine("TokenStore read failed: " + error.Message);
            return null;
        }
        catch (JsonException error)
        {
            Console.Error.WriteLine("TokenStore payload invalid: " + error.Message);
            return null;
        }
    }

    public void Clear()
    {
        try
        {
            if (File.Exists(storePath))
            {
                File.Delete(storePath);
            }
        }
        catch (IOException error)
        {
            Console.Error.WriteLine("TokenStore delete failed: " + error.Message);
        }
    }
}
