import Foundation

struct LessonUnit: Codable, Identifiable {
    let id: Int
    let name: String
    let book: Int
    let page: Int
    let end: Int
    let art: String
    let overview: String
    let label: String
}

struct Level: Codable, Identifiable {
    let id: Int
    let book: Int
    let unit: Int
    let section: String
    let page: Int
    let name: String
    let skill: String
    let art: String
    let tip: String
    var volumeName: String { book == 0 ? "上册" : "下册" }
}

struct Diagram: Codable {
    let png: String
    let alt: String
    let width: Int
    let height: Int
    var isValid: Bool {
        guard (1...600).contains(width), (1...600).contains(height), !alt.isEmpty,
              let data = Data(base64Encoded: png) else { return false }
        return data.starts(with: [137, 80, 78, 71, 13, 10, 26, 10])
    }
}

struct Question: Codable, Identifiable {
    let id: String
    let topic: Int
    let prompt: String
    let choices: [String]
    let answer: Int
    let options: [Int]
    let hint: String
    let solution: String
    let diagram: Diagram?

    func display(_ n: Int) -> String {
        choices.indices.contains(n) ? choices[n] : "—"
    }

    // Answer indices support numbers, money, clock times and written expressions.
    // The grade 2 JS and grades 3–6 Python tests recompute answers before packaging.
    var isValid: Bool {
        !id.isEmpty && !prompt.isEmpty && !hint.isEmpty && !solution.isEmpty &&
        options == [0, 1, 2, 3] && choices.count == 4 && Set(choices).count == 4 &&
        choices.allSatisfy { !$0.isEmpty } && options.contains(answer) &&
        solution.contains(display(answer)) && (diagram?.isValid ?? true)
    }
}

struct Bank {
    private struct Content: Decodable {
        let grade: Int?
        let units: [LessonUnit]
        let levels: [Level]
        let questions: [Question]
    }

    enum BankError: Error { case missingResource, invalidContent }
    static let grades = Array(2...6)

    static func title(_ grade: Int) -> String {
        switch grade {
        case 2: return "二年级"
        case 3: return "三年级"
        case 4: return "四年级"
        case 5: return "五年级"
        case 6: return "六年级"
        default: return "年级"
        }
    }

    let grade: Int
    var gradeName: String { Self.title(grade) }
    var recordName: String { grade == 2 ? "journey-jijiao-v2.json" : "journey-jijiao-v2-g\(grade).json" }
    func firstUnit(in volume: Int) -> LessonUnit? {
        units.first { $0.book == volume }
    }
    func editionNote(_ volume: Int) -> String? {
        guard grade >= 4, volume == 1, let opening = firstUnit(in: volume) else { return nil }
        return "版本提示  本册按「\(opening.name)」开篇的冀教版目录编排，修订本可能不同。"
    }
    let units: [LessonUnit]
    let levels: [Level]
    let questions: [String: Question]
    let pools: [[String]]

    init(data: Data) throws {
        let content = try JSONDecoder().decode(Content.self, from: data)
        let levels = content.levels
        let items = content.questions
        let units = content.units
        let grade = content.grade ?? 2
        guard Self.grades.contains(grade),
              units.map(\.id) == Array(units.indices),
              Set(units.map(\.book)) == Set([0, 1]),
              units.map(\.book) == units.map(\.book).sorted(),
              units.allSatisfy({ u in
                  u.page >= 0 && u.page <= u.end && levels.contains { $0.unit == u.id }
              }),
              levels.map(\.id) == Array(levels.indices),
              levels.allSatisfy({ l in
                  units.indices.contains(l.unit) && units[l.unit].book == l.book &&
                  units[l.unit].name == l.skill && (units[l.unit].page...units[l.unit].end).contains(l.page)
              }),
              Set(items.map(\.id)).count == items.count,
              items.allSatisfy({ $0.isValid && levels.indices.contains($0.topic) })
        else { throw BankError.invalidContent }
        let pools = levels.map { level in
            items.filter { $0.topic == level.id }.map(\.id)
        }
        guard pools.allSatisfy({ $0.count == 10 }) else { throw BankError.invalidContent }
        self.grade = grade
        self.units = units
        self.levels = levels
        self.questions = Dictionary(uniqueKeysWithValues: items.map { ($0.id, $0) })
        self.pools = pools
    }

    static func load(grade: Int = 2) throws -> Bank {
        guard grades.contains(grade) else { throw BankError.invalidContent }
        #if SWIFT_PACKAGE
        let bundle = Bundle.module
        #else
        let bundle = Bundle.main
        #endif
        let resource = grade == 2 ? "Bank" : "Bank\(grade)"
        guard let url = bundle.url(forResource: resource, withExtension: "json") else {
            throw BankError.missingResource
        }
        let bank = try Bank(data: Data(contentsOf: url))
        guard bank.grade == grade else { throw BankError.invalidContent }
        return bank
    }
}

enum Page: String, Codable { case map, lessons, book, report, play, summary }
enum Category: String, Codable, CaseIterable, Identifiable {
    case open, skipped, solved
    var id: String { rawValue }
    var title: String {
        switch self {
        case .open: return "待巩固"
        case .skipped: return "已跳过"
        case .solved: return "已掌握"
        }
    }
}
enum PracticeKind: String, Codable {
    case stage, review, focus
    var count: Int {
        switch self {
        case .stage: return 5
        case .review: return 1
        case .focus: return 3
        }
    }
}
enum Action {
    case pick(Int), hint, skip, solution, next
}

struct Attempt: Codable {
    // first is exclusively the first answer submitted WITHOUT a hint.
    var first: Int?
    var hinted = false
    var aided: Int?
    var skipped = false
    var revealed = false
    var order = 0

    func outcome(_ q: Question) -> Outcome {
        let independent = first == q.answer
        let assisted = aided == q.answer
        let wrong = (first != nil && !independent) || (aided != nil && !assisted)
        let done = independent || aided != nil || skipped || revealed
        return Outcome(independent: independent, assisted: assisted, wrong: wrong, done: done)
    }

    func isValid(for q: Question) -> Bool {
        if let first, !q.options.contains(first) { return false }
        if let aided, !q.options.contains(aided) || !hinted || first == aided { return false }
        if first == q.answer && (hinted || revealed) { return false }
        if skipped && (first != nil || aided != nil) { return false }
        if revealed && (first == nil || aided != nil || hinted) { return false }
        return order >= 0
    }
}

struct Outcome {
    let independent: Bool
    let assisted: Bool
    let wrong: Bool
    let done: Bool
    var correct: Bool { independent || assisted }
}

struct Round: Identifiable, Codable {
    let id: Int
    let topic: Int
    let kind: PracticeKind
    let ids: [String]
    var steps: [Attempt]
    var cursor = 0
    var touched: Int

    var finished: Bool { cursor == ids.count }
    var title: String {
        switch kind {
        case .stage: return "同步闯关"
        case .review: return "再练一题"
        case .focus: return "同类练习"
        }
    }
}

struct Totals {
    var first = 0
    var right = 0
    var hints = 0
    var aided = 0
    var withHelp = 0
    var skipped = 0
    var wrong = 0
    var finished = 0

    var correct: Int { right + withHelp }
    var rate: Int? {
        guard first > 0 else { return nil }
        return Int((Double(right) * 100 / Double(first)).rounded())
    }
    var rateText: String { rate.map { "\($0)%" } ?? "—" }

    init(_ rounds: [Round], bank: Bank) {
        for round in rounds {
            for (id, step) in zip(round.ids, round.steps) {
                guard let question = bank.questions[id] else { continue }
                let outcome = step.outcome(question)
                if step.first != nil { first += 1 }
                if outcome.independent { right += 1 }
                if step.hinted { hints += 1 }
                if step.aided != nil { aided += 1 }
                if outcome.assisted { withHelp += 1 }
                if step.skipped { skipped += 1 }
                if outcome.wrong { wrong += 1 }
                if outcome.done { finished += 1 }
            }
        }
    }
}

struct ReviewItem: Identifiable {
    let question: Question
    let category: Category
    let wrongValue: Int?
    let attempt: Attempt
    let order: Int
    var id: String { question.id }
}

struct LevelReport: Identifiable {
    let level: Level
    let resume: Round?
    let passed: Bool
    let totals: Totals
    var id: Int { level.id }
}

struct UnitReport: Identifiable {
    let unit: LessonUnit
    let skills: [LevelReport]
    let totals: Totals
    var id: Int { unit.id }
    var won: Int { skills.filter(\.passed).count }
}

struct Report {
    let sections: [UnitReport]
    let local: [LevelReport]
    let totals: Totals
    let entries: [ReviewItem]
    let perLevel: [LevelReport]
    let next: Int
    let suggest: Int
    let target: ReviewItem?
    var badgeCount: Int { local.filter(\.passed).count }
    var pending: Int { entries.filter { $0.category == .open }.count }

    init(_ journey: Journey, bank: Bank) {
        let rounds = journey.rounds.filter { bank.levels[$0.topic].book == journey.volume }
        totals = Totals(rounds, bank: bank)
        let entries = journey.reviewItems(bank: bank).filter { bank.levels[$0.question.topic].book == journey.volume }
        self.entries = entries
        let allReports = bank.levels.map { level -> LevelReport in
            let all = rounds.filter { $0.topic == level.id }
            let stages = all.filter { $0.kind == .stage }
            let resume = stages.first { !$0.finished }
            let passed = stages.contains { $0.finished && Totals([$0], bank: bank).correct >= 3 }
            return LevelReport(level: level, resume: resume, passed: passed, totals: Totals(all, bank: bank))
        }
        perLevel = allReports
        let reports = allReports.filter { $0.level.book == journey.volume }
        local = reports
        sections = bank.units.filter { $0.book == journey.volume }.map { unit in
            UnitReport(unit: unit, skills: reports.filter { $0.level.unit == unit.id },
                       totals: Totals(rounds.filter { bank.levels[$0.topic].unit == unit.id }, bank: bank))
        }
        let paused = reports.compactMap(\.resume).max { $0.touched < $1.touched }
        let weakest = reports.min { ($0.totals.rate ?? -1) < ($1.totals.rate ?? -1) }
        let next = paused?.topic ?? reports.first(where: { !$0.passed })?.id ?? weakest?.id ?? 0
        self.next = next
        let target = entries.first { $0.category == .open } ?? entries.first { $0.category == .skipped }
        self.target = target
        let needsHintPractice = reports.first { $0.totals.hints > $0.totals.right }
        suggest = target?.question.topic ?? needsHintPractice?.id ?? next
    }
}

struct Journey: Codable {
    var schema = 2
    var volume = 0
    var unit = 0
    var volumeName: String { volume == 0 ? "上册" : "下册" }
    var rounds: [Round] = []
    var screen: Page = .map
    var current: Int?
    var tab: Category = .open
    var revision = 0

    var active: Round? {
        guard let current, rounds.indices.contains(current) else { return nil }
        return rounds[current]
    }

    func isValid(bank: Bank) -> Bool {
        guard schema == 2, bank.units.indices.contains(unit), bank.units[unit].book == volume, (0...1_000_000_000).contains(revision) else { return false }
        if let current, !rounds.indices.contains(current) { return false }
        if screen == .play && active?.finished != false { return false }
        if screen == .summary && active?.finished != true { return false }
        for (index, round) in rounds.enumerated() {
            guard round.id == index, bank.levels.indices.contains(round.topic),
                  round.ids.count == round.kind.count, round.ids.count == round.steps.count,
                  Set(round.ids).count == round.ids.count, (0...round.ids.count).contains(round.cursor),
                  (0...revision).contains(round.touched) else { return false }
            for (i, id) in round.ids.enumerated() {
                let step = round.steps[i]
                guard let q = bank.questions[id], q.topic == round.topic, step.isValid(for: q),
                      step.order <= revision else { return false }
                if i < round.cursor && !step.outcome(q).done { return false }
                if i > round.cursor && (step.first != nil || step.hinted || step.skipped) { return false }
            }
        }
        if let active, bank.levels[active.topic].unit != unit { return false }
        return true
    }

    mutating func changeVolume(_ value: Int, bank: Bank) {
        guard let first = bank.firstUnit(in: value), value != volume,
              [.map, .lessons, .book, .report].contains(screen) else { return }
        volume = value
        unit = first.id
        current = nil
        tab = .open
        if screen == .lessons { screen = .map }
        revision += 1
    }

    mutating func selectUnit(_ value: Int, bank: Bank) {
        guard bank.units.indices.contains(value), bank.units[value].book == volume else { return }
        unit = value
        current = nil
        screen = .lessons
        revision += 1
    }

    mutating func navigate(_ page: Page, category: Category = .open) {
        guard [.map, .book, .report].contains(page) else { return }
        if page == .book { tab = category }
        screen = page
        revision += 1
    }

    @discardableResult
    mutating func start(_ topic: Int, kind: PracticeKind = .stage, target: String? = nil, bank: Bank) -> Bool {
        guard bank.levels.indices.contains(topic) else { return false }
        if let target, bank.questions[target]?.topic != topic { return false }
        if kind == .review && target == nil { return false }
        let same = rounds.filter { $0.topic == topic && $0.kind == kind }
        let index: Int
        if let prior = same.first(where: { !$0.finished && (target == nil || $0.ids.first == target) }) {
            index = prior.id
        } else {
            let pool = bank.pools[topic]
            let offset = kind == .stage ? same.count * 5 : same.count * 3 + 5
            var ids = target.map { [$0] } ?? []
            for j in pool.indices {
                if ids.count == kind.count { break }
                let id = pool[(offset + j) % pool.count]
                if !ids.contains(id) { ids.append(id) }
            }
            index = rounds.count
            let steps = Array(repeating: Attempt(), count: ids.count)
            rounds.append(Round(id: index, topic: topic, kind: kind, ids: ids, steps: steps, touched: revision + 1))
        }
        volume = bank.levels[topic].book
        unit = bank.levels[topic].unit
        current = index
        screen = .play
        revision += 1
        rounds[index].touched = revision
        return true
    }

    // A revision belongs to one rendered question. A stale tap cannot cross a transition.
    @discardableResult
    mutating func apply(_ action: Action, token: Int, bank: Bank) -> Bool {
        guard token == revision, screen == .play, let round = active, !round.finished,
              let question = bank.questions[round.ids[round.cursor]] else { return false }
        var step = round.steps[round.cursor]
        let done = step.outcome(question).done
        let i = round.id
        switch action {
        case .next:
            guard done else { return false }
            rounds[i].cursor += 1
            if rounds[i].finished { screen = .summary }
        case .hint:
            guard !done, !step.hinted else { return false }
            step.hinted = true
        case .pick(let n):
            guard !done, question.options.contains(n) else { return false }
            if step.hinted && step.aided == nil && step.first != n {
                step.aided = n
            } else if !step.hinted && step.first == nil {
                step.first = n
            } else { return false }
            step.order = revision + 1
        case .skip:
            guard !done, step.first == nil else { return false }
            step.skipped = true
            step.order = revision + 1
        case .solution:
            guard !done, step.first != nil, !step.hinted else { return false }
            step.revealed = true
            step.order = revision + 1
        }
        rounds[i].steps[round.cursor] = step
        revision += 1
        rounds[i].touched = revision
        return true
    }

    func reviewItems(bank: Bank) -> [ReviewItem] {
        var entries: [String: ReviewItem] = [:]
        var history: [(question: Question, step: Attempt)] = []
        for round in rounds {
            for (id, step) in zip(round.ids, round.steps) {
                if let question = bank.questions[id], step.first != nil || step.aided != nil || step.skipped {
                    history.append((question, step))
                }
            }
        }
        // Paused stages can be resumed after a targeted practice round. Sort by action order.
        history.sort { $0.step.order < $1.step.order }
        for (q, step) in history {
            let f = step.outcome(q)
            let previous = entries[q.id]
            if f.wrong {
                entries[q.id] = ReviewItem(question: q, category: .open, wrongValue: step.first ?? step.aided,
                                           attempt: step, order: step.order)
            } else if f.independent, let previous {
                if let wrong = previous.wrongValue {
                    entries[q.id] = ReviewItem(question: q, category: .solved, wrongValue: wrong,
                                               attempt: previous.attempt, order: step.order)
                } else {
                    entries.removeValue(forKey: q.id)
                }
            } else if step.skipped && previous?.category != .open {
                entries[q.id] = ReviewItem(question: q, category: .skipped, wrongValue: previous?.wrongValue,
                                           attempt: step, order: step.order)
            }
        }
        return entries.values.sorted { $0.order > $1.order }
    }
}
