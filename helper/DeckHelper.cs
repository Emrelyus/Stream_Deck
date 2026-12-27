// Windows tarafını yöneten yardımcı program.
// stdin'den satır satır JSON komut okur, stdout'a satır satır JSON durum yazar.
// Windows ile gelen C# 5 derleyicisiyle derlenir (server.js bunu kendisi yapar).
using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Automation;
using System.Windows.Forms;
using Microsoft.Win32;
using Dict = System.Collections.Generic.Dictionary<string, object>;

static class Program
{
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 64 * 1024 * 1024 };
    static StreamWriter output;
    static readonly object outLock = new object();
    static readonly Dictionary<string, string> last = new Dictionary<string, string>();

    // Komut gelince ses/pencere durumunu beklemeden yenilemek için
    static readonly AutoResetEvent wake = new AutoResetEvent(false);

    [MTAThread]
    static void Main()
    {
        try { Native.SetProcessDpiAwarenessContext((IntPtr)(-4)); } catch { Native.SetProcessDPIAware(); }
        output = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true };
        var input = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));

        Start(AudioLoop, ApartmentState.MTA);
        Start(StatsLoop, ApartmentState.MTA);
        Start(MediaLoop, ApartmentState.MTA);
        Start(ChromeLoop, ApartmentState.MTA);
        Start(TopLoop, ApartmentState.MTA);
        Start(Clip.Loop, ApartmentState.STA);
        Start(delegate { Apps.Scan(); }, ApartmentState.STA);

        string line;
        while ((line = input.ReadLine()) != null)
        {
            if (line.Length == 0) continue;
            Dict c = null;
            try
            {
                c = Json.Deserialize<Dict>(line);
                Handle(c);
            }
            catch (Exception ex)
            {
                Emit("error", new Dict { { "cmd", c == null ? "" : Str(c, "c") }, { "message", ex.Message } });
            }
        }
    }

    static void Start(ThreadStart body, ApartmentState apt)
    {
        var t = new Thread(body) { IsBackground = true };
        t.SetApartmentState(apt);
        t.Start();
    }

    public static void Emit(string type, object data)
    {
        string s = Json.Serialize(new Dict { { "t", type }, { "d", data } });
        lock (outLock) output.WriteLine(s);
    }

    static void EmitIfChanged(string type, object data)
    {
        string s = Json.Serialize(data);
        string prev;
        if (last.TryGetValue(type, out prev) && prev == s) return;
        last[type] = s;
        Emit(type, data);
    }

    static string Str(Dict c, string k) { object v; return c.TryGetValue(k, out v) && v != null ? Convert.ToString(v) : ""; }
    static double Num(Dict c, string k) { object v; return c.TryGetValue(k, out v) && v != null ? Convert.ToDouble(v) : 0; }
    static bool Bool(Dict c, string k) { object v; return c.TryGetValue(k, out v) && v is bool && (bool)v; }

    static void Handle(Dict c)
    {
        switch (Str(c, "c"))
        {
            case "volume": Audio.SetVolume((float)(Num(c, "v") / 100.0)); wake.Set(); break;
            case "mute": Audio.SetMute(0, Bool(c, "v")); wake.Set(); break;
            case "mic": Audio.SetMute(1, Bool(c, "v")); wake.Set(); break;
            case "device": Audio.SetDefault(Str(c, "id")); wake.Set(); break;

            case "windows": if (Wins.Count() > 0) Wins.Restore(); else Wins.Minimize(); wake.Set(); break;
            case "chrome": ChromeWindows.Focus((long)Num(c, "id")); wake.Set(); break;
            case "desktop": Input.Combo("win+d"); break;
            case "dark": Theme.Set(!Theme.IsDark()); wake.Set(); break;
            case "screenOff":
                Native.PostMessage((IntPtr)0xFFFF, 0x0112, (IntPtr)0xF170, (IntPtr)2); break;
            case "lock": if (!Native.LockWorkStation()) throw new Exception("Kilitlenemedi"); break;
            case "screenshot": Screenshot(Str(c, "path")); break;
            case "shutdown": Process.Start(new ProcessStartInfo("shutdown.exe", "/s /t 0") { UseShellExecute = false, CreateNoWindow = true }); break;

            case "ramFree": Start(delegate { Memory.Free(); }, ApartmentState.MTA); break;

            case "media":
                var a = Str(c, "a");
                Input.Tap(a == "next" ? (byte)0xB0 : a == "prev" ? (byte)0xB1 : (byte)0xB3, true);
                break;

            case "move": Input.Move((int)Num(c, "x"), (int)Num(c, "y")); break;
            case "wheel": Input.Wheel((int)Num(c, "y"), (int)Num(c, "x")); break;
            case "button": Input.Button(Str(c, "b"), Str(c, "a")); break;
            case "text": Input.Text(Str(c, "v")); break;
            case "keys": Input.Combo(Str(c, "v")); break;

            case "clipSet": Clip.Ask((int)Num(c, "id")); break;
            case "clipClear": Clip.Ask(-1); break;

            case "launch": Apps.Launch(Str(c, "id")); break;
            case "icon":
                string id = Str(c, "id");
                Start(delegate { Emit("icon", new Dict { { "id", id }, { "png", Apps.IconPng("shell:AppsFolder\\" + id, 96) } }); }, ApartmentState.STA);
                break;
            case "scan": Start(delegate { Apps.Scan(); }, ApartmentState.STA); break;
        }
    }

    // ---- Döngüler ----

    static void AudioLoop()
    {
        int n = 0;
        while (true)
        {
            try { EmitIfChanged("audio", Audio.Master()); }
            catch (Exception) { EmitIfChanged("audio", new Dict { { "volume", 0 }, { "muted", true }, { "device", "" }, { "deviceId", "" } }); }
            try { EmitIfChanged("mic", Audio.Mic()); }
            catch (Exception) { EmitIfChanged("mic", new Dict { { "present", false }, { "muted", true }, { "device", "" } }); }
            if (n % 8 == 0)
            {
                try { EmitIfChanged("devices", Audio.Devices()); } catch (Exception) { }
            }
            try { EmitIfChanged("desk", new Dict { { "hidden", Wins.Count() }, { "dark", Theme.IsDark() } }); } catch (Exception) { }
            n++;
            wake.WaitOne(400);
        }
    }

    static void StatsLoop()
    {
        string cpuName = "", gpuName = "";
        try { cpuName = Convert.ToString(Registry.GetValue(@"HKEY_LOCAL_MACHINE\HARDWARE\DESCRIPTION\System\CentralProcessor\0", "ProcessorNameString", "")).Trim(); } catch { }
        try
        {
            // Harici kart varsa onu göster
            ulong best = 0;
            using (var s = new System.Management.ManagementObjectSearcher("SELECT Name, AdapterRAM FROM Win32_VideoController"))
                foreach (System.Management.ManagementObject o in s.Get())
                {
                    ulong ram = o["AdapterRAM"] == null ? 0 : Convert.ToUInt64(o["AdapterRAM"]);
                    if (gpuName == "" || ram > best) { gpuName = Convert.ToString(o["Name"]); best = ram; }
                }
        }
        catch { }
        Emit("system", new Dict { { "host", Environment.MachineName }, { "pictures", Environment.GetFolderPath(Environment.SpecialFolder.MyPictures) }, { "cpu", cpuName }, { "gpu", gpuName } });

        string smi = Path.Combine(Environment.SystemDirectory, "nvidia-smi.exe");
        if (!File.Exists(smi)) smi = null;
        var pdh = new Pdh();
        var net = new NetSpeed(); int diskTurn = 0;
        Thread.Sleep(1000);
        while (true)
        {
            var t = Stopwatch.StartNew();
            var d = new Dict();
            pdh.Collect();
            d["cpu"] = pdh.Cpu();
            d["gpu"] = pdh.Gpu();
            d["temp"] = null;
            if (smi != null)
            {
                try
                {
                    var psi = new ProcessStartInfo(smi, "--query-gpu=utilization.gpu,temperature.gpu --format=csv,noheader,nounits")
                    { UseShellExecute = false, RedirectStandardOutput = true, CreateNoWindow = true };
                    using (var p = Process.Start(psi))
                    {
                        string o = p.StandardOutput.ReadToEnd();
                        p.WaitForExit(2000);
                        var parts = o.Split('\n')[0].Split(',');
                        d["gpu"] = double.Parse(parts[0].Trim(), System.Globalization.CultureInfo.InvariantCulture);
                        d["temp"] = double.Parse(parts[1].Trim(), System.Globalization.CultureInfo.InvariantCulture);
                    }
                }
                catch (Exception) { }
            }
            var m = new Native.MEMORYSTATUSEX();
            m.dwLength = (uint)Marshal.SizeOf(typeof(Native.MEMORYSTATUSEX));
            if (Native.GlobalMemoryStatusEx(ref m))
            {
                d["ramUsed"] = Math.Round((m.ullTotalPhys - m.ullAvailPhys) / 1073741824.0, 1);
                d["ramTotal"] = Math.Round(m.ullTotalPhys / 1073741824.0, 1);
                d["ram"] = m.dwMemoryLoad;
            }
            try { net.Read(d); } catch (Exception) { }
            if (diskTurn++ % 30 == 0) try { EmitIfChanged("disks", Disks()); } catch (Exception) { }
            try { d["peak"] = Math.Round(Audio.Peak(), 4); } catch (Exception) { d["peak"] = 0; }
            Emit("stats", d);
            Thread.Sleep(Math.Max(100, 1000 - (int)t.ElapsedMilliseconds));
        }
    }

    static List<Dict> Disks()
    {
        var list = new List<Dict>();
        foreach (var x in DriveInfo.GetDrives())
            if (x.DriveType == DriveType.Fixed && x.IsReady)
                list.Add(new Dict { { "name", x.Name.TrimEnd('\\') }, { "free", Math.Round(x.AvailableFreeSpace / 1073741824.0) }, { "total", Math.Round(x.TotalSize / 1073741824.0) } });
        return list;
    }

    static void TopLoop()
    {
        var top = new TopApps();
        while (true)
        {
            try { var d = top.Read(); if (d != null) Emit("top", d); } catch (Exception) { }
            Thread.Sleep(3000);
        }
    }

    static void ChromeLoop()
    {
        while (true)
        {
            try { EmitIfChanged("chrome", ChromeWindows.List()); } catch (Exception) { }
            Thread.Sleep(1500);
        }
    }

    static void MediaLoop()
    {
        try { MediaInner(); }
        catch (Exception ex) { Emit("log", "Medya bilgisi okunamıyor: " + ex.Message); }
    }

    static void MediaInner()
    {
        var mgr = MediaInfo.GetManager();
        while (true)
        {
            try { EmitIfChanged("media", MediaInfo.Read(mgr)); } catch (Exception) { }
            Thread.Sleep(1000);
        }
    }

    static void Screenshot(string path)
    {
        var r = SystemInformation.VirtualScreen;
        Exception err = null;
        var t = new Thread(delegate()
        {
            try
            {
                using (var b = new Bitmap(r.Width, r.Height, PixelFormat.Format24bppRgb))
                {
                    using (var g = Graphics.FromImage(b)) g.CopyFromScreen(r.Location, Point.Empty, r.Size);
                    Directory.CreateDirectory(Path.GetDirectoryName(path));
                    b.Save(path, ImageFormat.Png);
                    try { Clipboard.SetImage(b); } catch (Exception) { }
                }
            }
            catch (Exception ex) { err = ex; }
        });
        t.SetApartmentState(ApartmentState.STA);
        t.Start();
        t.Join();
        if (err != null) throw err;
        Emit("screenshot", new Dict { { "path", path } });
    }
}

// ---------------------------------------------------------------- Medya (WinRT)

static class MediaInfo
{
    static T Wait<T>(global::Windows.Foundation.IAsyncOperation<T> op)
    {
        for (int i = 0; i < 500 && op.Status == global::Windows.Foundation.AsyncStatus.Started; i++) Thread.Sleep(10);
        return op.GetResults();
    }

    public static global::Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager GetManager()
    {
        return Wait(global::Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync());
    }

    public static Dict Read(global::Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager mgr)
    {
        var s = mgr.GetCurrentSession();
        if (s == null) return new Dict { { "title", "" }, { "artist", "" }, { "playing", false } };
        var p = Wait(s.TryGetMediaPropertiesAsync());
        var st = s.GetPlaybackInfo().PlaybackStatus;
        return new Dict {
            { "title", p.Title ?? "" }, { "artist", p.Artist ?? "" },
            { "playing", st == global::Windows.Media.Control.GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing } };
    }
}

// ---------------------------------------------------------------- Ses

static class Audio
{
    static IMMDeviceEnumerator Enumerator() { return (IMMDeviceEnumerator)new MMDeviceEnumeratorCom(); }

    static IMMDevice Default(int flow)
    {
        var e = Enumerator();
        IMMDevice d;
        int hr = e.GetDefaultAudioEndpoint(flow, 1, out d);
        Marshal.ReleaseComObject(e);
        Marshal.ThrowExceptionForHR(hr);
        return d;
    }

    static T Activate<T>(IMMDevice d)
    {
        Guid iid = typeof(T).GUID;
        object o;
        Marshal.ThrowExceptionForHR(d.Activate(ref iid, 23, IntPtr.Zero, out o));
        return (T)o;
    }

    static string Name(IMMDevice d)
    {
        IPropertyStore ps;
        if (d.OpenPropertyStore(0, out ps) != 0) return "";
        var key = new PROPERTYKEY { fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), pid = 14 };
        PROPVARIANT v;
        string s = "";
        if (ps.GetValue(ref key, out v) == 0)
        {
            if (v.vt == 31) s = Marshal.PtrToStringUni(v.p);
            Native.PropVariantClear(ref v);
        }
        Marshal.ReleaseComObject(ps);
        return s;
    }

    public static Dict Master()
    {
        var d = Default(0);
        var v = Activate<IAudioEndpointVolume>(d);
        float f; bool m; string id;
        v.GetMasterVolumeLevelScalar(out f);
        v.GetMute(out m);
        d.GetId(out id);
        var r = new Dict { { "volume", (int)Math.Round(f * 100) }, { "muted", m }, { "device", Name(d) }, { "deviceId", id } };
        Marshal.ReleaseComObject(v); Marshal.ReleaseComObject(d);
        return r;
    }

    public static Dict Mic()
    {
        var d = Default(1);
        var v = Activate<IAudioEndpointVolume>(d);
        bool m;
        v.GetMute(out m);
        var r = new Dict { { "present", true }, { "muted", m }, { "device", Name(d) } };
        Marshal.ReleaseComObject(v); Marshal.ReleaseComObject(d);
        return r;
    }

    public static double Peak()
    {
        var d = Default(0);
        var m = Activate<IAudioMeterInformation>(d);
        float f;
        m.GetPeakValue(out f);
        Marshal.ReleaseComObject(m); Marshal.ReleaseComObject(d);
        return f;
    }

    public static void SetVolume(float f)
    {
        var d = Default(0);
        var v = Activate<IAudioEndpointVolume>(d);
        Guid g = Guid.Empty;
        Marshal.ThrowExceptionForHR(v.SetMasterVolumeLevelScalar(Clamp(f), ref g));
        Marshal.ReleaseComObject(v); Marshal.ReleaseComObject(d);
    }

    public static void SetMute(int flow, bool mute)
    {
        var d = Default(flow);
        var v = Activate<IAudioEndpointVolume>(d);
        Guid g = Guid.Empty;
        Marshal.ThrowExceptionForHR(v.SetMute(mute, ref g));
        Marshal.ReleaseComObject(v); Marshal.ReleaseComObject(d);
    }

    static float Clamp(float f) { return f < 0 ? 0 : f > 1 ? 1 : f; }

    public static List<Dict> Devices()
    {
        var list = new List<Dict>();
        var e = Enumerator();
        IMMDeviceCollection c;
        Marshal.ThrowExceptionForHR(e.EnumAudioEndpoints(0, 1, out c));
        uint n;
        c.GetCount(out n);
        for (uint i = 0; i < n; i++)
        {
            IMMDevice d; string id;
            if (c.Item(i, out d) != 0) continue;
            d.GetId(out id);
            list.Add(new Dict { { "id", id }, { "name", Name(d) } });
            Marshal.ReleaseComObject(d);
        }
        Marshal.ReleaseComObject(c); Marshal.ReleaseComObject(e);
        return list;
    }

    public static void SetDefault(string id)
    {
        var p = (IPolicyConfig)new PolicyConfigCom();
        for (int role = 0; role < 3; role++) Marshal.ThrowExceptionForHR(p.SetDefaultEndpoint(id, role));
        Marshal.ReleaseComObject(p);
    }
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom { }
[ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")] class PolicyConfigCom { }

[StructLayout(LayoutKind.Sequential)] struct PROPERTYKEY { public Guid fmtid; public uint pid; }
[StructLayout(LayoutKind.Sequential)] struct PROPVARIANT { public ushort vt, r1, r2, r3; public IntPtr p, p2; }

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator
{
    [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out IMMDeviceCollection c);
    [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d);
}

[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection
{
    [PreserveSig] int GetCount(out uint n);
    [PreserveSig] int Item(uint i, out IMMDevice d);
}

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice
{
    [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
    [PreserveSig] int OpenPropertyStore(int access, out IPropertyStore ps);
    [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
}

[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyStore
{
    [PreserveSig] int GetCount(out uint n);
    [PreserveSig] int GetAt(uint i, out PROPERTYKEY k);
    [PreserveSig] int GetValue(ref PROPERTYKEY k, out PROPVARIANT v);
}

[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume
{
    [PreserveSig] int RegisterControlChangeNotify(IntPtr p);
    [PreserveSig] int UnregisterControlChangeNotify(IntPtr p);
    [PreserveSig] int GetChannelCount(out uint n);
    [PreserveSig] int SetMasterVolumeLevel(float db, ref Guid ctx);
    [PreserveSig] int SetMasterVolumeLevelScalar(float f, ref Guid ctx);
    [PreserveSig] int GetMasterVolumeLevel(out float db);
    [PreserveSig] int GetMasterVolumeLevelScalar(out float f);
    [PreserveSig] int SetChannelVolumeLevel(uint ch, float db, ref Guid ctx);
    [PreserveSig] int SetChannelVolumeLevelScalar(uint ch, float f, ref Guid ctx);
    [PreserveSig] int GetChannelVolumeLevel(uint ch, out float db);
    [PreserveSig] int GetChannelVolumeLevelScalar(uint ch, out float f);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid ctx);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
}

[ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioMeterInformation { [PreserveSig] int GetPeakValue(out float f); }

// Belgelenmemiş ama Windows 7'den beri değişmeyen arayüz; varsayılan hoparlörü değiştirir.
[ComImport, Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPolicyConfig
{
    [PreserveSig] int R1(); [PreserveSig] int R2(); [PreserveSig] int R3(); [PreserveSig] int R4(); [PreserveSig] int R5();
    [PreserveSig] int R6(); [PreserveSig] int R7(); [PreserveSig] int R8(); [PreserveSig] int R9(); [PreserveSig] int R10();
    [PreserveSig] int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string id, int role);
}

// ---------------------------------------------------------------- Sayaçlar

class Pdh
{
    [DllImport("pdh.dll", CharSet = CharSet.Unicode)] static extern int PdhOpenQueryW(string src, IntPtr u, out IntPtr q);
    [DllImport("pdh.dll", CharSet = CharSet.Unicode)] static extern int PdhAddEnglishCounterW(IntPtr q, string path, IntPtr u, out IntPtr c);
    [DllImport("pdh.dll")] static extern int PdhCollectQueryData(IntPtr q);
    [DllImport("pdh.dll")] static extern int PdhGetFormattedCounterValue(IntPtr c, uint fmt, IntPtr type, out VALUE v);
    [DllImport("pdh.dll", CharSet = CharSet.Unicode)] static extern int PdhGetFormattedCounterArrayW(IntPtr c, uint fmt, ref int size, out int count, IntPtr buf);
    [StructLayout(LayoutKind.Sequential)] struct VALUE { public uint status; public double v; }
    [StructLayout(LayoutKind.Sequential)] struct ITEM { public IntPtr name; public VALUE val; }

    IntPtr q, cpu, gpu;

    public Pdh()
    {
        PdhOpenQueryW(null, IntPtr.Zero, out q);
        PdhAddEnglishCounterW(q, @"\Processor Information(_Total)\% Processor Utility", IntPtr.Zero, out cpu);
        PdhAddEnglishCounterW(q, @"\GPU Engine(*)\Utilization Percentage", IntPtr.Zero, out gpu);
        PdhCollectQueryData(q);
    }

    public void Collect() { PdhCollectQueryData(q); }

    public double Cpu()
    {
        VALUE v;
        if (cpu == IntPtr.Zero || PdhGetFormattedCounterValue(cpu, 0x200, IntPtr.Zero, out v) != 0) return 0;
        return Math.Round(Math.Max(0, Math.Min(100, v.v)));
    }

    // Görev Yöneticisi gibi: motor başına topla, en yoğun motoru al
    public double Gpu()
    {
        if (gpu == IntPtr.Zero) return 0;
        int size = 0, n;
        PdhGetFormattedCounterArrayW(gpu, 0x200, ref size, out n, IntPtr.Zero);
        if (size == 0) return 0;
        IntPtr buf = Marshal.AllocHGlobal(size);
        try
        {
            if (PdhGetFormattedCounterArrayW(gpu, 0x200, ref size, out n, buf) != 0) return 0;
            var sum = new Dictionary<string, double>();
            int step = Marshal.SizeOf(typeof(ITEM));
            for (int i = 0; i < n; i++)
            {
                var it = (ITEM)Marshal.PtrToStructure(new IntPtr(buf.ToInt64() + i * step), typeof(ITEM));
                if (it.val.status > 1) continue;
                string s = Marshal.PtrToStringUni(it.name);
                int k = s.IndexOf("_luid_");
                if (k >= 0) s = s.Substring(k);
                double x;
                sum.TryGetValue(s, out x);
                sum[s] = x + it.val.v;
            }
            double max = 0;
            foreach (double x in sum.Values) if (x > max) max = x;
            return Math.Round(Math.Min(100, max));
        }
        finally { Marshal.FreeHGlobal(buf); }
    }
}

// İşlemciyi ve belleği en çok kullanan 3 uygulama. Aynı uygulamanın süreçleri (ör. Chrome) birlikte sayılır.
// İnternete çıkan bağdaştırıcıların saniyedeki indirme/yükleme hızı
class NetSpeed
{
    readonly Dictionary<string, long[]> before = new Dictionary<string, long[]>();
    readonly List<System.Net.NetworkInformation.NetworkInterface> cards = new List<System.Net.NetworkInformation.NetworkInterface>();
    readonly Stopwatch clock = Stopwatch.StartNew();
    int turn;

    public void Read(Dict d)
    {
        if (turn++ % 15 == 0)
        {
            cards.Clear();
            foreach (var n in System.Net.NetworkInformation.NetworkInterface.GetAllNetworkInterfaces())
                if (n.OperationalStatus == System.Net.NetworkInformation.OperationalStatus.Up
                    && n.NetworkInterfaceType != System.Net.NetworkInformation.NetworkInterfaceType.Loopback
                    && n.GetIPProperties().GatewayAddresses.Count > 0) cards.Add(n);
        }
        double span = clock.Elapsed.TotalSeconds, down = 0, up = 0;
        clock.Restart();
        foreach (var n in cards)
        {
            var s = n.GetIPStatistics();
            long[] old;
            if (before.TryGetValue(n.Id, out old)) { down += Math.Max(0, s.BytesReceived - old[0]); up += Math.Max(0, s.BytesSent - old[1]); }
            before[n.Id] = new[] { s.BytesReceived, s.BytesSent };
        }
        d["down"] = Math.Round(down / span); d["up"] = Math.Round(up / span);
    }
}

class TopApps
{
    [DllImport("ntdll.dll")] static extern int NtQuerySystemInformation(int cls, IntPtr buf, int size, out int need);

    class App { public string Exe; public int Pid; public long Cpu, Ram, PidRam; }

    Dictionary<long, long> before;      // süreç -> harcadığı işlemci süresi
    long beforeTime;
    int size = 1 << 20;
    readonly Dictionary<string, string> names = new Dictionary<string, string> {
        { "svchost.exe", "Windows hizmetleri" }, { "system", "Sistem" }, { "memory compression", "Bellek sıkıştırma" },
        { "dwm.exe", "Masaüstü yöneticisi" }, { "msmpeng.exe", "Defender" }, { "explorer.exe", "Windows Gezgini" }, { "deckhelper.exe", "Tablet Deck" } };

    public Dict Read()
    {
        IntPtr buf = IntPtr.Zero;
        try
        {
            int need = 0, hr;
            while (true)
            {
                buf = Marshal.AllocHGlobal(size);
                hr = NtQuerySystemInformation(5, buf, size, out need);
                if (hr != unchecked((int)0xC0000004)) break;
                Marshal.FreeHGlobal(buf); buf = IntPtr.Zero;
                size = need + (1 << 18);
            }
            if (hr != 0) return null;

            long now = Stopwatch.GetTimestamp();
            var times = new Dictionary<long, long>();
            var apps = new Dictionary<string, App>();
            // SYSTEM_PROCESS_INFORMATION, 64 bit yerleşim
            for (IntPtr p = buf; ; )
            {
                long pid = Marshal.ReadInt64(p, 80);
                if (pid != 0)
                {
                    long ram = Marshal.ReadInt64(p, 8), created = Marshal.ReadInt64(p, 32);
                    long cpu = Marshal.ReadInt64(p, 40) + Marshal.ReadInt64(p, 48);
                    int len = (ushort)Marshal.ReadInt16(p, 56) / 2;
                    IntPtr sp = Marshal.ReadIntPtr(p, 64);
                    string exe = sp == IntPtr.Zero ? "System" : Marshal.PtrToStringUni(sp, len);
                    long key = created ^ (pid << 40);      // pid yeniden kullanılırsa karışmasın
                    times[key] = cpu;
                    App a;
                    string id = exe.ToLowerInvariant();
                    if (!apps.TryGetValue(id, out a)) apps[id] = a = new App { Exe = exe, Pid = (int)pid };
                    long old = 0;
                    if (before != null) { before.TryGetValue(key, out old); a.Cpu += Math.Max(0, cpu - old); }
                    a.Ram += ram;
                    if (ram > a.PidRam) { a.PidRam = ram; a.Pid = (int)pid; }
                }
                int next = Marshal.ReadInt32(p);
                if (next == 0) break;
                p = new IntPtr(p.ToInt64() + next);
            }

            bool first = before == null;
            double span = (now - beforeTime) * 1e7 / Stopwatch.Frequency * Environment.ProcessorCount;
            before = times; beforeTime = now;
            if (first) return null;

            var list = new List<App>(apps.Values);
            var cpuTop = new List<Dict>();
            list.Sort(delegate(App a, App b) { return b.Cpu.CompareTo(a.Cpu); });
            for (int i = 0; i < 10 && i < list.Count; i++)
                cpuTop.Add(new Dict { { "name", Name(list[i]) }, { "v", Math.Round(Math.Min(100, list[i].Cpu * 100.0 / span), 1) } });
            var ramTop = new List<Dict>();
            list.Sort(delegate(App a, App b) { return b.Ram.CompareTo(a.Ram); });
            for (int i = 0; i < 10 && i < list.Count; i++)
                ramTop.Add(new Dict { { "name", Name(list[i]) }, { "v", Math.Round(list[i].Ram / 1048576.0) } });
            return new Dict { { "cpu", cpuTop }, { "ram", ramTop } };
        }
        finally { if (buf != IntPtr.Zero) Marshal.FreeHGlobal(buf); }
    }

    string Name(App a)
    {
        string id = a.Exe.ToLowerInvariant(), n;
        if (names.TryGetValue(id, out n)) return n;
        try { n = FileVersionInfo.GetVersionInfo(Native.ProcessPath((uint)a.Pid)).FileDescription; } catch (Exception) { }
        if (string.IsNullOrWhiteSpace(n)) n = Path.GetFileNameWithoutExtension(a.Exe);
        n = n.Trim();
        foreach (string maker in new[] { "Google ", "Microsoft " }) if (n.StartsWith(maker)) n = n.Substring(maker.Length);
        return names[id] = n;
    }
}

// ---------------------------------------------------------------- Pencereler ve tema

// Arka plandaki programların o an kullanmadığı belleği Windows'a geri verdirir. Program kapatmaz, veri silmez.
static class Memory
{
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll")] static extern bool K32EmptyWorkingSet(IntPtr h);
    static int busy;

    static long Available()
    {
        var m = new Native.MEMORYSTATUSEX { dwLength = (uint)Marshal.SizeOf(typeof(Native.MEMORYSTATUSEX)) };
        return Native.GlobalMemoryStatusEx(ref m) ? (long)m.ullAvailPhys : 0;
    }

    public static void Free()
    {
        if (Interlocked.Exchange(ref busy, 1) == 1) return;
        try
        {
            uint front; Native.GetWindowThreadProcessId(Native.GetForegroundWindow(), out front);
            string frontName = ""; int session;
            using (var me = Process.GetCurrentProcess()) session = me.SessionId;
            try { using (var f = Process.GetProcessById((int)front)) frontName = f.ProcessName; } catch { }
            long before = Available();
            foreach (var p in Process.GetProcesses())
                using (p)
                {
                    try { if (p.SessionId != session || p.ProcessName == frontName) continue; } catch { continue; }      // öndeki program yavaşlamasın
                    IntPtr h = OpenProcess(0x1100, false, (uint)p.Id);
                    if (h == IntPtr.Zero) continue;
                    K32EmptyWorkingSet(h); CloseHandle(h);
                }
            Thread.Sleep(1500);
            Program.Emit("ramFreed", Math.Max(0, (Available() - before) / 1048576));
        }
        finally { busy = 0; }
    }
}

static class Wins
{
    static List<IntPtr> hidden = new List<IntPtr>();
    static readonly object gate = new object();

    public static int Count()
    {
        lock (gate)
        {
            hidden.RemoveAll(delegate(IntPtr h) { return !Native.IsWindow(h) || !Native.IsIconic(h); });
            return hidden.Count;
        }
    }

    public static void Minimize()
    {
        var list = new List<IntPtr>();
        Native.EnumWindows(delegate(IntPtr h, IntPtr l)
        {
            if (!Native.IsWindowVisible(h) || Native.IsIconic(h) || Native.GetWindowTextLength(h) == 0) return true;
            long ex = Native.GetWindowLongPtr(h, -20).ToInt64(), st = Native.GetWindowLongPtr(h, -16).ToInt64();
            if ((ex & 0x80) != 0 || (st & 0x20000) == 0) return true;      // araç penceresi ya da küçültülemez
            int cloaked;
            if (Native.DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
            var cls = new StringBuilder(64);
            Native.GetClassName(h, cls, 64);
            if (cls.ToString() == "Progman") return true;
            list.Add(h);
            return true;
        }, IntPtr.Zero);
        foreach (var h in list) Native.ShowWindowAsync(h, 6);
        Thread.Sleep(350);
        lock (gate) hidden = list;
    }

    public static void Restore()
    {
        List<IntPtr> list;
        lock (gate) { list = hidden; hidden = new List<IntPtr>(); }
        for (int i = list.Count - 1; i >= 0; i--) { Native.ShowWindowAsync(list[i], 9); Thread.Sleep(15); }
    }
}

// Chrome pencereleri ve sekme sayıları. Sekmeler erişilebilirlik (UI Automation) ağacından sayılır, eklenti gerekmez.
static class ChromeWindows
{
    class Entry { public AutomationElement Strip; public int Tabs = -1; public DateTime Retry; }
    static readonly Dictionary<IntPtr, Entry> known = new Dictionary<IntPtr, Entry>();
    static readonly Condition isTab = new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.TabItem);

    static List<IntPtr> Handles()
    {
        var list = new List<IntPtr>();
        Native.EnumWindows(delegate(IntPtr h, IntPtr l)
        {
            if (!Native.IsWindowVisible(h) || Native.GetWindowTextLength(h) == 0) return true;
            var cls = new StringBuilder(64);
            Native.GetClassName(h, cls, 64);
            if (cls.ToString() != "Chrome_WidgetWin_1") return true;      // Electron uygulamaları da bu sınıfı kullanır
            uint pid;
            Native.GetWindowThreadProcessId(h, out pid);
            if (Path.GetFileName(Native.ProcessPath(pid)).ToLowerInvariant() == "chrome.exe") list.Add(h);
            return true;
        }, IntPtr.Zero);
        list.Sort(delegate(IntPtr a, IntPtr b) { return a.ToInt64().CompareTo(b.ToInt64()); });      // satırlar yer değiştirmesin
        return list;
    }

    static AutomationElement FindStrip(AutomationElement e, int depth)
    {
        var w = TreeWalker.RawViewWalker;
        for (var c = w.GetFirstChild(e); c != null; c = w.GetNextSibling(c))
        {
            var type = c.Current.ControlType;
            if (type == ControlType.Document) continue;                   // web sayfasının içine girme
            if (type == ControlType.Tab) return c;
            var r = depth < 14 ? FindStrip(c, depth + 1) : null;
            if (r != null) return r;
        }
        return null;
    }

    static int Count(IntPtr h, Entry e)
    {
        try
        {
            if (e.Strip != null)
            {
                int n = e.Strip.FindAll(TreeScope.Descendants, isTab).Count;
                if (n > 0) return e.Tabs = n;
                e.Strip = null;
            }
        }
        catch (Exception) { e.Strip = null; }
        if (DateTime.UtcNow < e.Retry) return e.Tabs;
        e.Retry = DateTime.UtcNow.AddSeconds(5);
        try
        {
            e.Strip = FindStrip(AutomationElement.FromHandle(h), 0);
            if (e.Strip != null) { int n = e.Strip.FindAll(TreeScope.Descendants, isTab).Count; if (n > 0) e.Tabs = n; }
        }
        catch (Exception) { }
        return e.Tabs;                                                    // okunamazsa son bilinen sayı
    }

    public static List<Dict> List()
    {
        var hs = Handles();
        foreach (var old in new List<IntPtr>(known.Keys)) if (!hs.Contains(old)) known.Remove(old);
        var front = Native.GetForegroundWindow();
        var list = new List<Dict>();
        foreach (var h in hs)
        {
            Entry e;
            if (!known.TryGetValue(h, out e)) known[h] = e = new Entry();
            var t = new StringBuilder(300);
            Native.GetWindowText(h, t, 300);
            list.Add(new Dict { { "id", h.ToInt64() }, { "title", t.ToString() }, { "tabs", Count(h, e) }, { "front", h == front }, { "min", Native.IsIconic(h) } });
        }
        return list;
    }

    public static void Focus(long id)
    {
        var h = new IntPtr(id);
        if (!Handles().Contains(h)) throw new Exception("Chrome penceresi kapanmış");
        if (Native.IsIconic(h)) Native.ShowWindowAsync(h, 9);
        // Windows arka plandaki programın pencere öne getirmesini engeller; boş bir fare girdisi bu izni verir
        for (int i = 0; i < 5 && Native.GetForegroundWindow() != h; i++)
        {
            Input.Nudge();
            Native.SetForegroundWindow(h);
            Thread.Sleep(60);
        }
    }
}

static class Theme
{
    const string Key = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    public static bool IsDark()
    {
        using (var k = Registry.CurrentUser.OpenSubKey(Key))
            return k != null && Convert.ToInt32(k.GetValue("AppsUseLightTheme", 1)) == 0;
    }

    public static void Set(bool dark)
    {
        using (var k = Registry.CurrentUser.CreateSubKey(Key))
        {
            k.SetValue("AppsUseLightTheme", dark ? 0 : 1, RegistryValueKind.DWord);
            k.SetValue("SystemUsesLightTheme", dark ? 0 : 1, RegistryValueKind.DWord);
        }
        IntPtr r;
        Native.SendMessageTimeout((IntPtr)0xFFFF, 0x001A, IntPtr.Zero, "ImmersiveColorSet", 2, 300, out r);
    }
}

// ---------------------------------------------------------------- Pano

// Son kopyalanan metinler. Yalnızca bellekte durur, diske yazılmaz; parola yöneticilerinin gizli işaretledikleri alınmaz.
static class Clip
{
    class Item { public int Id; public string Text; }
    static readonly List<Item> items = new List<Item>();
    static int nextId = 1, current, asked;      // asked: tabletten istenen öğe, -1: geçmişi temizle
    static readonly AutoResetEvent signal = new AutoResetEvent(false);

    public static void Ask(int id) { asked = id; signal.Set(); }

    public static void Loop()
    {
        uint seen = 0;
        while (true)
        {
            try
            {
                int a = Interlocked.Exchange(ref asked, 0);
                if (a == -1) { items.Clear(); current = 0; Send(""); }
                else if (a > 0)
                {
                    var it = items.Find(delegate(Item x) { return x.Id == a; });
                    if (it != null)
                    {
                        Clipboard.SetDataObject(it.Text, true, 10, 50);
                        seen = Native.GetClipboardSequenceNumber();
                        current = a;
                        Send("");
                    }
                }
                uint n = Native.GetClipboardSequenceNumber();
                if (n != seen) { Read(); seen = n; }      // okuma hata verirse (pano meşgul) sonraki turda yeniden denenir
            }
            catch (Exception) { }
            signal.WaitOne(500);
        }
    }

    static bool Secret(IDataObject d)
    {
        if (d.GetDataPresent("ExcludeClipboardContentFromMonitorProcessing") || d.GetDataPresent("Clipboard Viewer Ignore")) return true;
        var m = d.GetDataPresent("CanIncludeInClipboardHistory") ? d.GetData("CanIncludeInClipboardHistory") as MemoryStream : null;
        return m != null && m.Length >= 4 && BitConverter.ToInt32(m.ToArray(), 0) == 0;
    }

    static void Read()
    {
        var d = Clipboard.GetDataObject();
        current = 0;
        if (d == null) { Send(""); return; }
        if (Secret(d)) { Send("Gizli içerik"); return; }
        if (d.GetDataPresent(DataFormats.UnicodeText))
        {
            string s = d.GetData(DataFormats.UnicodeText) as string;
            if (string.IsNullOrWhiteSpace(s)) { Send(""); return; }
            if (s.Length > 1000000) { Send("Çok uzun metin"); return; }
            items.RemoveAll(delegate(Item x) { return x.Text == s; });
            items.Insert(0, new Item { Id = nextId, Text = s });
            current = nextId++;
            if (items.Count > 12) items.RemoveAt(12);
            Send("");
        }
        else if (d.GetDataPresent(DataFormats.FileDrop)) { var f = d.GetData(DataFormats.FileDrop) as string[]; Send(f == null ? "Dosya" : f.Length + " dosya"); }
        else if (d.GetDataPresent(DataFormats.Bitmap)) Send("Görsel");
        else Send("");
    }

    static void Send(string other)
    {
        var l = new List<Dict>();
        foreach (var i in items)
        {
            string t = i.Text.Trim();
            l.Add(new Dict { { "id", i.Id }, { "text", t.Length > 160 ? t.Substring(0, 160) + "…" : t } });
        }
        Program.Emit("clip", new Dict { { "items", l }, { "current", current }, { "other", other } });
    }
}

// ---------------------------------------------------------------- Uygulamalar

static class Apps
{
    static readonly HashSet<string> known = new HashSet<string>();

    public static void Scan()
    {
        var list = new List<Dict>();
        try
        {
            dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
            foreach (dynamic it in shell.NameSpace("shell:AppsFolder").Items())
            {
                string name = it.Name, id = it.Path;
                if (id.StartsWith("http", StringComparison.OrdinalIgnoreCase)) continue;
                list.Add(new Dict { { "id", id }, { "name", name } });
                lock (known) known.Add(id);
            }
        }
        catch (Exception ex) { Program.Emit("log", "Uygulama listesi okunamadı: " + ex.Message); }
        Program.Emit("apps", list);
    }

    public static void Launch(string id)
    {
        // Yalnızca Başlat menüsünde görünen uygulamalar açılabilir
        lock (known) if (!known.Contains(id)) throw new Exception("Uygulama bulunamadı");
        Process.Start(new ProcessStartInfo("explorer.exe", "\"shell:AppsFolder\\" + id + "\"") { UseShellExecute = false });
    }

    [ComImport, Guid("BCC18B79-BA16-442F-80C4-8A59C30C463B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellItemImageFactory { [PreserveSig] int GetImage(Native.SIZE size, int flags, out IntPtr hbm); }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    static extern int SHCreateItemFromParsingName(string path, IntPtr bc, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IShellItemImageFactory o);

    public static string IconPng(string path, int size)
    {
        IntPtr hbm = IntPtr.Zero;
        try
        {
            Guid iid = typeof(IShellItemImageFactory).GUID;
            IShellItemImageFactory f;
            if (SHCreateItemFromParsingName(path, IntPtr.Zero, ref iid, out f) != 0) return "";
            int hr = f.GetImage(new Native.SIZE { cx = size, cy = size }, 0x4, out hbm);
            Marshal.ReleaseComObject(f);
            if (hr != 0) return "";

            var bi = new Native.BITMAPINFOHEADER();
            bi.biSize = 40;
            IntPtr dc = Native.GetDC(IntPtr.Zero);
            try
            {
                Native.GetDIBits(dc, hbm, 0, 0, IntPtr.Zero, ref bi, 0);
                int w = bi.biWidth, h = Math.Abs(bi.biHeight);
                bi = new Native.BITMAPINFOHEADER { biSize = 40, biWidth = w, biHeight = -h, biPlanes = 1, biBitCount = 32 };
                using (var b = new Bitmap(w, h, PixelFormat.Format32bppPArgb))
                {
                    var data = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppPArgb);
                    Native.GetDIBits(dc, hbm, 0, (uint)h, data.Scan0, ref bi, 0);
                    b.UnlockBits(data);
                    using (var ms = new MemoryStream()) { b.Save(ms, ImageFormat.Png); return Convert.ToBase64String(ms.ToArray()); }
                }
            }
            finally { Native.ReleaseDC(IntPtr.Zero, dc); }
        }
        catch (Exception) { return ""; }
        finally { if (hbm != IntPtr.Zero) Native.DeleteObject(hbm); }
    }
}

// ---------------------------------------------------------------- Fare ve klavye

static class Input
{
    [StructLayout(LayoutKind.Sequential)] struct MOUSE { public int dx, dy; public int data; public uint flags, time; public IntPtr extra; }
    [StructLayout(LayoutKind.Sequential)] struct KEY { public ushort vk, scan; public uint flags, time; public IntPtr extra; }
    [StructLayout(LayoutKind.Explicit)] struct UNION { [FieldOffset(0)] public MOUSE m; [FieldOffset(0)] public KEY k; }
    [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public UNION u; }
    [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] i, int size);

    static void Send(List<INPUT> l) { if (l.Count > 0) SendInput((uint)l.Count, l.ToArray(), Marshal.SizeOf(typeof(INPUT))); }

    static INPUT Mouse(uint flags, int dx, int dy, int data)
    {
        var i = new INPUT { type = 0 };
        i.u.m = new MOUSE { dx = dx, dy = dy, data = data, flags = flags };
        return i;
    }

    static INPUT Key(ushort vk, ushort scan, uint flags)
    {
        var i = new INPUT { type = 1 };
        i.u.k = new KEY { vk = vk, scan = scan, flags = flags };
        return i;
    }

    public static void Nudge() { Send(new List<INPUT> { Mouse(0, 0, 0, 0) }); }

    public static void Move(int x, int y) { Send(new List<INPUT> { Mouse(1, x, y, 0) }); }

    public static void Wheel(int y, int x)
    {
        var l = new List<INPUT>();
        if (y != 0) l.Add(Mouse(0x0800, 0, 0, y));
        if (x != 0) l.Add(Mouse(0x1000, 0, 0, x));
        Send(l);
    }

    public static void Button(string b, string a)
    {
        uint down = b == "right" ? 0x8u : b == "middle" ? 0x20u : 0x2u;
        var l = new List<INPUT>();
        if (a != "up") l.Add(Mouse(down, 0, 0, 0));
        if (a != "down") l.Add(Mouse(down << 1, 0, 0, 0));
        Send(l);
    }

    public static void Tap(byte vk, bool ext) { uint e = ext ? 1u : 0u; Send(new List<INPUT> { Key(vk, 0, e), Key(vk, 0, e | 2) }); }

    public static void Text(string s)
    {
        var l = new List<INPUT>();
        foreach (char c in s.Replace("\r\n", "\n"))
        {
            if (c == '\n') { l.Add(Key(13, 0, 0)); l.Add(Key(13, 0, 2)); }
            else { l.Add(Key(0, c, 4)); l.Add(Key(0, c, 6)); }
        }
        Send(l);
    }

    static readonly Dictionary<string, ushort> vks = new Dictionary<string, ushort> {
        {"ctrl",0x11},{"shift",0x10},{"alt",0x12},{"win",0x5B},{"enter",0x0D},{"esc",0x1B},{"tab",9},{"space",0x20},{"back",8},{"delete",0x2E},
        {"left",0x25},{"up",0x26},{"right",0x27},{"down",0x28},{"home",0x24},{"end",0x23},{"pageup",0x21},{"pagedown",0x22},{"f5",0x74},{"f11",0x7A} };

    public static void Combo(string s)
    {
        var keys = new List<ushort>();
        foreach (string p in s.ToLowerInvariant().Split('+'))
        {
            ushort v;
            if (vks.TryGetValue(p, out v)) keys.Add(v);
            else if (p.Length == 1 && (p[0] >= 'a' && p[0] <= 'z' || p[0] >= '0' && p[0] <= '9')) keys.Add(char.ToUpperInvariant(p[0]));
            else throw new Exception("Bilinmeyen tuş: " + p);
        }
        var l = new List<INPUT>();
        foreach (ushort v in keys) l.Add(Key(v, 0, Ext(v)));
        for (int i = keys.Count - 1; i >= 0; i--) l.Add(Key(keys[i], 0, Ext(keys[i]) | 2));
        Send(l);
    }

    static uint Ext(ushort v) { return v >= 0x21 && v <= 0x2E || v == 0x5B ? 1u : 0u; }
}

// ---------------------------------------------------------------- Win32

static class Native
{
    public delegate bool EnumProc(IntPtr h, IntPtr l);
    [StructLayout(LayoutKind.Sequential)] public struct SIZE { public int cx, cy; }
    [StructLayout(LayoutKind.Sequential)] public struct MEMORYSTATUSEX
    { public uint dwLength, dwMemoryLoad; public ulong ullTotalPhys, ullAvailPhys, a, b, c, d, e; }
    // Sondaki alan, GetDIBits'in yazabileceği renk maskeleri için ayrılmış yerdir
    [StructLayout(LayoutKind.Sequential)] public struct BITMAPINFOHEADER
    { public int biSize, biWidth, biHeight; public short biPlanes, biBitCount; public int biCompression, biSizeImage, x, y, used, important; public int m1, m2, m3, m4; }

    [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool LockWorkStation();
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, string l, uint f, uint t, out IntPtr r);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern uint GetClipboardSequenceNumber();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextLength(IntPtr h);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] public static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int c);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
    [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr h);
    [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr h, IntPtr dc);
    [DllImport("gdi32.dll")] public static extern int GetDIBits(IntPtr dc, IntPtr b, uint s, uint n, IntPtr bits, ref BITMAPINFOHEADER bi, uint u);
    [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr h);
    [DllImport("ole32.dll")] public static extern int PropVariantClear(ref PROPVARIANT v);
    [DllImport("kernel32.dll")] public static extern bool GlobalMemoryStatusEx(ref MEMORYSTATUSEX m);
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint f, StringBuilder s, ref int n);

    public static string ProcessPath(uint pid)
    {
        IntPtr h = OpenProcess(0x1000, false, pid);
        if (h == IntPtr.Zero) return "";
        try
        {
            var s = new StringBuilder(1024);
            int n = 1024;
            return QueryFullProcessImageName(h, 0, s, ref n) ? s.ToString() : "";
        }
        finally { CloseHandle(h); }
    }
}
