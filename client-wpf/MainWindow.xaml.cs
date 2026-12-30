using System.Net.Http;
using System.Windows;

namespace LinguaPulse.Wpf;

/// <summary>
/// Phase-0 shell: verifies server connectivity against /api/site-info so the
/// deployment target can be validated before the Phase-1 auth and dictation
/// screens are mounted.
/// </summary>
public partial class MainWindow : Window
{
    private readonly HttpClient httpClient = new() { Timeout = TimeSpan.FromSeconds(10) };

    public MainWindow()
    {
        InitializeComponent();
    }

    private async void OnPingServerClick(object sender, RoutedEventArgs e)
    {
        string serverUrl = ServerUrlBox.Text.Trim().TrimEnd('/');
        if (!Uri.TryCreate(serverUrl, UriKind.Absolute, out Uri? serverUri) ||
            (serverUri.Scheme != "http" && serverUri.Scheme != "https"))
        {
            PingStatusText.Text = "❌ 服务器地址无效：需要 http/https 绝对地址";
            return;
        }

        PingButton.IsEnabled = false;
        PingStatusText.Text = "正在连接 " + serverUri + " …";
        try
        {
            using HttpResponseMessage response =
                await httpClient.GetAsync(new Uri(serverUri + "/api/site-info"));
            string body = await response.Content.ReadAsStringAsync();
            PingStatusText.Text = response.IsSuccessStatusCode
                ? $"✅ 连接成功 HTTP {(int)response.StatusCode}，站点信息 {body.Length} 字节"
                : $"❌ 服务器返回 HTTP {(int)response.StatusCode}：{Truncate(body, 200)}";
        }
        catch (TaskCanceledException)
        {
            PingStatusText.Text = "❌ 连接超时（10 秒），请检查地址与网络";
        }
        catch (HttpRequestException error)
        {
            PingStatusText.Text = "❌ 连接失败：" + error.Message;
        }
        finally
        {
            PingButton.IsEnabled = true;
        }
    }

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength] + "…";
}
