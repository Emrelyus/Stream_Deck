// Sunucuyu pencere göstermeden başlatır (Windows açılışında kullanılır).
using System;
using System.Diagnostics;
using System.IO;

static class Launcher
{
    static void Main()
    {
        string root = Path.GetDirectoryName(Path.GetDirectoryName(typeof(Launcher).Assembly.Location));
        string node = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe");
        if (!File.Exists(node)) node = "node.exe";
        Process.Start(new ProcessStartInfo(node, "server.js") { WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true });
    }
}
