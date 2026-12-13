using System;
using System.Windows.Forms;
using System.Drawing;
using Microsoft.Web.WebView2.Core;

class WindowCheck {
    [STAThread]
    static void Main() {
        Console.WriteLine("Desktop engine: " + CoreWebView2Environment.GetAvailableBrowserVersionString());
        using (var view = new FilmWindow()) {
            Rectangle original = view.Bounds;
            var border = view.FormBorderStyle;
            view.SetFull(true);
            if (view.FormBorderStyle != FormBorderStyle.None ||
                view.Bounds != Screen.FromControl(view).Bounds) throw new Exception("fullscreen");
            view.SetFull(true);
            view.SetFull(false);
            if (view.FormBorderStyle != border || view.Bounds != original) throw new Exception("restore");
            Console.WriteLine("PASS native borderless window and restore");
        }
    }
}
