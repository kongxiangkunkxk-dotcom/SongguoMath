import SwiftUI

enum Palette {
    static let ink = Color(red: 0.10, green: 0.25, blue: 0.21)
    static let sub = Color(red: 0.28, green: 0.40, blue: 0.35)
    static let deep = Color(red: 0.025, green: 0.35, blue: 0.25)
    static let green = Color(red: 0.03, green: 0.46, blue: 0.30)
    static let mint = Color(red: 0.88, green: 0.96, blue: 0.90)
    static let cream = Color(red: 0.97, green: 0.98, blue: 0.93)
    static let stroke = Color(red: 0.84, green: 0.90, blue: 0.82)
    static let gold = Color(red: 1.0, green: 0.95, blue: 0.79)
    static let brown = Color(red: 0.50, green: 0.25, blue: 0.05)
    static let peach = Color(red: 1.0, green: 0.94, blue: 0.87)
    static let shades = [
        green, Color(red: 0.64, green: 0.24, blue: 0.11), brown,
        Color(red: 0.07, green: 0.38, blue: 0.51), Color(red: 0.54, green: 0.27, blue: 0.07),
        Color(red: 0.34, green: 0.26, blue: 0.59)
    ]
}

struct Artwork: View {
    let name: String
    let size: CGFloat
    init(_ name: String, size: CGFloat) {
        self.name = name
        self.size = size
    }
    var body: some View {
        Image(decorative: name)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

struct ForestButton: ButtonStyle {
    var filled = true
    var wide = false
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .multilineTextAlignment(.center)
            .foregroundColor(filled ? .white : Palette.deep)
            .padding(.horizontal, 16)
            .padding(.vertical, 11)
            .frame(maxWidth: wide ? .infinity : nil, minHeight: 50)
            .background(filled ? Palette.green : Palette.mint, in: RoundedRectangle(cornerRadius: 16))
            .shadow(color: filled ? Palette.deep : .clear, radius: 0, y: configuration.isPressed ? 1 : 3)
            .offset(y: configuration.isPressed ? 2 : 0)
            .contentShape(Rectangle())
    }
}

extension View {
    func forestCard(selected: Bool = false, padding: CGFloat = 17) -> some View {
        self.padding(padding)
            .background(Color.white, in: RoundedRectangle(cornerRadius: 22))
            .overlay(
                RoundedRectangle(cornerRadius: 22)
                    .strokeBorder(selected ? Palette.green : Palette.stroke, lineWidth: selected ? 2 : 1.5)
            )
            .shadow(color: selected ? Palette.green.opacity(0.28) : Palette.stroke.opacity(0.7), radius: 0, y: 3)
    }
    func sectionHeading() -> some View {
        self.font(.title2.bold()).foregroundColor(Palette.ink).accessibilityAddTraits(.isHeader)
    }
    func subcopy() -> some View {
        self.font(.body).foregroundColor(Palette.sub).fixedSize(horizontal: false, vertical: true)
    }
}

struct AdaptiveRow<Content: View>: View {
    @Environment(\.dynamicTypeSize) private var size
    private let content: Content
    init(@ViewBuilder content: () -> Content) { self.content = content() }
    var body: some View {
        let layout = size.isAccessibilitySize ? AnyLayout(VStackLayout(spacing: 12)) : AnyLayout(HStackLayout(spacing: 12))
        layout { content }
    }
}
