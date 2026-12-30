import SwiftUI
import UIKit

struct QuizView: View {
    @EnvironmentObject private var game: GameStore
    @Environment(\.dynamicTypeSize) private var type
    private enum Field: Hashable { case question, response }
    @AccessibilityFocusState private var focus: Field?
    let round: Round
    let question: Question
    let level: Level
    let token: Int

    private var step: Attempt { round.steps[round.cursor] }
    private var result: Outcome { step.outcome(question) }
    private var isWrong: Bool { step.first != nil && !step.hinted && !result.done }
    private var readableQuestion: String {
        question.prompt.replacingOccurrences(of: "＋", with: "加")
            .replacingOccurrences(of: "－", with: "减")
            .replacingOccurrences(of: "×", with: "乘")
            .replacingOccurrences(of: "÷", with: "除以")
            .replacingOccurrences(of: "□", with: "方框")
            .replacingOccurrences(of: "＝ ？", with: "等于多少")
    }

    var body: some View {
        VStack(spacing: 18) {
            progress
            VStack(spacing: 22) {
                Text(question.prompt)
                    .font(.system(question.prompt.count > 14 ? .title2 : .largeTitle,
                                  design: .rounded, weight: .bold))
                    .lineSpacing(6)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, minHeight: question.diagram == nil ? 90 : 44)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityLabel(readableQuestion)
                    .accessibilityFocused($focus, equals: .question)
                if let figure = question.diagram {
                    MathPicture(figure: figure)
                }
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12),
                                         count: (type.isAccessibilitySize || question.choices.contains { $0.count > 9 }) ? 1 : 2), spacing: 15) {
                    ForEach(question.options, id: \.self) { value in choice(value) }
                }
                if result.done || step.hinted || isWrong {
                    feedback
                        .accessibilityElement(children: .combine)
                        .accessibilityFocused($focus, equals: .response)
                        .id("feedback")
                }
                controls
            }
            .forestCard(padding: 17)
        }
        .onAppear { focus = .question }
        .onChange(of: token) { _ in
            focus = nil
            let next: Field = (result.done || step.hinted || isWrong) ? .response : .question
            DispatchQueue.main.async { focus = next }
        }
    }

    private var progress: some View {
        VStack(spacing: 11) {
            HStack(spacing: 10) {
                Artwork(level.art, size: 54)
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(game.bank.gradeName)\(level.volumeName) · \(level.skill) · \(round.title)").font(.subheadline).foregroundColor(Palette.sub)
                    Text(level.name).font(.headline)
                }
                Spacer(minLength: 0)
                Text("\(round.cursor + 1) / \(round.ids.count)").font(.headline).foregroundColor(Palette.deep)
            }
            HStack(spacing: 6) {
                ForEach(round.steps.indices, id: \.self) { index in
                    Capsule().fill(index < round.cursor ? Palette.green : Palette.stroke)
                        .frame(height: 9)
                        .overlay(Capsule().strokeBorder(index == round.cursor ? Palette.green : Color.clear, lineWidth: 2))
                }
            }.accessibilityHidden(true)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(round.title)，\(level.name)，\(level.skill)，第 \(round.cursor + 1) 题，共 \(round.ids.count) 题")
    }

    private func choice(_ value: Int) -> some View {
        let right = result.done && value == question.answer
        let missed = (step.first == value || step.aided == value) && value != question.answer
        let stroke = right ? Palette.green : (missed ? Palette.brown : Palette.stroke)
        let fill = right ? Palette.mint : (missed ? Palette.peach : Palette.cream)
        let status = right ? "，正确答案" : (missed ? "，已选过" : "")
        return Button { game.respond(.pick(value), token: token) } label: {
            HStack(spacing: 5) {
                if right || missed {
                    Image(systemName: right ? "checkmark.circle.fill" : "xmark.circle.fill")
                        .foregroundColor(stroke)
                }
                Text(question.display(value))
                    .font(.system(question.display(value).count > 4 ? .headline : .title2, design: .rounded, weight: .bold))
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(8).frame(maxWidth: .infinity, minHeight: 70)
            .background(fill, in: RoundedRectangle(cornerRadius: 17))
            .overlay(RoundedRectangle(cornerRadius: 17).strokeBorder(stroke, lineWidth: 2))
            .shadow(color: stroke.opacity(0.6), radius: 0, y: 3)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(question.display(value) + status)
        .disabled(result.done || isWrong || missed)
    }

    private var message: (title: String, detail: String, symbol: String) {
        if result.done {
            if result.independent { return ("答对啦！收获 1 颗松果", question.solution, "checkmark.circle.fill") }
            if result.assisted { return ("跟着提示，算对啦！", question.solution, "checkmark.circle.fill") }
            let title = step.skipped ? "先看一看这道题" : "一起看看怎么算"
            let text = "正确答案是 \(question.display(question.answer))。\(question.solution)"
            return (title, text, "book.fill")
        }
        if step.hinted { return ("栗栗的提示", question.hint, "lightbulb.fill") }
        let selected = step.first ?? 0
        return ("再想一想，没关系", "你选了「\(question.display(selected))」。\(level.tip)", "leaf.fill")
    }

    private var feedback: some View {
        let text = message
        return VStack(alignment: .leading, spacing: 6) {
            Label(text.title, systemImage: text.symbol).font(.headline)
            Text(text.detail).font(.body).lineSpacing(4).fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundColor(result.correct ? Palette.deep : Palette.brown)
        .padding(14)
        .background(result.correct ? Palette.mint : (step.hinted && !result.done ? Palette.gold : Palette.peach),
                    in: RoundedRectangle(cornerRadius: 17))
    }

    @ViewBuilder private var controls: some View {
        if result.done {
            Button(round.cursor == round.ids.count - 1 ? "查看结果" : "下一题") {
                game.respond(.next, token: token)
            }.buttonStyle(ForestButton(wide: true))
        } else if isWrong {
            AdaptiveRow {
                Button { game.respond(.hint, token: token) } label: {
                    Label("看提示再试", systemImage: "lightbulb.fill")
                }.buttonStyle(ForestButton(wide: true))
                Button("看解法") { game.respond(.solution, token: token) }
                    .buttonStyle(ForestButton(filled: false))
            }
        } else {
            AdaptiveRow {
                if step.hinted {
                    Label("已用提示", systemImage: "lightbulb.fill").foregroundColor(Palette.sub).font(.headline)
                } else {
                    Button { game.respond(.hint, token: token) } label: {
                        Label("给我提示", systemImage: "lightbulb")
                    }.buttonStyle(ForestButton(filled: false))
                }
                if step.first == nil {
                    Spacer(minLength: 0)
                    Button { game.respond(.skip, token: token) } label: {
                        Label("跳过", systemImage: "forward.end")
                    }.buttonStyle(ForestButton(filled: false))
                }
            }
        }
    }
}

struct MathPicture: View {
    let figure: Diagram

    var body: some View {
        if let data = Data(base64Encoded: figure.png), let image = UIImage(data: data) {
            Image(uiImage: image)
                .resizable().scaledToFit()
                .frame(maxWidth: CGFloat(figure.width), maxHeight: CGFloat(figure.height))
                .accessibilityLabel(figure.alt)
                .frame(maxWidth: .infinity)
        } else {
            Text(figure.alt).subcopy()
        }
    }
}

struct SummaryView: View {
    @EnvironmentObject private var game: GameStore
    let round: Round
    let level: Level
    let totals: Totals
    let allPassed: Bool
    let next: Level?
    private var stage: Bool { round.kind == .stage }
    private var passed: Bool { totals.correct >= 3 }

    var body: some View {
        VStack(spacing: 16) {
            Artwork(stage && passed ? level.art : "friend", size: 138)
            Text(stage ? (passed ? (allPassed ? "森林探险家！" : "通关啦！") : "这一关练完啦！") : "练习完成！")
                .font(.largeTitle.bold()).accessibilityAddTraits(.isHeader)
            if stage {
                Text(passed ? (allPassed ? "本册每个知识点都获得了徽章！" : "点亮了「\(level.name)」徽章") : "答对 3 题就能点亮徽章，慢慢来。").subcopy()
            } else {
                Text("独立答对的错题，会移到「已掌握」。").subcopy()
            }
            Text("\(totals.correct) / \(round.ids.count) 题答对")
                .font(.title.bold()).foregroundColor(Palette.deep)
            AdaptiveRow {
                resultNumber("首答正确", totals.right)
                resultNumber("提示后答对", totals.withHelp)
                resultNumber("跳过", totals.skipped)
            }
            .padding(12).background(Palette.cream, in: RoundedRectangle(cornerRadius: 16))
            if stage {
                if passed, let next {
                    Text("下一关 · \(next.volumeName) · \(next.name)").subcopy()
                    let label = next.book != level.book ? "开启下册" : (next.unit == level.unit ? "进入下一关" : "进入下一单元")
                    Button(label) { game.start(next.id) }
                        .buttonStyle(ForestButton(wide: true))
                } else if passed {
                    Button("回到森林") { game.show(.map) }.buttonStyle(ForestButton(wide: true))
                } else {
                    Button("再试这一关") { game.start(round.topic) }.buttonStyle(ForestButton(wide: true))
                }
            } else {
                Button("回错题本") { game.show(.book) }.buttonStyle(ForestButton(wide: true))
            }
            Button("学习报告") { game.show(.report) }.buttonStyle(ForestButton(filled: false, wide: true))
        }
        .multilineTextAlignment(.center)
        .forestCard()
    }

    private func resultNumber(_ label: String, _ count: Int) -> some View {
        VStack(spacing: 5) {
            Text(label).font(.subheadline).foregroundColor(Palette.sub)
            Text(String(count)).font(.title2.bold())
        }.frame(maxWidth: .infinity).accessibilityElement(children: .combine)
    }
}
