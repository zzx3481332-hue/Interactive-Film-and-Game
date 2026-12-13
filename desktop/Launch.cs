using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
using System.Drawing;
using System.Net;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class FilmWindow : Form {
    const string Home = "http://127.0.0.1:19588/";
    readonly WebView2 screen = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black };
    Rectangle previous;
    FormWindowState state;
    public FilmWindow() {
        Text = "云海圣城";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.Black;
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.FromControl(this).WorkingArea;
        Size = new Size(Math.Min(area.Width, 1280), Math.Min(area.Height, 760));
        Controls.Add(screen);
    }
    public void SetFull(bool full) {
        if (full == (FormBorderStyle == FormBorderStyle.None)) return;
        if (full) {
            var monitor = Screen.FromControl(this).Bounds;
            state = WindowState;
            previous = state == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = monitor;
        } else {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = previous;
            WindowState = state;
        }
    }
    protected override async void OnShown(EventArgs e) {
        base.OnShown(e);
        try {
            string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                          "CloudSanctuaryData", "Player");
            var env = await CoreWebView2Environment.CreateAsync(null,profile);
            await screen.EnsureCoreWebView2Async(env);
            var core = screen.CoreWebView2;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.NavigationStarting += (sender,args) => { args.Cancel = args.Uri != Home; };
            core.NewWindowRequested += (sender,args) => { args.Handled = true; };
            core.WebMessageReceived += (sender,args) => {
                if (args.Source != Home) return;
                var command = args.TryGetWebMessageAsString();
                if (command != "fullscreen" && command != "windowed") return;
                SetFull(command == "fullscreen");
                core.PostWebMessageAsString(command);
            };
            using (var client = new WebClient()) {
                client.Proxy = null;
                await client.DownloadDataTaskAsync(Home + "alive");
                if (client.ResponseHeaders["X-CloudHold"] != "1") throw new Exception();
            }
            core.Navigate(Home);
        } catch {
            if (!IsDisposed) {
                MessageBox.Show("请检查 WebView2 运行时，或在开始菜单中使用「云海圣城（浏览器版）」。", Text);
                Close();
            }
        }
    }
}

class Launch {
    [STAThread]
    static void Main(string[] args) {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        try {
            bool browser = Array.IndexOf(args, "--browser") >= 0;
            if (!browser) {
                try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
                catch (WebView2RuntimeNotFoundException) { browser = true; }
            }
            ProcessStartInfo info = new ProcessStartInfo(Path.Combine(dir, "runtime.exe"),
                browser ? "host.mjs" : "host.mjs --embedded");
            info.UseShellExecute = false;
            info.WorkingDirectory = dir;
            info.CreateNoWindow = true;
            info.EnvironmentVariables.Remove("NODE_OPTIONS");
            info.EnvironmentVariables.Remove("NODE_TLS_REJECT_UNAUTHORIZED");
            using (Process child = Process.Start(info)) {
                if (child.WaitForExit(1400) && child.ExitCode != 0)
                    throw new Exception();
            }
            if (!browser) {
                Application.EnableVisualStyles();
                Application.Run(new FilmWindow());
            }
        } catch {
            MessageBox.Show("无法启动放映。请检查安装文件和本机播放服务。", "云海圣城");
        }
    }
}
