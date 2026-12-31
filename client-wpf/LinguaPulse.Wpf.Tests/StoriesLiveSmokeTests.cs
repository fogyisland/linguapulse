using System.Net;
using System.Net.Sockets;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;
using Xunit;

namespace LinguaPulse.Wpf.Tests;

/// <summary>
/// Live smoke for the Phase 2d story reader stack against a local E2E server
/// (seed_and_start.mjs, port 8792). Every test probes the port first and
/// skips silently when the server is not listening, so a plain offline
/// `dotnet test` stays green. Mirrors the Rust examples/live_smoke.rs 2d
/// section: public catalog shape, level filter, reader payload, and the
/// client-side id guard.
/// </summary>
public sealed class StoriesLiveSmokeTests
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
    public async Task Catalog_Loads_WithFacetsAndLeanRows()
    {
        if (!IsServerUp())
        {
            return; // E2E server not running — skip quietly.
        }

        StoriesResponse catalog = await NewGuestClient().GetStoriesAsync();
        Assert.True(catalog.Total > 0, $"expected stories, got total={catalog.Total}");
        Assert.NotEmpty(catalog.Items);
        Assert.All(catalog.Items, story =>
        {
            Assert.False(string.IsNullOrWhiteSpace(story.Id));
            Assert.False(string.IsNullOrWhiteSpace(story.Title));
            Assert.True(story.SentenceCount > 0, "list rows must carry a page count");
            Assert.True(story.ReadingMinutes >= 1, "reading minutes floors at 1");
            Assert.False(string.IsNullOrWhiteSpace(story.Level));
        });
    }

    [Fact]
    public async Task LevelFilter_NarrowsShelfToThatLevel()
    {
        if (!IsServerUp())
        {
            return;
        }

        StoriesResponse catalog = await NewGuestClient().GetStoriesAsync();
        string level = catalog.Items[0].Level;
        StoriesResponse filtered = await NewGuestClient().GetStoriesAsync(level: level);
        Assert.NotEmpty(filtered.Items);
        Assert.All(filtered.Items, story => Assert.Equal(level, story.Level));
    }

    [Fact]
    public async Task Detail_CarriesPagesInOrder()
    {
        if (!IsServerUp())
        {
            return;
        }

        ApiClient client = NewGuestClient();
        StoriesResponse catalog = await client.GetStoriesAsync();
        StoryListItem first = catalog.Items[0];
        StoryDetail story = await client.GetStoryDetailAsync(first.Id);
        Assert.Equal(first.Id, story.Id);
        Assert.False(string.IsNullOrWhiteSpace(story.Title));
        Assert.Equal(first.SentenceCount, story.Sentences.Count);
        Assert.All(story.Sentences, page => Assert.False(string.IsNullOrWhiteSpace(page.Text)));
    }

    [Fact]
    public async Task Invalid_Id_IsRejectedClientSide()
    {
        if (!IsServerUp())
        {
            return;
        }

        ApiClient client = NewGuestClient();
        await Assert.ThrowsAsync<InvalidOperationException>(() => client.GetStoryDetailAsync("a/b"));
        await Assert.ThrowsAsync<InvalidOperationException>(() => client.GetStoryDetailAsync("bad id"));
        await Assert.ThrowsAsync<InvalidOperationException>(() => client.GetStoryDetailAsync("  "));
    }
}
