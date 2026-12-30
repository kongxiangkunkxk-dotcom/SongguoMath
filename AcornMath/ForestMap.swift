import SwiftUI

struct ForestMap: View {
    @EnvironmentObject private var game: GameStore
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.horizontalSizeClass) private var width
    let report: Report

    var body: some View {
        let columns = type.isAccessibilitySize ? 1 : (width == .regular ? 4 : 2)
        VStack(spacing: 16) {
            banner
            AdaptiveRow {
                VolumePicker()
                Label("已通关 \(report.badgeCount) / \(report.local.count)", systemImage: "rosette")
                    .font(.subheadline.bold()).foregroundColor(Palette.deep)
            }
            .padding(.top, 5)
            if let note = game.bank.editionNote(game.journey.volume) {
                Text(note).font(.subheadline).foregroundColor(Palette.sub)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: columns), spacing: 15) {
                ForEach(report.sections) { item in unitTile(item) }
            }
        }
    }

    private var banner: some View {
        let next = report.next
        let resume = report.perLevel[next].resume != nil
        let action = resume ? "继续练习" : (report.badgeCount == report.local.count ? "再来一轮" : "开始练习")
        return VStack(alignment: .leading, spacing: 6) {
            Label("冀教版 · \(game.bank.gradeName)\(game.journey.volumeName)", systemImage: "leaf.fill").font(.subheadline.bold())
            Text("森林大冒险")
                .font(.system(.largeTitle, design: .rounded, weight: .black))
                .accessibilityAddTraits(.isHeader)
            Text("\(report.perLevel[next].level.skill) · 每关 5 题").font(.subheadline.bold()).foregroundColor(Palette.ink)
            Button { game.start(next) } label: { Label(action, systemImage: "play.fill") }
                .buttonStyle(ForestButton()).padding(.top, 10)
        }
        .foregroundColor(Palette.deep)
        .padding(.vertical, 22).padding(.leading, 16).padding(.trailing, 10)
        .frame(maxWidth: .infinity, minHeight: width == .regular ? 236 : 192, alignment: .leading)
        .background {
            GeometryReader { bounds in
                let w = bounds.size.width
                let h = bounds.size.height
                ZStack(alignment: .bottomTrailing) {
                    Image(decorative: "forest")
                        .resizable().scaledToFill()
                        .frame(width: w, height: h).clipped()
                    LinearGradient(colors: [.white.opacity(0.7), .white.opacity(0.35), .clear],
                                   startPoint: .leading, endPoint: .trailing)
                    if !type.isAccessibilitySize && type <= .xLarge {
                        Image(decorative: "friend")
                            .resizable().scaledToFit()
                            .frame(width: w * (w < 355 ? 0.38 : 0.44), height: h * 0.96, alignment: .bottom)
                            .padding(.trailing, w > 550 ? 35 : 0)
                            .padding(.bottom, 4)
                    }
                }
                .accessibilityHidden(true)
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: 24))
        .shadow(color: Palette.stroke, radius: 0, y: 3)
    }

    private func unitTile(_ item: UnitReport) -> some View {
        let u = item.unit
        let current = u.id == report.perLevel[report.next].level.unit
        let badge = Palette.shades[u.id % Palette.shades.count]
        return Button { game.openUnit(u.id) } label: {
            VStack(spacing: 7) {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 3) {
                        Text(u.label).foregroundColor(badge)
                        Spacer(minLength: 2)
                        Text(u.page > 0 ? "第 \(u.page) 页" : "同步练习").foregroundColor(Palette.sub)
                    }.fixedSize(horizontal: true, vertical: false)
                    VStack(spacing: 2) {
                        Text(u.label).foregroundColor(badge)
                        Text(u.page > 0 ? "第 \(u.page) 页" : "同步练习").foregroundColor(Palette.sub)
                    }
                }.font(.caption.bold())
                Artwork(u.art, size: 68)
                Text(u.name).font(.headline).fixedSize(horizontal: false, vertical: true)
                Text(item.won == 0 ? "\(item.skills.count) 个练习点" : "已通关 \(item.won) / \(item.skills.count)")
                    .font(.subheadline).foregroundColor(Palette.sub)
            }
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, minHeight: 155)
            .forestCard(selected: current, padding: 10)
        }
        .buttonStyle(.plain)
        .accessibilityHint("查看本单元的知识点")
    }
}

struct VolumePicker: View {
    @EnvironmentObject private var game: GameStore

    var body: some View {
        HStack(spacing: 3) {
            ForEach(0..<2, id: \.self) { index in
                let selected = game.journey.volume == index
                Button {
                    game.chooseVolume(index)
                } label: {
                    Text(game.bank.gradeName + (index == 0 ? "上册" : "下册"))
                        .font(.subheadline.bold())
                        .frame(maxWidth: .infinity, minHeight: 48)
                        .foregroundColor(selected ? Color.white : Palette.deep)
                        .background(selected ? Palette.deep : Color.clear, in: RoundedRectangle(cornerRadius: 14))
                        .contentShape(Rectangle())
                }
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(4).background(Palette.mint, in: RoundedRectangle(cornerRadius: 17))
        .buttonStyle(.plain)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("切换教材")
    }
}

struct UnitLessons: View {
    @EnvironmentObject private var game: GameStore
    let section: UnitReport

    var body: some View {
        let u = section.unit
        VStack(alignment: .leading, spacing: 16) {
            AdaptiveRow {
                Button { game.show(.map) } label: { Label("教材目录", systemImage: "map") }
                    .buttonStyle(ForestButton(filled: false))
                let pages = u.page > 0 ? " · 第 \(u.page)–\(u.end) 页" : ""
                Text("\(game.bank.gradeName)\(game.journey.volumeName) · \(u.label)\(pages)")
                    .font(.subheadline).foregroundColor(Palette.sub)
            }
            AdaptiveRow {
                Artwork(u.art, size: 79)
                VStack(alignment: .leading, spacing: 5) {
                    Text(u.name).sectionHeading()
                    Text(u.overview).subcopy()
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(14).background(Palette.mint, in: RoundedRectangle(cornerRadius: 18))
            AdaptiveRow {
                Text("选一个知识点").font(.headline).accessibilityAddTraits(.isHeader)
                Spacer(minLength: 2)
                Text("已通关 \(section.won) / \(section.skills.count)").font(.subheadline.bold())
            }
            ForEach(section.skills.indices, id: \.self) { index in
                let l = section.skills[index].level
                if !l.section.isEmpty && (index == 0 || section.skills[index - 1].level.page != l.page) {
                    AdaptiveRow {
                        Text(l.section).font(.headline).foregroundColor(Palette.deep)
                            .accessibilityAddTraits(.isHeader)
                        Text("第 \(l.page) 页起").font(.subheadline).foregroundColor(Palette.sub)
                    }.padding(.top, 6)
                }
                if game.bank.grade == 2 && u.id % 8 == 7 && index == 3 {
                    DisclosureGroup("情感与态度 · 第 \(u.book == 0 ? 92 : 103) 页") {
                        Text("哪种方法让你更有信心？找一道现在会做的题，把你的办法讲给家人听吧。这一项不用打分。").subcopy()
                    }.frame(minHeight: 48)
                }
                tile(section.skills[index], index: index)
            }
        }
    }

    private func tile(_ item: LevelReport, index: Int) -> some View {
        let page = item.level.section.isEmpty && item.level.page > 0 ? "第 \(item.level.page) 页起 · " : ""
        let status = item.resume.map { "继续 \($0.cursor + 1)/5" } ?? (item.passed ? "再练一组" : "去练习")
        return Button { game.start(item.id) } label: {
            AdaptiveRow {
                Text(String(index + 1))
                    .font(.headline).frame(minWidth: 35, minHeight: 35)
                    .foregroundColor(item.passed ? Palette.deep : Palette.brown)
                    .background(item.passed ? Palette.mint : Palette.gold, in: Circle())
                VStack(alignment: .leading, spacing: 5) {
                    Text(item.level.name).font(.headline)
                    Text(page + (item.passed ? "已通关" : "每组 5 题")).font(.subheadline).foregroundColor(Palette.sub)
                }.frame(maxWidth: .infinity, alignment: .leading)
                Text(status).font(.subheadline.bold()).foregroundColor(Palette.deep)
            }
            .multilineTextAlignment(.leading)
            .forestCard(padding: 14)
        }
        .buttonStyle(.plain)
    }
}
