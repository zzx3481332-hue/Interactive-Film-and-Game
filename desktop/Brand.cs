using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

// Release artwork is private. Make Windows resources from it at build time.
static class Brand {
    static readonly int[] Sizes = {16, 24, 32, 48, 64, 128, 256};

    static void Main() {
        using (var badge = new Bitmap("production/city-badge.png")) {
            if (badge.Width < 256 || badge.Width != badge.Height || badge.GetPixel(0, 0).A != 0)
                throw new InvalidDataException("Expected a square transparent badge");
            WriteIcon(badge);
        }
        using (var city = new Bitmap("dist/media/cloudview.jpg"))
        using (var logo = new Bitmap("dist/media/city-logo.png"))
        using (var panel = new Bitmap(328, 628, PixelFormat.Format24bppRgb)) {
            using (var g = Graphics.FromImage(panel)) {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                // Center the temple at 51.7% of the panorama, as on the title screen.
                float width = panel.Height * (float)city.Width / city.Height;
                g.DrawImage(city, panel.Width / 2 - width * .517f, 0, width, panel.Height);
                var lower = new Rectangle(0, 90, panel.Width, panel.Height - 90);
                using (var tint = new LinearGradientBrush(lower, Color.Transparent, Color.FromArgb(4, 16, 29), 90f)) {
                    tint.Blend = new Blend { Positions = new[] {0f, .31f, .59f, 1f}, Factors = new[] {0f, .18f, .88f, 1f} };
                    g.FillRectangle(tint, lower);
                }
                g.DrawImage(logo, 8, 361, 312, 104);
            }
            panel.Save("artifacts/wizard.bmp", ImageFormat.Bmp);
        }
    }

    // Standard uncompressed 32-bit ICO: both NSIS and csc can embed these DIBs.
    static void WriteIcon(Bitmap badge) {
        using (var writer = new BinaryWriter(File.Create("artifacts/city.ico"))) {
            writer.Write((ushort)0);
            writer.Write((ushort)1);
            writer.Write((ushort)Sizes.Length);
            int offset = 6 + 16 * Sizes.Length;
            foreach (int n in Sizes) {
                int length = 40 + n * (4 * n + MaskStride(n));
                writer.Write((byte)(n % 256));
                writer.Write((byte)(n % 256));
                writer.Write((ushort)0);
                writer.Write((ushort)1);
                writer.Write((ushort)32);
                writer.Write(length);
                writer.Write(offset);
                offset += length;
            }
            foreach (int n in Sizes) {
                using (var frame = new Bitmap(n, n, PixelFormat.Format32bppArgb)) {
                    using (var g = Graphics.FromImage(frame)) {
                        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                        g.DrawImage(badge, 0, 0, n, n);
                    }
                    if (n == 128) frame.Save("dist/media/city-icon.png", ImageFormat.Png);
                    WriteFrame(writer, frame);
                }
            }
        }
    }

    static int MaskStride(int n) { return ((n + 31) / 32) * 4; }

    static void WriteFrame(BinaryWriter writer, Bitmap frame) {
        int n = frame.Width, stride = MaskStride(n);
        writer.Write(40);
        writer.Write(n);
        writer.Write(n * 2);
        writer.Write((ushort)1);
        writer.Write((ushort)32);
        writer.Write(new byte[24]);
        var mask = new byte[n * stride];
        for (int row = 0; row < n; row++) {
            for (int x = 0; x < n; x++) {
                Color pixel = frame.GetPixel(x, n - 1 - row);
                writer.Write(pixel.ToArgb());
                if (pixel.A == 0) mask[row * stride + x / 8] |= (byte)(128 >> (x % 8));
            }
        }
        writer.Write(mask);
    }
}
