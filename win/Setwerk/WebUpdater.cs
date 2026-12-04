// Setwerk – automatisches Update der eingebauten Web-App.
// Ist die App online, lädt sie app/version.json von der Website. Gibt es eine neuere Web-Version,
// die zu dieser App-Version passt, werden alle Dateien geladen, per SHA-256 geprüft und erst danach
// als neue Version übernommen (nie ein halbes Update). Offline läuft die zuletzt geladene oder die
// eingebaute Version. Es werden keine Daten gesendet – nur Dateien von der Setwerk-Website abgerufen.
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace Setwerk
{
    sealed class WebUpdater
    {
        public const string DefaultFeed = "https://setwerk-app.github.io/app/";
        readonly string bundled, store, shellVersion, feed;

        public WebUpdater(string bundledRoot, string shellVersion)
        {
            bundled = bundledRoot;
            this.shellVersion = shellVersion;
            store = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Setwerk", "WebUpdates");
            string f = Environment.GetEnvironmentVariable("SETWERK_UPDATE_URL"); // nur für Tests
            feed = string.IsNullOrEmpty(f) ? DefaultFeed : (f.EndsWith("/") ? f : f + "/");
        }

        public int BundledWeb { get { return ReadWeb(bundled); } }

        /// <summary>Ordner, aus dem die Web-App geladen wird: neueste gültige geladene Version, sonst die eingebaute.</summary>
        public string ActiveRoot()
        {
            try
            {
                string ptr = Path.Combine(store, "current");
                if (File.Exists(ptr))
                {
                    string dir = Path.Combine(store, File.ReadAllText(ptr).Trim());
                    var v = ReadManifest(dir);
                    if (v != null && Num(v, "web") > BundledWeb && VersionLE((string)v["minShell"], shellVersion) && Complete(dir, v))
                        return dir;
                }
            }
            catch { }
            return bundled;
        }

        /// <summary>Löscht alte geladene Versionen (außer der aktiven und der gerade benutzten).</summary>
        public void Cleanup(string inUse)
        {
            try
            {
                if (!Directory.Exists(store)) return;
                string keep = ActiveRoot();
                foreach (var d in Directory.GetDirectories(store))
                {
                    if (PathEq(d, keep) || PathEq(d, inUse)) continue;
                    try { Directory.Delete(d, true); } catch { }
                }
            }
            catch { }
        }

        /// <summary>Prüft online auf eine neuere Web-App und lädt sie. Gibt den neuen Ordner zurück oder null.</summary>
        public async Task<string> CheckAndDownloadAsync(int activeWeb)
        {
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                var remote = Parse(Encoding.UTF8.GetString(await Fetch("version.json")));
                if (remote == null) return null;
                int web = Num(remote, "web");
                if (web <= activeWeb) return null;
                if (!VersionLE((string)remote["minShell"], shellVersion)) return null; // braucht neuen Installer → Hinweis in der App
                string target = Path.Combine(store, "v" + web);
                if (Directory.Exists(target) && ReadManifest(target) != null && Complete(target, ReadManifest(target)))
                    return Activate(web);
                string tmp = Path.Combine(store, "tmp-" + web + "-" + Guid.NewGuid().ToString("N").Substring(0, 6));
                Directory.CreateDirectory(tmp);
                try
                {
                    foreach (var f in Files(remote))
                    {
                        string rel = (string)f["path"];
                        if (!SafeRel(rel)) throw new InvalidDataException("Ungültiger Pfad: " + rel);
                        // Dateien liegen relativ zum Hauptordner der Website; der Feed zeigt auf …/app/
                        byte[] data = await Fetch("../" + (string)f["url"]);
                        if (data.Length != Num(f, "size") || Sha256(data) != ((string)f["sha256"]).ToLowerInvariant())
                            throw new InvalidDataException("Prüfsumme falsch: " + rel);
                        string dst = Path.Combine(tmp, rel.Replace('/', Path.DirectorySeparatorChar));
                        Directory.CreateDirectory(Path.GetDirectoryName(dst));
                        File.WriteAllBytes(dst, data);
                    }
                    File.WriteAllText(Path.Combine(tmp, "version.json"), new JavaScriptSerializer().Serialize(remote), new UTF8Encoding(false));
                    if (Directory.Exists(target)) Directory.Delete(target, true);
                    Directory.Move(tmp, target);
                }
                catch
                {
                    try { Directory.Delete(tmp, true); } catch { }
                    throw;
                }
                return Activate(web);
            }
            catch { return null; } // offline, Website nicht erreichbar oder Update unvollständig → beim nächsten Mal wieder
        }

        string Activate(int web)
        {
            string ptr = Path.Combine(store, "current"), tmp = ptr + ".tmp";
            File.WriteAllText(tmp, "v" + web);
            if (File.Exists(ptr)) File.Delete(ptr);
            File.Move(tmp, ptr);
            return Path.Combine(store, "v" + web);
        }

        async Task<byte[]> Fetch(string rel)
        {
            var u = new Uri(new Uri(feed), rel);
            if (u.IsFile) return File.ReadAllBytes(u.LocalPath);
            using (var h = new HttpClient { Timeout = TimeSpan.FromSeconds(30) })
            {
                h.DefaultRequestHeaders.CacheControl = new System.Net.Http.Headers.CacheControlHeaderValue { NoCache = true };
                h.DefaultRequestHeaders.UserAgent.ParseAdd("Setwerk/" + shellVersion);
                var r = await h.GetAsync(u);
                r.EnsureSuccessStatusCode();
                return await r.Content.ReadAsByteArrayAsync();
            }
        }

        // ---- Hilfen ----
        static Dictionary<string, object> Parse(string json)
        {
            try { return new JavaScriptSerializer { MaxJsonLength = 8 << 20 }.DeserializeObject(json) as Dictionary<string, object>; }
            catch { return null; }
        }
        static Dictionary<string, object> ReadManifest(string dir)
        {
            string p = Path.Combine(dir, "version.json");
            return File.Exists(p) ? Parse(File.ReadAllText(p, Encoding.UTF8)) : null;
        }
        static int ReadWeb(string dir) { var v = ReadManifest(dir); return v == null ? 0 : Num(v, "web"); }
        static int Num(Dictionary<string, object> d, string k)
        {
            object o; return d.TryGetValue(k, out o) && o != null ? Convert.ToInt32(o) : 0;
        }
        static IEnumerable<Dictionary<string, object>> Files(Dictionary<string, object> v)
        {
            object o; if (!v.TryGetValue("files", out o) || !(o is IEnumerable)) throw new InvalidDataException("files fehlt");
            return ((IEnumerable)o).Cast<Dictionary<string, object>>();
        }
        static bool Complete(string dir, Dictionary<string, object> v)
        {
            try { return Files(v).All(f => File.Exists(Path.Combine(dir, ((string)f["path"]).Replace('/', Path.DirectorySeparatorChar)))); }
            catch { return false; }
        }
        static bool SafeRel(string p)
        {
            return !string.IsNullOrEmpty(p) && !p.StartsWith("/") && !p.Contains("\\") && !p.Contains(":") && !p.Split('/').Any(s => s == ".." || s == "." || s == "");
        }
        static string Sha256(byte[] data)
        {
            using (var s = SHA256.Create()) return BitConverter.ToString(s.ComputeHash(data)).Replace("-", "").ToLowerInvariant();
        }
        static bool PathEq(string a, string b)
        {
            return string.Equals(Path.GetFullPath(a).TrimEnd('\\', '/'), Path.GetFullPath(b).TrimEnd('\\', '/'), StringComparison.OrdinalIgnoreCase);
        }
        /// <summary>a ≤ b für Versionen wie 1.6.0</summary>
        public static bool VersionLE(string a, string b)
        {
            int[] x = Parts(a), y = Parts(b);
            for (int i = 0; i < 3; i++) { if (x[i] != y[i]) return x[i] < y[i]; }
            return true;
        }
        static int[] Parts(string v)
        {
            var p = (v ?? "0").TrimStart('v').Split('.');
            var r = new int[3];
            for (int i = 0; i < 3 && i < p.Length; i++) { int n; int.TryParse(p[i], out n); r[i] = n; }
            return r;
        }
    }
}
