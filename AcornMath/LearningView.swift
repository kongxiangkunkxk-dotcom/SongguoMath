import SwiftUI

struct PracticeBook: View {
    @EnvironmentObject private var game: GameStore
    let report: Report
    private var selected: Category { game.journey.tab }

    var body: some View {
        let filtered = report.entries.filter { $0.category == selected }
        VStack(alignment: .leading, spacing: 17) {
            Text("错题本").sectionHeading()
            VolumePicker()
            AdaptiveRow {
                ForEach(Category.allCases) { category in
                    let count = report.entries.filter { $0.category == category }.count
                    Button("\(category.title) \(count)") { game.show(.book, category: category) }
                        .buttonStyle(CategoryButton(selected: category == selected))
                        .accessibilityAddTraits(category == selected ? .isSelected : [])
                }
            }
            if filtered.isEmpty {
                empty
            } else {
                LazyVStack(spacing: 18) {
                    ForEach(filtered) { entry in
                        ReviewCard(entry: entry, level: report.perLevel[entry.question.topic].level)
                    }
                }
            }
        }
    }

    private var empty: some View {
        VStack(spacing: 15) {
            Artwork("friend", size: 138)
            switch selected {
            case .open:
                Text("暂时没有待巩固的错题").font(.headline)
                Text("答错的题会收在这里，方便随时回来练。").subcopy()
            case .solved:
                Text("这里会收好你学会的题").font(.headline)
                Text("把错题独立答对，它的记录就会搬过来。").subcopy()
            case .skipped:
                Text("没有跳过的题目").font(.headline)
                Text("想先放一放的题，可以在这里找回来。").subcopy()
            }
            if report.pending > 0 {
                Button("去练错题") { game.show(.book) }.buttonStyle(ForestButton())
            } else if report.entries.contains(where: { $0.category == .skipped }) {
                Button("练习跳过的题") { game.show(.book, category: .skipped) }.buttonStyle(ForestButton())
            } else {
                Button("去闯关") { game.show(.map) }.buttonStyle(ForestButton())
            }
        }
        .multilineTextAlignment(.center).frame(maxWidth: .infinity).forestCard()
    }
}

private struct CategoryButton: ButtonStyle {
    let selected: Bool
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.subheadline.bold())
            .frame(maxWidth: .infinity, minHeight: 48)
            .foregroundColor(selected ? Color.white : Palette.deep)
            .background(selected ? Palette.deep : .white, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(Palette.stroke, lineWidth: 1))
            .opacity(configuration.isPressed ? 0.8 : 1)
    }
}

private struct ReviewCard: View {
    @EnvironmentObject private var game: GameStore
    let entry: ReviewItem
    let level: Level

    var body: some View {
        let q = entry.question
        VStack(alignment: .leading, spacing: 11) {
            HStack(spacing: 9) {
                Artwork(level.art, size: 44)
                Text("\(level.name) · \(level.skill)").font(.subheadline.bold()).foregroundColor(Palette.sub)
            }
            Text(q.prompt).font(.title3.bold()).fixedSize(horizontal: false, vertical: true)
            if let figure = q.diagram { MathPicture(figure: figure) }
            if entry.category == .skipped {
                Text("上回跳过了这道题。").subcopy()
            } else if let n = entry.wrongValue {
                let corrected = entry.attempt.aided == q.answer ? "，提示后已改对" : ""
                Text("上次选了 \(q.display(n))\(corrected)。").subcopy()
            }
            DisclosureGroup {
                Text(q.solution).subcopy().frame(maxWidth: .infinity, alignment: .leading)
            } label: {
                Text("查看解法").font(.headline).frame(minHeight: 44)
            }
            AdaptiveRow {
                Button { game.start(q.topic, kind: .review, target: q.id) } label: {
                    Label("再练这题", systemImage: "arrow.clockwise")
                }.buttonStyle(ForestButton(wide: true))
                Button("同类练习 · 3 题") { game.start(q.topic, kind: .focus, target: q.id) }
                    .buttonStyle(ForestButton(filled: false, wide: true))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .forestCard()
    }
}

struct LearningReport: View {
    @EnvironmentObject private var game: GameStore
    @Environment(\.dynamicTypeSize) private var type
    let report: Report

    var body: some View {
        let s = report.totals
        let cols = type.isAccessibilitySize ? 1 : 2
        VStack(alignment: .leading, spacing: 18) {
            HStack {
                Text("学习报告").sectionHeading()
                Spacer()
                Button("错题本 · \(report.pending)") { game.show(.book) }
                    .buttonStyle(ForestButton(filled: false))
            }
            VolumePicker()
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: cols), spacing: 20) {
                metric("首答正确率", s.rateText, s.first == 0 ? "还没有独立作答" : "独立答对 \(s.right) / \(s.first)")
                metric("出现错误", "\(s.wrong) 题", "待巩固 \(report.pending) 题")
                metric("使用提示", "\(s.hints) 次", "提示后答对 \(s.withHelp) / \(s.aided)")
                metric("跳过", "\(s.skipped) 题", "已通关 \(report.badgeCount) / \(report.local.count)")
            }
            .forestCard()
            advice
            VStack(alignment: .leading, spacing: 12) {
                Text("单元表现").font(.headline).accessibilityAddTraits(.isHeader)
                ForEach(report.sections) { section in
                    DisclosureGroup {
                        ForEach(section.skills) { item in
                            row(item)
                            Divider()
                        }
                    } label: {
                        AdaptiveRow {
                            Artwork(section.unit.art, size: 44)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(section.unit.name).font(.headline)
                                Text("已通关 \(section.won) / \(section.skills.count)")
                                    .font(.subheadline).foregroundColor(Palette.sub)
                            }.frame(maxWidth: .infinity, alignment: .leading)
                            Text(section.totals.rateText).font(.headline)
                        }.frame(minHeight: 50)
                    }
                }
            }
            .forestCard()
            DisclosureGroup {
                VStack(alignment: .leading, spacing: 8) {
                    Text("按年级和上、下册分别统计本机的闯关和复习。首答正确率只算看提示前的第一次选择。先看提示和未作答就跳过的题，都不进分母。提示后的对错另算。")
                    Text("同一次练习中，一道题答错两次也只记一次错误。错题本按题目去重，独立答对后归入已掌握，原有成绩保留。")
                }.subcopy()
            } label: {
                Text("这些数字是怎么算的？").font(.headline).frame(minHeight: 44)
            }
        }
    }

    private func metric(_ title: String, _ value: String, _ note: String) -> some View {
        VStack(spacing: 5) {
            Text(title).font(.headline)
            Text(value).font(.title.bold()).foregroundColor(Palette.deep)
            Text(note).font(.subheadline).foregroundColor(Palette.sub)
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }

    private var advice: some View {
        let item = report.perLevel[report.suggest]
        return VStack(spacing: 15) {
            AdaptiveRow {
                Artwork("friend", size: 76)
                VStack(alignment: .leading, spacing: 5) {
                    Text("下一步 · \(item.level.name)").font(.headline)
                    Text(item.level.tip).subcopy()
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            if let entry = report.target {
                Button("巩固练习 · 3 题") {
                    game.start(entry.question.topic, kind: .focus, target: entry.id)
                }.buttonStyle(ForestButton(wide: true))
            } else {
                Button(item.resume == nil ? "去闯关" : "继续闯关") { game.start(item.id) }
                    .buttonStyle(ForestButton(wide: true))
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity)
        .background(Palette.mint, in: RoundedRectangle(cornerRadius: 22))
    }

    private func row(_ item: LevelReport) -> some View {
        let s = item.totals
        return AdaptiveRow {
            VStack(alignment: .leading, spacing: 4) {
                Text(item.level.name).font(.headline)
                Text(s.first == 0 ? "未独立作答" : "首答 \(s.right) / \(s.first) · \(s.rateText)")
                    .font(.subheadline).foregroundColor(Palette.sub)
                Text("错 \(s.wrong) · 提示 \(s.hints) · 跳过 \(s.skipped)")
                    .font(.subheadline).foregroundColor(Palette.sub)
            }.frame(maxWidth: .infinity, alignment: .leading)
            Button("练习") { game.start(item.id) }
                .buttonStyle(ForestButton(filled: false))
                .accessibilityLabel("练习\(item.level.name)")
        }
        .padding(.vertical, 6)
    }
}
