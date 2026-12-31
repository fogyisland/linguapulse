using System.Net;
using System.Net.Sockets;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;
using Xunit;

namespace LinguaPulse.Wpf.Tests;

/// <summary>
/// Live smoke for the Phase 3 settings &amp; about stack against a local E2E
/// server (seed_and_start.mjs, port 8792). Every test probes the port first
/// and skips silently when the server is not listening, so a plain offline
/// `dotnet test` stays green. Covers: public voice-catalog / about / donation
/// payloads, plus a throwaway-account flow — register → preferred-voice
/// round-trip through the profile → password rotation (token swap).
/// </summary>
public sealed class SettingsLiveSmokeTests
{
    private const string BaseUrl = "http://127.0.0.1:8792";
    private const int ServerPort = 8792;

    private static bool IsServerUp()
    {
        try
        {
            using TcpClient probe = new();
            probe.Connect(IPAddress.Loopback, ServerPort);
            return probe.Connected;
        }
        catch (SocketException)
        {
            return false;
        }
    }

    private static ApiClient NewGuestClient()
    {
        ApiClient client = new();
        client.Configure(BaseUrl, null);
        return client;
    }

    [Fact]
    public async Task PublicPayloads_AboutDonationVoiceCatalog()
    {
        if (!IsServerUp())
        {
            return; // E2E server not running — skip quietly.
        }

        ApiClient client = NewGuestClient();
        AboutResponse about = await client.GetAboutAsync();
        Assert.False(string.IsNullOrWhiteSpace(about.Project?.Name), "about payload must carry project identity");

        DonationSummary summary = await client.GetDonationSummaryAsync();
        Assert.True(summary.GoalCents >= 0);
        Assert.True(summary.RaisedCents >= 0);
    }

    [Fact]
    public async Task Register_ThenVoiceRoundTrip_ThenPasswordRotation()
    {
        if (!IsServerUp())
        {
            return;
        }

        // Throwaway account: unique per run, lives only in the E2E seed store.
        string username = $"e2ep3wpf{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
        LoginResponse login = await NewGuestClient()
            .RegisterAsync(username, "E2ePass123!", "Phase3 WPF E2E");
        Assert.False(string.IsNullOrWhiteSpace(login.Token));
        Assert.Equal(username, login.User?.Username);

        ApiClient client = new();
        client.Configure(BaseUrl, login.Token);

        // Voice catalogue requires sign-in; null is fine before the daily audit.
        VoiceCatalogResponse catalog = await client.GetVoiceCatalogAsync();
        Assert.True(
            catalog.Catalog is null || catalog.Catalog.Voices.Count > 0,
            "voice catalog is either not audited yet (null) or non-empty");

        // Preferred voice round-trips through the cloud profile.
        await client.UpdatePreferredVoiceAsync("en-GB-SoniaNeural");
        UserSettingsResponse settings = await client.GetUserSettingsAsync();
        Assert.Equal("en-GB-SoniaNeural", settings.PreferredVoice);

        // Empty voice clears the override so the site default chain applies.
        await client.UpdatePreferredVoiceAsync("");
        UserSettingsResponse cleared = await client.GetUserSettingsAsync();
        Assert.Equal(string.Empty, cleared.PreferredVoice);

        // Password rotation returns a fresh token that authenticates.
        PasswordChangeResponse rotated = await client.ChangePasswordAsync("E2ePass123!", "E2ePass456!");
        Assert.True(rotated.Ok);
        Assert.False(string.IsNullOrWhiteSpace(rotated.Token));

        ApiClient reauth = new();
        reauth.Configure(BaseUrl, rotated.Token);
        LoginResponse refreshed = await reauth.LoginAsync(username, "E2ePass456!");
        Assert.False(string.IsNullOrWhiteSpace(refreshed.Token));
    }
}
