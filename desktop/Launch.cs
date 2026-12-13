using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;

class Launch {
    [STAThread]
    static void Main() {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        try {
            ProcessStartInfo info = new ProcessStartInfo(Path.Combine(dir, "runtime.exe"), "host.mjs");
            info.UseShellExecute = false;
            info.WorkingDirectory = dir;
            info.CreateNoWindow = true;
            info.EnvironmentVariables.Remove("NODE_OPTIONS");
            info.EnvironmentVariables.Remove("NODE_TLS_REJECT_UNAUTHORIZED");
            using (Process child = Process.Start(info)) {
                if (child.WaitForExit(1400) && child.ExitCode != 0)
                    throw new Exception();
            }
        } catch {
            MessageBox.Show("无法启动放映。请检查安装文件和本机端口 19586。", "云海圣城");
        }
    }
}
