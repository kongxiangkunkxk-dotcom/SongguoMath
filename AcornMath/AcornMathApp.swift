import SwiftUI

@main
@MainActor
struct AcornMathApp: App {
    @StateObject private var school = SchoolStore()

    var body: some Scene {
        WindowGroup {
            if let game = school.active {
                ForestRoot(bank: game.bank)
                    .id(game.bank.grade)
                    .environmentObject(school)
                    .environmentObject(game)
                    .tint(Palette.green)
                    .preferredColorScheme(.light)
            } else {
                VStack(spacing: 18) {
                    Artwork("friend", size: 136)
                    Text("题库没有准备好").font(.title.bold())
                    Text("请确认安装包中包含完整的二至六年级题库。")
                }
                .padding()
            }
        }
    }
}

// Keeping a separate store per grade also keeps a temporary session intact
// if this device is unable to save. No records are transferred between grades.
@MainActor
final class SchoolStore: ObservableObject {
    @Published private(set) var active: GameStore?
    private var stores: [Int: GameStore] = [:]
    private let folder: URL?
    private var lastGrade: URL? { folder?.appendingPathComponent("active-grade.txt") }

    init() {
        folder = try? Self.directory()
        let requested = lastGrade.flatMap { try? String(contentsOf: $0, encoding: .utf8) }
            .flatMap { Int($0) } ?? 2
        if let bank = (try? Bank.load(grade: requested)) ?? (try? Bank.load()) {
            let first = GameStore(bank: bank, folder: folder)
            stores[bank.grade] = first
            active = first
        }
    }

    private static func directory() throws -> URL {
        let fm = FileManager.default
        var url = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask,
                             appropriateFor: nil, create: true)
            .appendingPathComponent("AcornMath", isDirectory: true)
        try fm.createDirectory(at: url, withIntermediateDirectories: true)
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try url.setResourceValues(flags)
        return url
    }

    func select(_ grade: Int) {
        guard let previous = active, previous.bank.grade != grade,
              Bank.grades.contains(grade),
              [.map, .book, .report].contains(previous.journey.screen) else { return }
        let next: GameStore
        if let cached = stores[grade] {
            next = cached
        } else {
            guard let bank = try? Bank.load(grade: grade) else {
                previous.showNotice("这册暂时打不开，已保留原来的年级和进度。")
                return
            }
            next = GameStore(bank: bank, folder: folder)
            stores[grade] = next
        }
        next.show(previous.journey.screen)
        active = next
        if let lastGrade {
            do {
                try Data(String(grade).utf8).write(to: lastGrade, options: [.atomic, .completeFileProtection])
            } catch {
                if next.notice == nil { next.showNotice("本次年级选择暂时无法保存。") }
            }
        }
    }
}

@MainActor
final class GameStore: ObservableObject {
    let bank: Bank
    @Published private(set) var journey = Journey()
    @Published private(set) var notice: String?
    private var saveURL: URL?
    private var tapLocked = false

    func showNotice(_ message: String) { notice = message }

    init(bank: Bank, folder: URL?) {
        self.bank = bank
        guard let folder else {
            notice = "暂时无法保存到本机，关闭应用后本次进度会消失。"
            return
        }
        let fm = FileManager.default
        do {
            let url = folder.appendingPathComponent(bank.recordName)
            if fm.fileExists(atPath: url.path) {
                let data = try Data(contentsOf: url)
                let saved = try JSONDecoder().decode(Journey.self, from: data)
                guard saved.isValid(bank: bank) else { throw Bank.BankError.invalidContent }
                journey = saved
            }
            saveURL = url
        } catch {
            // Preserve unreadable data rather than replacing a child's existing work.
            notice = "无法读取本机记录。原文件会保留，这次练习仅临时有效。"
        }
    }

    private func commit(_ updated: Journey) {
        journey = updated
        guard let url = saveURL else { return }
        do {
            try JSONEncoder().encode(updated).write(to: url, options: [.atomic, .completeFileProtection])
            notice = nil
        } catch {
            notice = "暂时无法保存。请先不要关闭应用，下次操作会重试。"
        }
    }

    func show(_ page: Page, category: Category = .open) {
        var updated = journey
        updated.navigate(page, category: category)
        commit(updated)
    }

    func chooseVolume(_ value: Int) {
        var updated = journey
        updated.changeVolume(value, bank: bank)
        guard updated.revision != journey.revision else { return }
        commit(updated)
    }

    func openUnit(_ value: Int) {
        var updated = journey
        updated.selectUnit(value, bank: bank)
        guard updated.revision != journey.revision else { return }
        commit(updated)
    }

    func start(_ topic: Int, kind: PracticeKind = .stage, target: String? = nil) {
        guard !tapLocked else { return }
        var updated = journey
        guard updated.start(topic, kind: kind, target: target, bank: bank) else { return }
        commit(updated)
        protectTransition()
    }

    func respond(_ action: Action, token: Int) {
        guard !tapLocked else { return }
        var updated = journey
        guard updated.apply(action, token: token, bank: bank) else { return }
        commit(updated)
        protectTransition()
    }

    // The state machine rejects duplicate scores. Also suppress taps at a newly replaced control.
    private func protectTransition() {
        tapLocked = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.30) { [weak self] in
            self?.tapLocked = false
        }
    }
}
