// Setwerk – native macOS app.
// A small Cocoa shell around WKWebView that serves the bundled web app from
// the custom scheme setwerk://app/ (stable origin → localStorage persists),
// with native file open panels, save dialogs for exports and a regular menu bar.
// Online it fetches newer web-app versions automatically (WebUpdater); offline it runs the last one it has.

import Cocoa
import WebKit
import CryptoKit

let appScheme = "setwerk"
let appHost = "app"

// MARK: - Serve bundled files under setwerk://app/

final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    var root: URL
    init(root: URL) { self.root = root.standardizedFileURL }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path), let data = try? Data(contentsOf: file) else {
            let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!
            task.didReceive(r); task.didReceive(Data()); task.didFinish(); return
        }
        let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                headerFields: ["Content-Type": mime(file.pathExtension), "Content-Length": "\(data.count)",
                                               "Cache-Control": "no-cache"])!
        task.didReceive(r); task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    private func mime(_ ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json", "webmanifest": return "application/json"
        case "png": return "image/png"
        case "svg": return "image/svg+xml"
        case "woff2": return "font/woff2"
        case "txt": return "text/plain; charset=utf-8"
        default: return "application/octet-stream"
        }
    }
}

// MARK: - Auto-Update der eingebauten Web-App
// Online lädt die App app/version.json von der Website. Gibt es eine neuere Web-Version, die zu dieser
// App-Version passt, werden alle Dateien geladen, per SHA-256 geprüft und erst dann übernommen
// (nie ein halbes Update). Offline läuft die zuletzt geladene oder die eingebaute Version.
// Es werden keine Daten gesendet – nur Dateien von der Setwerk-Website abgerufen.

final class WebUpdater {
    static let defaultFeed = "https://setwerk-app.github.io/app/"
    let bundled: URL
    let store: URL
    let shellVersion: String
    let feed: URL

    init(bundled: URL, shellVersion: String) {
        self.bundled = bundled
        self.shellVersion = shellVersion
        let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        store = support.appendingPathComponent("Setwerk/WebUpdates", isDirectory: true)
        // Nur für Tests: defaults write io.github.setwerk UpdateURL file:///…/app/
        var f = UserDefaults.standard.string(forKey: "UpdateURL") ?? WebUpdater.defaultFeed
        if !f.hasSuffix("/") { f += "/" }
        feed = URL(string: f) ?? URL(string: WebUpdater.defaultFeed)!
    }

    static func manifest(_ dir: URL) -> [String: Any]? {
        guard let d = try? Data(contentsOf: dir.appendingPathComponent("version.json")) else { return nil }
        return (try? JSONSerialization.jsonObject(with: d)) as? [String: Any]
    }
    static func web(_ dir: URL) -> Int { (manifest(dir)?["web"] as? NSNumber)?.intValue ?? 0 }
    static func files(_ m: [String: Any]) -> [[String: Any]] { m["files"] as? [[String: Any]] ?? [] }
    static func complete(_ dir: URL, _ m: [String: Any]) -> Bool {
        let fs = files(m)
        return !fs.isEmpty && fs.allSatisfy { f in
            guard let p = f["path"] as? String else { return false }
            return FileManager.default.fileExists(atPath: dir.appendingPathComponent(p).path)
        }
    }
    static func versionLE(_ a: String, _ b: String) -> Bool {
        func parts(_ v: String) -> [Int] {
            let p = v.trimmingCharacters(in: CharacterSet(charactersIn: "v")).split(separator: ".").map { Int($0) ?? 0 }
            return (0..<3).map { $0 < p.count ? p[$0] : 0 }
        }
        let x = parts(a), y = parts(b)
        for i in 0..<3 where x[i] != y[i] { return x[i] < y[i] }
        return true
    }
    static func safe(_ p: String) -> Bool {
        !p.isEmpty && !p.hasPrefix("/") && !p.contains("\\") && !p.contains(":")
            && !p.split(separator: "/", omittingEmptySubsequences: false).contains { $0 == ".." || $0 == "." || $0.isEmpty }
    }

    /// Ordner, aus dem die Web-App geladen wird: neueste gültige geladene Version, sonst die eingebaute.
    func activeRoot() -> URL {
        let ptr = store.appendingPathComponent("current")
        if let name = try? String(contentsOf: ptr, encoding: .utf8).trimmingCharacters(in: .whitespacesAndNewlines),
           WebUpdater.safe(name) {
            let dir = store.appendingPathComponent(name, isDirectory: true)
            if let m = WebUpdater.manifest(dir),
               ((m["web"] as? NSNumber)?.intValue ?? 0) > WebUpdater.web(bundled),
               WebUpdater.versionLE(m["minShell"] as? String ?? "99", shellVersion),
               WebUpdater.complete(dir, m) {
                return dir
            }
        }
        return bundled
    }

    /// Löscht alte geladene Versionen (außer der aktiven).
    func cleanup(inUse: URL) {
        let keep = activeRoot().standardizedFileURL.path, use = inUse.standardizedFileURL.path
        guard let items = try? FileManager.default.contentsOfDirectory(at: store, includingPropertiesForKeys: [.isDirectoryKey]) else { return }
        for d in items where (try? d.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true {
            let p = d.standardizedFileURL.path
            if p != keep && p != use { try? FileManager.default.removeItem(at: d) }
        }
    }

    private func fetch(_ rel: String) async throws -> Data {
        guard let u = URL(string: rel, relativeTo: feed)?.absoluteURL else { throw URLError(.badURL) }
        if u.isFileURL { return try Data(contentsOf: u) }
        var req = URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.setValue("Setwerk/\(shellVersion)", forHTTPHeaderField: "User-Agent")
        let (data, resp) = try await URLSession.shared.data(for: req)
        guard (resp as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return data
    }

    /// Prüft online auf eine neuere Web-App und lädt sie. Gibt den neuen Ordner zurück oder nil.
    func checkAndDownload(activeWeb: Int) async -> URL? {
        do {
            let raw = try await fetch("version.json")
            guard let m = (try? JSONSerialization.jsonObject(with: raw)) as? [String: Any] else { return nil }
            let web = (m["web"] as? NSNumber)?.intValue ?? 0
            guard web > activeWeb else { return nil }
            guard WebUpdater.versionLE(m["minShell"] as? String ?? "99", shellVersion) else { return nil } // neuer Installer nötig
            let fm = FileManager.default
            let target = store.appendingPathComponent("v\(web)", isDirectory: true)
            if let tm = WebUpdater.manifest(target), WebUpdater.complete(target, tm) { return try activate(web) }
            let tmp = store.appendingPathComponent("tmp-\(web)-\(UUID().uuidString.prefix(6))", isDirectory: true)
            try fm.createDirectory(at: tmp, withIntermediateDirectories: true)
            do {
                let fs = WebUpdater.files(m)
                guard !fs.isEmpty else { throw URLError(.cannotParseResponse) }
                for f in fs {
                    guard let p = f["path"] as? String, let src = f["url"] as? String, WebUpdater.safe(p),
                          let size = (f["size"] as? NSNumber)?.intValue, let sha = f["sha256"] as? String else { throw URLError(.cannotParseResponse) }
                    // Dateien liegen relativ zum Hauptordner der Website; der Feed zeigt auf …/app/
                    let data = try await fetch("../" + src)
                    let hex = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
                    guard data.count == size, hex == sha.lowercased() else { throw URLError(.cannotDecodeContentData) }
                    let dst = tmp.appendingPathComponent(p)
                    try fm.createDirectory(at: dst.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try data.write(to: dst)
                }
                try raw.write(to: tmp.appendingPathComponent("version.json"))
                if fm.fileExists(atPath: target.path) { try fm.removeItem(at: target) }
                try fm.moveItem(at: tmp, to: target)
            } catch {
                try? fm.removeItem(at: tmp); throw error
            }
            return try activate(web)
        } catch {
            return nil // offline, Website nicht erreichbar oder Update unvollständig → beim nächsten Mal wieder
        }
    }

    private func activate(_ web: Int) throws -> URL {
        try FileManager.default.createDirectory(at: store, withIntermediateDirectories: true)
        try "v\(web)".write(to: store.appendingPathComponent("current"), atomically: true, encoding: .utf8)
        return store.appendingPathComponent("v\(web)", isDirectory: true)
    }
}

// MARK: - Main window

final class MainWindowController: NSWindowController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, NSWindowDelegate, WKScriptMessageHandler {
    let webView: WKWebView
    let updater: WebUpdater
    let scheme: BundleSchemeHandler
    private var activeWeb = 0
    private var pending: (root: URL, web: Int)?
    private var updateTimer: Timer?
    private var downloadTargets: [ObjectIdentifier: URL] = [:]

    init() {
        let cfg = WKWebViewConfiguration()
        let bundledRoot = Bundle.main.resourceURL!.appendingPathComponent("web")
        let shellVer = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0"
        updater = WebUpdater(bundled: bundledRoot, shellVersion: shellVer)
        let webRoot = updater.activeRoot()
        activeWeb = WebUpdater.web(webRoot)
        updater.cleanup(inUse: webRoot)
        scheme = BundleSchemeHandler(root: webRoot)
        cfg.setURLSchemeHandler(scheme, forURLScheme: appScheme)
        cfg.websiteDataStore = .default()
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        let ver = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0"
        let flag = WKUserScript(source: "window.__SETWERK_NATIVE__=true;window.__SETWERK_VERSION__='\(ver)';window.__SETWERK_AUTOUPDATE__=true;", injectionTime: .atDocumentStart, forMainFrameOnly: true)
        cfg.userContentController.addUserScript(flag)

        webView = WKWebView(frame: .zero, configuration: cfg)
        webView.setValue(false, forKey: "drawsBackground") // no white flash; page paints its own dark background
        if #available(macOS 13.3, *) { webView.isInspectable = true }

        let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1320, height: 880),
                              styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                              backing: .buffered, defer: false)
        window.title = "Setwerk"
        window.titlebarAppearsTransparent = true
        window.backgroundColor = NSColor(red: 0.043, green: 0.051, blue: 0.067, alpha: 1)
        window.appearance = NSAppearance(named: .darkAqua)
        window.minSize = NSSize(width: 760, height: 560)
        window.contentView = webView
        window.setFrameAutosaveName("SetwerkMain")
        if !window.setFrameUsingName("SetwerkMain") { window.center() }
        super.init(window: window)
        window.delegate = self
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.configuration.userContentController.add(self, name: "setwerk")
        webView.load(URLRequest(url: URL(string: "\(appScheme)://\(appHost)/index.html")!))
        checkForWebUpdate()
        updateTimer = Timer.scheduledTimer(withTimeInterval: 6 * 3600, repeats: true) { [weak self] _ in self?.checkForWebUpdate() }
    }
    required init?(coder: NSCoder) { fatalError() }

    // MARK: Auto-Update
    func checkForWebUpdate() {
        let have = max(activeWeb, pending?.web ?? 0)
        Task { [weak self] in
            guard let self = self, let dir = await self.updater.checkAndDownload(activeWeb: have) else { return }
            await MainActor.run {
                self.pending = (dir, WebUpdater.web(dir))
                self.notifyPage()
            }
        }
    }
    func notifyPage() {
        guard let p = pending else { return }
        webView.evaluateJavaScript("window.setwerkUpdateReady&&window.setwerkUpdateReady(\(p.web))", completionHandler: nil)
    }
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "setwerk", message.body as? String == "applyUpdate", let p = pending else { return }
        scheme.root = p.root.standardizedFileURL
        activeWeb = p.web; pending = nil
        webView.load(URLRequest(url: URL(string: "\(appScheme)://\(appHost)/index.html")!))
    }

    // Keep page content below the transparent title bar
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript("document.documentElement.style.setProperty('--titlebar','28px');document.querySelector('header')&&(document.querySelector('header').style.paddingTop='34px');", completionHandler: nil)
        notifyPage()
    }

    // Links to the web open in the default browser; blob/data links become downloads
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 preferences: WKWebpagePreferences,
                 decisionHandler: @escaping (WKNavigationActionPolicy, WKWebpagePreferences) -> Void) {
        if action.shouldPerformDownload { decisionHandler(.download, preferences); return }
        if let url = action.request.url, ["http", "https", "mailto"].contains(url.scheme ?? ""),
           action.navigationType == .linkActivated || action.targetFrame == nil {
            NSWorkspace.shared.open(url); decisionHandler(.cancel, preferences); return
        }
        decisionHandler(.allow, preferences)
    }
    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    // target=_blank
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { NSWorkspace.shared.open(url) }
        return nil
    }

    // MARK: Downloads (exports) → native save dialog
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
        panel.canCreateDirectories = true
        panel.beginSheetModal(for: window!) { result in
            guard result == .OK, let url = panel.url else { completionHandler(nil); return }
            try? FileManager.default.removeItem(at: url) // user already confirmed "Replace"
            self.downloadTargets[ObjectIdentifier(download)] = url
            completionHandler(url)
        }
    }
    func downloadDidFinish(_ download: WKDownload) {
        if let url = downloadTargets.removeValue(forKey: ObjectIdentifier(download)) {
            NSWorkspace.shared.activateFileViewerSelecting([url])
        }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloadTargets.removeValue(forKey: ObjectIdentifier(download))
        let a = NSAlert(); a.messageText = "Export fehlgeschlagen"; a.informativeText = error.localizedDescription
        a.beginSheetModal(for: window!)
    }

    // MARK: File inputs → native open panel (files and folders, e.g. _Serato_)
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = !parameters.allowsDirectories
        panel.showsHiddenFiles = false
        panel.message = parameters.allowsDirectories ? "Wähle deinen _Serato_-Ordner (oder einen anderen Ordner)" : "Wähle Bibliotheks- oder Crate-Dateien"
        panel.beginSheetModal(for: window!) { r in completionHandler(r == .OK ? panel.urls : nil) }
    }

    // MARK: JS dialogs
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert(); a.messageText = message
        a.beginSheetModal(for: window!) { _ in completionHandler() }
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert(); a.messageText = message
        a.addButton(withTitle: "OK"); a.addButton(withTitle: "Abbrechen")
        a.beginSheetModal(for: window!) { r in completionHandler(r == .alertFirstButtonReturn) }
    }

    @objc func reloadPage(_ sender: Any?) { webView.reload() }
    @objc func showTab(_ sender: NSMenuItem) {
        webView.evaluateJavaScript("document.querySelector('nav button[data-tab=\"\(sender.representedObject as? String ?? "build")\"]')?.click()", completionHandler: nil)
    }
}

// MARK: - App

final class AppDelegate: NSObject, NSApplicationDelegate {
    var main: MainWindowController!

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        main = MainWindowController()
        main.showWindow(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    private func buildMenu() {
        let bar = NSMenu()
        func sub(_ title: String, _ items: [NSMenuItem]) {
            let top = NSMenuItem(); let m = NSMenu(title: title)
            items.forEach { m.addItem($0) }; top.submenu = m; bar.addItem(top)
        }
        func item(_ t: String, _ a: Selector?, _ k: String = "", _ mods: NSEvent.ModifierFlags = [.command]) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mods; return i
        }
        sub("Setwerk", [
            item("Über Setwerk", #selector(NSApplication.orderFrontStandardAboutPanel(_:))),
            .separator(),
            item("Setwerk ausblenden", #selector(NSApplication.hide(_:)), "h"),
            item("Andere ausblenden", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]),
            .separator(),
            item("Setwerk beenden", #selector(NSApplication.terminate(_:)), "q"),
        ])
        sub("Bearbeiten", [
            item("Widerrufen", Selector(("undo:")), "z"),
            item("Wiederholen", Selector(("redo:")), "z", [.command, .shift]),
            .separator(),
            item("Ausschneiden", #selector(NSText.cut(_:)), "x"),
            item("Kopieren", #selector(NSText.copy(_:)), "c"),
            item("Einsetzen", #selector(NSText.paste(_:)), "v"),
            item("Alles auswählen", #selector(NSText.selectAll(_:)), "a"),
        ])
        let tabs: [(String, String, String)] = [("Set-Builder", "build", "1"), ("Bibliothek", "lib", "2"), ("Smart Crates", "crates", "3")]
        sub("Ansicht", tabs.map { t in
            let i = item(t.0, #selector(MainWindowController.showTab(_:)), t.2); i.representedObject = t.1; return i
        } + [.separator(),
             item("Neu laden", #selector(MainWindowController.reloadPage(_:)), "r"),
             item("Vollbild", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        sub("Fenster", [
            item("Im Dock ablegen", #selector(NSWindow.performMiniaturize(_:)), "m"),
            item("Zoomen", #selector(NSWindow.performZoom(_:))),
        ])
        NSApp.mainMenu = bar
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
