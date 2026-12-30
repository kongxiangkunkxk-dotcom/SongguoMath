import SwiftUI

struct ForestRoot: View {
    @EnvironmentObject private var game: GameStore
    @Environment(\.dynamicTypeSize) private var type
    @State private var help = false
    let bank: Bank

    private var playing: Bool { game.journey.screen == .play || game.journey.screen == .summary }

    var body: some View {
        let journey = game.journey
        let report = Report(journey, bank: bank)
        VStack(spacing: 0) {
            header(report)
                .padding(.horizontal, 14).padding(.vertical, 6)
                .frame(maxWidth: 900).frame(maxWidth: .infinity)
                .background(Color.white)
            Divider()
            if let message = game.notice {
                Text(message).font(.callout).foregroundColor(Palette.brown)
                    .padding(10).frame(maxWidth: .infinity).background(Palette.gold)
            }
            ScrollViewReader { proxy in
                ScrollView {
                    VStack(spacing: 15) {
                        if journey.screen == .map || journey.screen == .book || journey.screen == .report {
                            GradePicker(selected: bank.grade)
                        }
                        content(journey, report: report)
                    }
                        .padding(.horizontal, 15).padding(.top, 15).padding(.bottom, 28)
                        .frame(maxWidth: playing ? 680 : 900).frame(maxWidth: .infinity)
                        .id("page-top")
                }
                .onChange(of: journey.volume) { _ in proxy.scrollTo("page-top", anchor: .top) }
                .onChange(of: journey.screen) { _ in proxy.scrollTo("page-top", anchor: .top) }
                .onChange(of: journey.active?.cursor) { _ in proxy.scrollTo("page-top", anchor: .top) }
                .onChange(of: journey.tab) { _ in proxy.scrollTo("page-top", anchor: .top) }
                .onChange(of: journey.revision) { _ in
                    if let round = journey.active, journey.screen == .play, !round.finished {
                        let s = round.steps[round.cursor]
                        if s.first != nil || s.hinted || s.skipped {
                            DispatchQueue.main.async { proxy.scrollTo("feedback", anchor: .center) }
                        }
                    }
                }
            }
            if !playing {
                Divider()
                HStack(spacing: 5) {
                    tab(.map, label: "闯关地图", symbol: "map.fill")
                    tab(.book, label: "错题本", symbol: "book.fill", count: report.pending)
                    tab(.report, label: "学习报告", symbol: "chart.bar.fill")
                }
                .padding(.horizontal, 9).padding(.vertical, 6).background(Color.white)
            }
        }
        .foregroundColor(Palette.ink)
        .background(Palette.cream.ignoresSafeArea())
        .sheet(isPresented: $help) { RulesView() }
    }

    @ViewBuilder private func content(_ journey: Journey, report: Report) -> some View {
        switch journey.screen {
        case .map: ForestMap(report: report)
        case .lessons:
            if let section = report.sections.first(where: { $0.id == journey.unit }) {
                UnitLessons(section: section)
            }
        case .book: PracticeBook(report: report)
        case .report: LearningReport(report: report)
        case .play:
            if let round = journey.active, !round.finished,
               let question = bank.questions[round.ids[round.cursor]] {
                QuizView(round: round, question: question, level: bank.levels[round.topic],
                         token: journey.revision)
            }
        case .summary:
            if let round = journey.active {
                SummaryView(round: round, level: bank.levels[round.topic],
                            totals: Totals([round], bank: bank), allPassed: report.badgeCount == report.local.count,
                            next: bank.levels.dropFirst(round.topic + 1).first)
            }
        }
    }

    private func header(_ report: Report) -> some View {
        HStack(spacing: 6) {
            if playing {
                Button { game.openUnit(game.journey.unit) } label: {
                    Label("回到单元", systemImage: "map").font(.headline)
                        .foregroundColor(Palette.deep).frame(minHeight: 44)
                }.accessibilityHint("保留这次进度")
            } else {
                Artwork("nut", size: 40)
                Text("松果数学").font(.system(.title2, design: .rounded, weight: .heavy))
                    .foregroundColor(Palette.deep)
            }
            Spacer(minLength: 0)
            HStack(spacing: 3) {
                Artwork("nut", size: 26)
                Text(String(report.totals.right)).font(.headline)
            }
            .padding(.horizontal, 10).padding(.vertical, 5)
            .foregroundColor(Palette.brown).background(Palette.gold, in: Capsule())
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(bank.gradeName)\(game.journey.volumeName)收集了 \(report.totals.right) 颗松果")
            Button { help = true } label: {
                Image(systemName: "questionmark.circle").font(.title2)
                    .frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
            }.accessibilityLabel("玩法与记录说明")
        }
    }

    private func tab(_ page: Page, label: String, symbol: String, count: Int = 0) -> some View {
        let selected = game.journey.screen == page || (page == .map && game.journey.screen == .lessons)
        return Button { game.show(page) } label: {
            VStack(spacing: 4) {
                Image(systemName: symbol).font(.headline)
                Text(label).font(.subheadline.bold()).multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity, minHeight: 52).padding(.vertical, 3)
            .foregroundColor(selected ? Palette.deep : Palette.sub)
            .background(selected ? Palette.mint : Color.clear, in: RoundedRectangle(cornerRadius: 15))
            .overlay(alignment: .topTrailing) {
                if count > 0 && !type.isAccessibilitySize {
                    Text(String(count)).font(.caption.bold()).padding(4)
                        .foregroundColor(.white).background(Palette.brown, in: Capsule())
                }
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(count > 0 ? "\(label)，有 \(count) 道待巩固" : label)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

struct RulesView: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 19) {
                Artwork("friend", size: 112)
                Text("怎么玩？").sectionHeading()
                Text("先选年级和上下册，再点单元和知识点。练习按冀教版二至六年级公开目录原创编排。不同印次请按单元名核对。")
                Text("选一关，慢慢算。每关 5 题，没有倒计时。答对 3 题就能获得徽章，提示后答对也算。")
                Text("不看提示，一次答对就收获 1 颗松果。答错了可以看一次提示再试，也可以跳过还没作答的题。")
                Text("回地图会保留闯关进度。把错题独立答对，它就会移到「已掌握」。")
                Label("记录只保存在这台设备上，不需要登录。删除应用会移除本机记录。",
                      systemImage: "lock.shield").subcopy()
                Button("知道了") { dismiss() }.buttonStyle(ForestButton(wide: true))
            }.padding(24)
        }
        .foregroundColor(Palette.ink)
    }
}

private struct GradePicker: View {
    @EnvironmentObject private var school: SchoolStore
    @Environment(\.dynamicTypeSize) private var type
    let selected: Int

    var body: some View {
        Group {
            if type >= .xxLarge {
                Menu {
                    ForEach(Bank.grades, id: \.self) { grade in
                        Button(Bank.title(grade)) { school.select(grade) }
                            .accessibilityAddTraits(selected == grade ? .isSelected : [])
                    }
                } label: {
                    Label("\(Bank.title(selected)) · 切换年级", systemImage: "chevron.down.circle")
                        .font(.headline).foregroundColor(Palette.deep)
                        .frame(maxWidth: .infinity, minHeight: 48)
                        .contentShape(Rectangle())
                }
            } else {
                HStack(spacing: 2) {
                    ForEach(Bank.grades, id: \.self) { grade in
                        let active = grade == selected
                        Button {
                            school.select(grade)
                        } label: {
                            Text(Bank.title(grade))
                                .font(.subheadline.bold())
                                .multilineTextAlignment(.center)
                                .frame(maxWidth: .infinity, minHeight: 48)
                                .foregroundColor(active ? .white : Palette.deep)
                                .background(active ? Palette.deep : Color.clear, in: RoundedRectangle(cornerRadius: 14))
                                .contentShape(Rectangle())
                        }
                        .accessibilityAddTraits(active ? .isSelected : [])
                    }
                }
                .buttonStyle(.plain)
            }
        }
        .padding(4)
        .background(Palette.mint, in: RoundedRectangle(cornerRadius: 17))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("切换年级")
    }
}
